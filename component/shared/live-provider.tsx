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
import { useRouter } from "next/navigation";
import type { ActionInput } from "@/service";
import type { ActionResult, RealtimeEvent, Snapshot } from "@/lib/domain/types";
import type { RealtimeMessage } from "@/lib/realtime/event-bus";
import type { Viewer } from "@/lib/auth/types";

export type ConnectionStatus = "connecting" | "live" | "reconnecting" | "offline";
export type Toast = { ok: boolean; message: string };

type LifecareContextValue = {
  viewer: Viewer;
  setViewer: (viewer: Viewer) => void;
  snapshot: Snapshot;
  status: ConnectionStatus;
  lastEvent: RealtimeEvent | null;
  busy: boolean;
  toast: Toast | null;
  showToast: (toast: Toast) => void;
  clearToast: () => void;
  runAction: (payload: ActionInput) => Promise<ActionResult>;
  refresh: () => Promise<void>;
  switchTenant: (orgId: string | null) => Promise<boolean>;
};

const LifecareContext = createContext<LifecareContextValue | null>(null);

export function LiveProvider({
  initialSnapshot,
  initialViewer,
  children,
}: {
  initialSnapshot: Snapshot;
  initialViewer: Viewer;
  children: ReactNode;
}) {
  const router = useRouter();
  const [viewer, setViewer] = useState<Viewer>(initialViewer);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewerRef = useRef(viewer);
  useEffect(() => {
    viewerRef.current = viewer;
  }, [viewer]);

  const [prevViewerProp, setPrevViewerProp] = useState(initialViewer);
  if (prevViewerProp !== initialViewer) {
    setPrevViewerProp(initialViewer);
    setViewer(initialViewer);
  }
  const [prevSnapshotProp, setPrevSnapshotProp] = useState(initialSnapshot);
  if (prevSnapshotProp !== initialSnapshot) {
    setPrevSnapshotProp(initialSnapshot);
    setSnapshot(initialSnapshot);
  }

  const showToast = useCallback((next: Toast) => setToast(next), []);
  const clearToast = useCallback(() => setToast(null), []);

  const forceLogout = useCallback(
    (message?: string) => {
      router.push(`/login?reason=session_revoked${message ? `&message=${encodeURIComponent(message)}` : ""}`);
    },
    [router],
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.status === 401) {
        forceLogout("Your session expired or was revoked. Please sign in again.");
        return;
      }
      if (!res.ok) return;
      const next = (await res.json()) as Snapshot;
      if (next && next.state) setSnapshot(next);
    } catch {
      // Keep last known snapshot until the next event or reconnect.
    }
  }, [forceLogout]);

  const syncViewer = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        forceLogout("Your access was revoked by an administrator. Please sign in again.");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { viewer?: Viewer };
      if (data.viewer) setViewer(data.viewer);
    } catch {
      // Offline — keep current viewer.
    }
  }, [forceLogout]);

  const switchTenant = useCallback(
    async (orgId: string | null): Promise<boolean> => {
      try {
        const res = await fetch("/api/auth/switch-tenant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orgId }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        if (!res.ok || !data.ok) {
          showToast({ ok: false, message: data.message ?? "Could not switch hospital." });
          return false;
        }
        await syncViewer();
        await refresh();
        router.refresh();
        if (data.message) showToast({ ok: true, message: data.message });
        return true;
      } catch {
        showToast({ ok: false, message: "Network error while switching hospital." });
        return false;
      }
    },
    [refresh, router, showToast, syncViewer],
  );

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
        const currentViewer = viewerRef.current;
        if (parsed.event.orgId === currentViewer.activeOrgId || currentViewer.isSuperAdmin) {
          setSnapshot((current) => ({
            ...current,
            events: [parsed.event, ...current.events.filter((e) => e.id !== parsed.event.id)].slice(0, 40),
          }));
        }
        if (refreshTimer.current) clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => void refresh(), 120);
        return;
      }

      if (parsed.type === "control") {
        const c = parsed.control;
        const currentViewer = viewerRef.current;

        if (c.action === "session_revoked") {
          // Server only delivers session_revoked to targeted user/org or Super Admin.
          if (c.userId && c.userId !== currentViewer.userId && !currentViewer.isSuperAdmin) return;
          void (async () => {
            const res = await fetch("/api/auth/me", { cache: "no-store" });
            if (res.status === 401) {
              forceLogout(c.message || "Your session was signed out. Please log in again.");
            } else if (c.userId === currentViewer.userId) {
              // Password changed elsewhere but our session survived? Refresh state anyway.
              await syncViewer();
            }
          })();
          return;
        }

        if (c.action === "access_changed") {
          if (c.userId === currentViewer.userId) {
            void (async () => {
              await syncViewer();
              await refresh();
              router.refresh();
              showToast({ ok: true, message: c.message || "Your role/permissions were updated live." });
            })();
          } else if (c.orgId && (c.orgId === currentViewer.orgId || currentViewer.isSuperAdmin)) {
            router.refresh();
          }
          return;
        }

        if (c.action === "tenant_updated") {
          if (currentViewer.isSuperAdmin || !c.orgId || c.orgId === currentViewer.orgId) {
            void syncViewer();
            void refresh();
            router.refresh();
            if (c.message && c.orgId === currentViewer.orgId && c.message.toLowerCase().includes("suspend")) {
              forceLogout(c.message);
            }
          }
          return;
        }

        if (c.action === "tenant_created" || c.action === "user_updated") {
          router.refresh();
          if (c.action === "user_updated" && c.orgId && c.orgId === currentViewer.orgId) {
            void refresh();
          }
        }
      }
    };
    source.onerror = () => {
      setStatus((prev) => (prev === "live" ? "reconnecting" : "offline"));
    };

    return () => {
      source.close();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [forceLogout, refresh, router, showToast, syncViewer, viewer.activeOrgId]);

  const runAction = useCallback(
    async (payload: ActionInput): Promise<ActionResult> => {
      setBusy(true);
      try {
        const res = await fetch("/api/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          forceLogout("Your session expired. Please sign in again.");
          return { ok: false, code: "UNAUTHORIZED", message: "Authentication required.", snapshot };
        }
        const result = (await res.json()) as ActionResult;
        if (result && result.snapshot && result.snapshot.state) {
          setSnapshot(result.snapshot);
        } else {
          void refresh();
        }
        if (result.event) setLastEvent(result.event);
        return result;
      } catch {
        return { ok: false, message: "Network error — please retry", snapshot };
      } finally {
        setBusy(false);
      }
    },
    [forceLogout, refresh, snapshot],
  );

  return (
    <LifecareContext.Provider
      value={{
        viewer,
        setViewer,
        snapshot,
        status,
        lastEvent,
        busy,
        toast,
        showToast,
        clearToast,
        runAction,
        refresh,
        switchTenant,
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
