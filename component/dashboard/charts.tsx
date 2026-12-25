"use client";

import { formatCompactMoney } from "@/lib/utils/format";
import { useLifecare } from "../shared/live-provider";
import { Panel } from "../ui";

export type ThroughputPoint = { label: string; visits: number; revenueCents: number };
export type OccupancyPoint = { ward: string; occupied: number; total: number };
export type RevenueCategory = { category: string; amountCents: number };

export function ThroughputChartView({
  data,
  title = "7-Day Throughput & Revenue",
  subtitle = "Visit volume (teal) against billed revenue (blue)",
  height = 190,
  className = "",
}: { data: ThroughputPoint[]; title?: string; subtitle?: string; height?: number; className?: string }) {
  const maxVisits = Math.max(...data.map((d) => d.visits), 1);
  const maxRevenue = Math.max(...data.map((d) => d.revenueCents), 1);
  return <Panel title={title} subtitle={subtitle} className={className} action={<div className="flex items-center gap-3 text-[11px] text-slate-500"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-teal-500" />Visits</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-blue-500" />Revenue</span></div>}>
    {data.length ? <div className="grid grid-cols-7 items-end gap-3 pt-2" style={{ height }}>
      {data.map((d) => <div key={d.label} className="flex h-full min-w-0 flex-col items-center justify-end gap-2"><div className="flex w-full flex-1 items-end justify-center gap-1.5"><div className="w-1/3 rounded-t-md bg-teal-500/90 transition-all" style={{ height: `${Math.max(8, (d.visits / maxVisits) * 100)}%` }} title={`${d.visits} visits`} /><div className="w-1/3 rounded-t-md bg-blue-500/85 transition-all" style={{ height: `${Math.max(8, (d.revenueCents / maxRevenue) * 100)}%` }} title={formatCompactMoney(d.revenueCents)} /></div><div className="text-[11px] font-medium text-slate-500">{d.label}</div><div className="font-mono text-[10px] text-slate-400">{d.visits}v</div></div>)}
    </div> : <ChartEmpty />}
  </Panel>;
}

export function ThroughputChart(props: Omit<Parameters<typeof ThroughputChartView>[0], "data">) {
  const { snapshot } = useLifecare();
  return <ThroughputChartView {...props} data={snapshot.throughput} />;
}

export function OccupancyView({ data, title = "Ward Occupancy", subtitle = "Live bed utilisation by ward", className = "" }: { data: OccupancyPoint[]; title?: string; subtitle?: string; className?: string }) {
  return <Panel title={title} subtitle={subtitle} className={className}>{data.length ? <div className="space-y-4">{data.map((ward) => {
    const pct = Math.round((ward.occupied / Math.max(ward.total, 1)) * 100);
    return <div key={ward.ward}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-medium text-slate-700">{ward.ward}</span><span className="font-mono text-slate-500">{ward.occupied}/{ward.total} · {pct}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${pct >= 85 ? "bg-rose-500" : pct >= 65 ? "bg-amber-500" : "bg-teal-500"}`} style={{ width: `${Math.min(pct, 100)}%` }} /></div></div>;
  })}</div> : <ChartEmpty />}</Panel>;
}

export function OccupancyPanel(props: Omit<Parameters<typeof OccupancyView>[0], "data">) {
  const { snapshot } = useLifecare();
  return <OccupancyView {...props} data={snapshot.occupancy} />;
}

export function RevenueMixView({ data, title = "Revenue Mix", subtitle = "Billed value by service category", className = "" }: { data: RevenueCategory[]; title?: string; subtitle?: string; className?: string }) {
  const total = data.reduce((sum, category) => sum + category.amountCents, 0) || 1;
  const colors = ["#0d9488", "#2563eb", "#d97706", "#7c3aed", "#e11d48", "#64748b"];
  return <Panel title={title} subtitle={subtitle} className={className}>{data.length ? <><div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-100">{data.map((cat, i) => <div key={cat.category} style={{ width: `${(cat.amountCents / total) * 100}%`, backgroundColor: colors[i % colors.length] }} title={`${cat.category}: ${formatCompactMoney(cat.amountCents)}`} />)}</div><div className="space-y-2">{data.map((cat, i) => <div key={cat.category} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colors[i % colors.length] }} />{cat.category}</span><span className="font-mono font-medium text-slate-800">{formatCompactMoney(cat.amountCents)}</span></div>)}</div></> : <ChartEmpty />}</Panel>;
}

export function RevenueMixPanel(props: Omit<Parameters<typeof RevenueMixView>[0], "data">) {
  const { snapshot } = useLifecare();
  return <RevenueMixView {...props} data={snapshot.revenueByCategory} />;
}

function ChartEmpty() {
  return <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">No data available for this chart.</div>;
}
