"use client";

import { formatCompactMoney } from "@/lib/format";
import { useLifecare } from "./live-provider";
import { Panel } from "./ui";

export function ThroughputChart() {
  const { snapshot } = useLifecare();
  const data = snapshot.throughput;
  const maxVisits = Math.max(...data.map((d) => d.visits), 1);
  const maxRevenue = Math.max(...data.map((d) => d.revenueCents), 1);

  return (
    <Panel
      title="7-Day Throughput & Revenue"
      subtitle="Visit volume (teal) against billed revenue (blue)"
      action={
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-teal-500" /> Visits
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-blue-500" /> Revenue
          </span>
        </div>
      }
    >
      <div className="grid grid-cols-7 items-end gap-3 pt-2" style={{ height: 190 }}>
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-col items-center justify-end gap-2">
            <div className="flex w-full flex-1 items-end justify-center gap-1.5">
              <div
                className="w-1/3 rounded-t-md bg-teal-500/90 transition-all"
                style={{ height: `${Math.max(8, (d.visits / maxVisits) * 100)}%` }}
                title={`${d.visits} visits`}
              />
              <div
                className="w-1/3 rounded-t-md bg-blue-500/85 transition-all"
                style={{ height: `${Math.max(8, (d.revenueCents / maxRevenue) * 100)}%` }}
                title={formatCompactMoney(d.revenueCents)}
              />
            </div>
            <div className="text-[11px] font-medium text-slate-500">{d.label}</div>
            <div className="font-mono text-[10px] text-slate-400">{d.visits}v</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function OccupancyPanel() {
  const { snapshot } = useLifecare();
  return (
    <Panel title="Ward Occupancy" subtitle="Live bed utilisation by ward">
      <div className="space-y-4">
        {snapshot.occupancy.map((ward) => {
          const pct = Math.round((ward.occupied / Math.max(ward.total, 1)) * 100);
          return (
            <div key={ward.ward}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{ward.ward}</span>
                <span className="font-mono text-slate-500">
                  {ward.occupied}/{ward.total} · {pct}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${pct >= 85 ? "bg-rose-500" : pct >= 65 ? "bg-amber-500" : "bg-teal-500"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

export function RevenueMixPanel() {
  const { snapshot } = useLifecare();
  const total = snapshot.revenueByCategory.reduce((s, c) => s + c.amountCents, 0) || 1;
  const colors = ["#0d9488", "#2563eb", "#d97706", "#7c3aed", "#e11d48", "#64748b"];
  return (
    <Panel title="Revenue Mix" subtitle="Billed value by service category">
      <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-100">
        {snapshot.revenueByCategory.map((cat, i) => (
          <div
            key={cat.category}
            style={{
              width: `${(cat.amountCents / total) * 100}%`,
              backgroundColor: colors[i % colors.length],
            }}
            title={`${cat.category}: ${formatCompactMoney(cat.amountCents)}`}
          />
        ))}
      </div>
      <div className="space-y-2">
        {snapshot.revenueByCategory.map((cat, i) => (
          <div key={cat.category} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: colors[i % colors.length] }}
              />
              {cat.category}
            </span>
            <span className="font-mono font-medium text-slate-800">
              {formatCompactMoney(cat.amountCents)}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
