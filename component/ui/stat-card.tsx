import type { ReactNode } from "react";

export function StatCard({ label, value, detail, trend, icon, className = "" }: { label: string; value: ReactNode; detail?: ReactNode; trend?: ReactNode; icon?: ReactNode; className?: string }) {
  return <article className={`rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}><div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>{icon}{trend != null && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{trend}</span>}</div><div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</div>{detail != null && <div className="mt-1 text-[11px] text-slate-500">{detail}</div>}</article>;
}
