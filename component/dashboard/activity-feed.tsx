"use client";

import { Activity } from "lucide-react";
import { DOMAINS } from "@/lib/domain/domains";
import { formatDateTime } from "@/lib/utils/format";
import { useLifecare } from "../shared/live-provider";
import { Badge, Panel } from "../ui";
import type { DomainId } from "@/lib/domain/domains";

const domainColor: Record<string, string> = {
  patient: "var(--theme-primary)",
  clinical: "#2563eb",
  "it-core": "#7c3aed",
  commercial: "#d97706",
  system: "#64748b",
};

export function ActivityFeed({ limit = 12 }: { limit?: number }) {
  const { snapshot, lastEvent } = useLifecare();
  const events = snapshot.events.slice(0, limit);

  return (
    <Panel
      title="Live Activity Stream"
      subtitle="Cross-domain event bus · Postgres LISTEN/NOTIFY + SSE"
      action={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <Activity size={12} />
          {lastEvent ? "New event received" : "Listening"}
        </span>
      }
    >
      <div className="space-y-3">
        {events.map((event) => {
          const moduleDef = DOMAINS.flatMap((d) => d.modules).find(
            (m) => m.slug === event.module,
          );
          return (
            <div
              key={event.id}
              className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/50 p-3"
            >
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: domainColor[event.domain] ?? "#64748b" }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {event.summary}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <Badge value={event.domain.replace("-", " ")} tone="slate" />
                  <span className="font-medium text-slate-600">
                    {moduleDef?.name ?? event.module}
                  </span>
                  <span>·</span>
                  <span>{event.actor}</span>
                  <span>·</span>
                  <span className="font-mono">{formatDateTime(event.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
        {events.length === 0 && (
          <p className="py-8 text-center text-xs text-slate-500">
            No activity yet. Trigger an operational action to see it stream live.
          </p>
        )}
      </div>
    </Panel>
  );
}

export function DomainHealth() {
  const { snapshot } = useLifecare();
  const counts = new Map<DomainId | "system", number>();
  for (const event of snapshot.events) {
    counts.set(event.domain, (counts.get(event.domain) ?? 0) + 1);
  }
  return (
    <Panel title="Domain Signal" subtitle="Recent real-time events by integrated domain">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DOMAINS.map((domain) => (
          <div
            key={domain.id}
            className="rounded-lg border border-slate-100 bg-slate-50/60 p-3"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: domain.color }}
              />
              <span className="truncate text-[11px] font-semibold text-slate-600">
                {domain.shortName}
              </span>
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900">
              {counts.get(domain.id) ?? 0}
            </div>
            <div className="text-[10px] text-slate-400">recent events</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
