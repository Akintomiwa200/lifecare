import { Client } from "pg";
import type { DomainId } from "../domain/domains";
import type { RealtimeEvent } from "../domain/types";

export const REALTIME_CHANNEL = "lifecare_events";

export type RealtimeMessage =
  | { type: "event"; event: RealtimeEvent }
  | { type: "hello"; mode: "postgres" | "demo"; at: string }
  | { type: "heartbeat"; at: string };

type Listener = (message: RealtimeMessage) => void;

class RealtimeBus {
  private listeners = new Set<Listener>();
  private listenerClient: Client | null = null;
  private publisherClient: Client | null = null;
  private starting = false;
  private seen = new Set<string>();
  private connectionMode: "postgres" | "demo" = "demo";
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryDelay = 1_000;

  get mode() {
    return this.connectionMode;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (process.env.DATABASE_URL) {
      void this.ensurePostgresListener();
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcast(message: RealtimeMessage, source: "local" | "postgres" = "local") {
    if (message.type === "event") {
      const key = message.event.id;
      if (this.seen.has(key)) return;
      this.seen.add(key);
      if (this.seen.size > 1000) {
        const first = this.seen.values().next().value;
        if (first) this.seen.delete(first);
      }
    }
    for (const listener of this.listeners) {
      try {
        listener(message);
      } catch {
        this.listeners.delete(listener);
      }
    }
    if (source === "local" && message.type === "event" && process.env.DATABASE_URL) {
      void this.publishToPostgres(message.event);
    }
  }

  private async ensurePostgresListener() {
    if (this.listenerClient || this.starting || !process.env.DATABASE_URL) return;
    this.starting = true;
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
    });
    try {
      await client.connect();
      await client.query(`LISTEN ${REALTIME_CHANNEL}`);
      this.connectionMode = "postgres";
      this.listenerClient = client;
      this.retryDelay = 1_000;
      this.broadcast({ type: "hello", mode: "postgres", at: new Date().toISOString() }, "postgres");
      client.on("notification", (msg) => {
        if (msg.channel !== REALTIME_CHANNEL || !msg.payload) return;
        try {
          const event = JSON.parse(msg.payload) as RealtimeEvent;
          this.broadcast({ type: "event", event }, "postgres");
        } catch {
          // Ignore malformed notifications.
        }
      });
      client.on("error", () => {
        this.listenerDisconnected(client);
      });
      client.on("end", () => {
        this.listenerDisconnected(client);
      });
    } catch {
      await client.end().catch(() => undefined);
      this.connectionMode = "demo";
      this.scheduleListenerRetry();
    } finally {
      this.starting = false;
    }
  }

  private listenerDisconnected(client: Client) {
    if (this.listenerClient !== client) return;
    this.listenerClient = null;
    this.connectionMode = "demo";
    void client.end().catch(() => undefined);
    this.scheduleListenerRetry();
  }

  private scheduleListenerRetry() {
    if (!process.env.DATABASE_URL || this.listeners.size === 0 || this.retryTimer) return;
    const delay = this.retryDelay;
    this.retryDelay = Math.min(this.retryDelay * 2, 30_000);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.ensurePostgresListener();
    }, delay);
    this.retryTimer.unref?.();
  }

  private async publishToPostgres(event: RealtimeEvent) {
    if (!process.env.DATABASE_URL) return;
    try {
      if (!this.publisherClient) {
        this.publisherClient = new Client({
          connectionString: process.env.DATABASE_URL,
        });
        await this.publisherClient.connect();
        this.publisherClient.on("error", () => {
          this.publisherClient = null;
        });
      }
      await this.publisherClient.query("SELECT pg_notify($1, $2)", [
        REALTIME_CHANNEL,
        JSON.stringify(event),
      ]);
    } catch {
      this.publisherClient = null;
    }
  }
}

const globalForBus = globalThis as typeof globalThis & {
  __lifecareBus?: RealtimeBus;
};

export const realtimeBus = (globalForBus.__lifecareBus ??= new RealtimeBus());

export function makeEvent(input: {
  orgId: string;
  domain: DomainId | "system";
  module: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  actor?: string;
}): RealtimeEvent {
  return {
    id: crypto.randomUUID(),
    orgId: input.orgId,
    domain: input.domain,
    module: input.module,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    summary: input.summary,
    actor: input.actor ?? "lifecare-core",
    createdAt: new Date().toISOString(),
  };
}

export function emitRealtimeEvent(event: RealtimeEvent) {
  realtimeBus.broadcast({ type: "event", event });
}
