import { connection } from "next/server";
import { cookies } from "next/headers";
import { realtimeBus, type RealtimeMessage } from "@/lib/realtime/event-bus";
import { adapter } from "@/lib/data/adapter";
import { SESSION_COOKIE, resolveViewerByToken } from "@/lib/auth/session";
import type { Viewer } from "@/lib/auth/types";

function shouldDeliver(message: RealtimeMessage, viewer: Viewer): boolean {
  if (message.type === "hello" || message.type === "heartbeat") return true;

  if (message.type === "event") {
    const eventOrgId = message.event.orgId;
    if (viewer.isSuperAdmin) {
      return !viewer.activeOrgId || eventOrgId === viewer.activeOrgId || eventOrgId === "platform";
    }
    return eventOrgId === viewer.orgId;
  }

  if (message.type === "control") {
    const c = message.control;
    switch (c.action) {
      case "tenant_created":
        return viewer.isSuperAdmin;
      case "tenant_updated":
        if (viewer.isSuperAdmin) return true;
        return Boolean(c.orgId && c.orgId === viewer.orgId);
      case "session_revoked":
        if (c.userId) return c.userId === viewer.userId;
        if (c.orgId) return c.orgId === viewer.orgId || viewer.isSuperAdmin;
        return false;
      case "access_changed":
      case "user_updated":
        if (c.userId && c.userId === viewer.userId) return true;
        if (viewer.isSuperAdmin) return true;
        if (c.orgId && c.orgId === viewer.orgId && viewer.role === "HOSPITAL_ADMIN") return true;
        return false;
      default:
        return false;
    }
  }
  return false;
}

export async function GET(request: Request) {
  await connection();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const initialViewer = token ? await resolveViewerByToken(token) : null;
  if (!initialViewer || !token) {
    return Response.json({ ok: false, message: "Authentication required." }, { status: 401 });
  }

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (message: RealtimeMessage) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(message)}\n\n`));
        } catch {
          cleanup();
        }
      };

      const unsubscribe = realtimeBus.subscribe((message) => {
        if (shouldDeliver(message, initialViewer)) send(message);
      });

      const heartbeat = setInterval(() => {
        void (async () => {
          if (closed) return;
          // Re-validate session liveness so revocations propagate even if a broadcast was missed.
          const live = await resolveViewerByToken(token);
          if (!live) {
            send({
              type: "control",
              control: {
                id: crypto.randomUUID(),
                action: "session_revoked",
                userId: initialViewer.userId,
                message: "Your session is no longer active. Please sign in again.",
                at: new Date().toISOString(),
              },
            });
            setTimeout(() => cleanup(), 50);
            return;
          }
          send({ type: "heartbeat", at: new Date().toISOString() });
        })();
      }, 15_000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      };

      request.signal.addEventListener("abort", cleanup);
      send({ type: "hello", mode: adapter.mode, at: new Date().toISOString() });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
