"use client";

import { useCallback, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import type { RealtimeEvent } from "@/lib/domain/types";
import { DOMAINS } from "@/lib/domain/domains";
import { Badge, Panel } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { authInputClass } from "../auth/auth-shared";

export function AuditClient({
  initialEvents,
  isSuperAdmin,
  hospitalNames,
}: {
  initialEvents: RealtimeEvent[];
  isSuperAdmin: boolean;
  hospitalNames: Record<string, string>;
}) {
  const { lastEvent, viewer, showToast } = useLifecare();
  const [events, setEvents] = useState(initialEvents);
  const [domainFilter, setDomainFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [prevInitial, setPrevInitial] = useState(initialEvents);
  if (prevInitial !== initialEvents) {
    setPrevInitial(initialEvents);
    setEvents(initialEvents);
  }

  const [prevLiveId, setPrevLiveId] = useState<string | null>(null);
  const liveKey = lastEvent?.id ?? null;
  if (liveKey !== prevLiveId) {
    setPrevLiveId(liveKey);
    if (lastEvent && !(viewer.activeOrgId && lastEvent.orgId && lastEvent.orgId !== viewer.activeOrgId)) {
      setEvents((prev) =>
        prev.some((e) => e.id === lastEvent.id) ? prev : [lastEvent, ...prev].slice(0, 500),
      );
    }
  }

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/tenant/audit?limit=300", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { events: RealtimeEvent[] };
        setEvents(data.events);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  function exportCsv() {
    const rows = [
      ["Timestamp", "Domain", "Action", "Actor", "Hospital", "Summary", "Entity ID"],
      ...filtered.map((e) => [
        String(e.createdAt),
        e.domain,
        e.action,
        e.actor,
        e.orgId ? hospitalNames[e.orgId] ?? e.orgId : "Platform",
        e.summary,
        e.entityId ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lifecare-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ ok: true, message: "Audit log exported to CSV." });
  }

  const filtered = events.filter((e) => {
    const matchesDomain = domainFilter === "ALL" || e.domain === domainFilter;
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      e.summary.toLowerCase().includes(q) ||
      e.actor.toLowerCase().includes(q) ||
      e.action.toLowerCase().includes(q) ||
      (e.entityId ?? "").toLowerCase().includes(q);
    return matchesDomain && matchesQ;
  });

  return (
    <div className="space-y-6">
      <Panel
        title="Security & Domain Audit Stream"
        subtitle={
          viewer.isSuperAdmin && !viewer.activeOrgId
            ? "Viewing audit events across ALL hospital tenants and platform administration"
            : `Scoped to ${viewer.activeOrgName ?? "your hospital"} · Live SSE updates`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} /> Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, actor, summary, entity ID…"
            className={`${authInputClass} max-w-sm`}
          />
          <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className={`${authInputClass} w-auto`}>
            <option value="ALL">All domains</option>
            {DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            <option value="system">System / Security</option>
          </select>
          <span className="text-xs font-semibold text-slate-500">{filtered.length} matching events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-3 font-semibold">Time</th>
                <th className="pb-2.5 pr-3 font-semibold">Domain / Action</th>
                <th className="pb-2.5 pr-3 font-semibold">Event</th>
                <th className="pb-2.5 pr-3 font-semibold">Actor</th>
                {isSuperAdmin && <th className="pb-2.5 font-semibold">Tenant</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-slate-500">
                    {String(e.createdAt).slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge value={e.action} tone="slate" />
                  </td>
                  <td className="py-2.5 pr-3 text-slate-800">{e.summary}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{e.actor}</td>
                  {isSuperAdmin && (
                    <td className="py-2.5 text-slate-600">
                      {e.orgId ? hospitalNames[e.orgId] ?? e.orgId : "Platform-wide"}
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={isSuperAdmin ? 5 : 4} className="py-10 text-center text-xs text-slate-500">
                    No audit events match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
