import type { ReactNode } from "react";
import { Activity, Building2, CalendarDays, CreditCard, Package, Users } from "lucide-react";

export function StatCard({ label, value, detail, trend, icon, className = "" }: {
  label: string; value: ReactNode; detail?: ReactNode; trend?: ReactNode; icon?: ReactNode; className?: string;
}) {
  const Icon = /hospital|tenant/i.test(label) ? Building2
    : /appointment|visit/i.test(label) ? CalendarDays
    : /revenue|billing|payment|subscription/i.test(label) ? CreditCard
    : /stock|inventory|order/i.test(label) ? Package
    : /staff|user|patient|account/i.test(label) ? Users : Activity;
  return (
    <article className={`rounded-[20px] border border-theme-border-strong bg-theme-surface p-5 shadow-[0_8px_22px_-18px_rgba(30,60,90,0.25)] ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-theme-surface-tint text-theme-body">{icon ?? <Icon size={19} />}</span>
        {trend != null && <span className="rounded-full bg-theme-surface-soft px-2.5 py-1 text-[10px] font-semibold text-theme-body">{trend}</span>}
      </div>
      <div className="mt-3 text-xs font-medium text-theme-muted">{label}</div>
      <div className="mt-1 text-3xl font-bold leading-none tracking-tight text-theme-ink">{value}</div>
      {detail != null && <div className="mt-2 text-[11px] text-theme-muted">{detail}</div>}
    </article>
  );
}
