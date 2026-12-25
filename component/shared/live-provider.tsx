"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ActionInput } from "@/service";
import type { ActionResult, RealtimeEvent, Snapshot } from "@/lib/domain/types";
import type { RealtimeMessage } from "@/lib/realtime/event-bus";

export type ConnectionStatus = "connecting" | "live" | "reconnecting" | "offline";
export type Toast = { ok: boolean; message: string };

type LifecareContextValue = {
  snapshot: Snapshot;
  status: ConnectionStatus;
  lastEvent: RealtimeEvent | null;
  busy: boolean;
  toast: Toast | null;
  showToast: (toast: Toast) => void;
  clearToast: () => void;
  runAction: (payload: ActionInput) => Promise<ActionResult>;
  refresh: () => Promise<void>;
};

const LifecareContext = createContext<LifecareContextValue | null>(null);

export function LiveProvider({
  initialSnapshot,
  children,
}: {
  initialSnapshot: Snapshot;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((next: Toast) => setToast(next), []);
  const clearToast = useCallback(() => setToast(null), []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as Snapshot;
      setSnapshot(next);
    } catch {
      // Keep last known snapshot until the next event or reconnect.
    }
  }, []);

  useEffect(() => {
    const source = new EventSource("/api/realtime/stream");

    source.onopen = () => {
      setStatus("live");
      void refresh();
    };
    source.onmessage = (message) => {
      let parsed: RealtimeMessage;
      try {
        parsed = JSON.parse(message.data) as RealtimeMessage;
      } catch {
        return;
      }
      if (parsed.type === "hello") {
        setStatus("live");
        void refresh();
        return;
      }
      if (parsed.type === "heartbeat") return;
      if (parsed.type === "event") {
        setStatus("live");
        setLastEvent(parsed.event);
        setSnapshot((current) => ({
          ...current,
          events: [parsed.event, ...current.events.filter((e) => e.id !== parsed.event.id)].slice(0, 40),
        }));
        if (refreshTimer.current) clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => void refresh(), 120);
      }
    };
    source.onerror = () => {
      setStatus((prev) => (prev === "live" ? "reconnecting" : "offline"));
    };

    return () => {
      source.close();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [refresh]);

  const runAction = useCallback(async (payload: ActionInput): Promise<ActionResult> => {
    setBusy(true);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await res.json()) as ActionResult;
      setSnapshot(result.snapshot);
      if (result.event) setLastEvent(result.event);
      return result;
    } catch {
      return { ok: false, message: "Network error — please retry", snapshot };
    } finally {
      setBusy(false);
    }
  }, [snapshot]);

  return (
    <LifecareContext.Provider
      value={{
        snapshot,
        status,
        lastEvent,
        busy,
        toast,
        showToast,
        clearToast,
        runAction,
        refresh,
      }}
    >
      {children}
    </LifecareContext.Provider>
  );
}

export function useLifecare() {
  const ctx = useContext(LifecareContext);
  if (!ctx) throw new Error("useLifecare must be used inside LiveProvider");
  return ctx;
}
