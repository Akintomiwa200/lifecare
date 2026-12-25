import type { ReactNode } from "react";
import { Activity, ArrowRight, Building2, CalendarDays, ChevronDown, CircleUserRound, Play, Search, Sun } from "lucide-react";
import { SiteButton } from "./primitives";

export function HeroSection({
  title,
  description,
  primaryAction,
  secondaryAction,
  preview,
  className = "",
}: {
  title: ReactNode;
  description?: ReactNode;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  preview?: ReactNode;
  className?: string;
}) {
  return <section className={`relative isolate overflow-hidden bg-[#dff5f3] px-4 pb-0 pt-10 sm:px-8 sm:pt-14 ${className}`}>
    <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_42%,rgba(255,255,255,0.94)_0%,rgba(240,251,249,0.78)_34%,rgba(166,222,223,0.75)_100%)]" />
    <div className="absolute inset-0 -z-10 opacity-40" style={{ backgroundImage: "linear-gradient(90deg, transparent 49.7%, rgba(255,255,255,.8) 50%, transparent 50.3%)", backgroundSize: "84px 100%" }} />
    <div className="mx-auto max-w-6xl text-center"><h1 className="mx-auto max-w-4xl text-[2.65rem] font-semibold leading-[1.05] tracking-[-0.055em] text-[#30343a] sm:text-6xl lg:text-[4.1rem]">{title}</h1>{description && <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">{description}</p>}{(primaryAction || secondaryAction) && <div className="mt-6 flex flex-wrap justify-center gap-3">{primaryAction && <SiteButton href={primaryAction.href} size="sm">{primaryAction.label}<ArrowRight size={14} /></SiteButton>}{secondaryAction && <SiteButton href={secondaryAction.href} size="sm" variant="secondary"><Play size={12} />{secondaryAction.label}</SiteButton>}</div>}</div>
    {preview && <div className="relative mx-auto mt-10 w-[min(1120px,96vw)] origin-top rounded-[26px] border-[9px] border-white/75 bg-white shadow-[0_32px_90px_rgba(11,91,96,.2)] sm:mt-12 sm:rotate-[-1deg] sm:rounded-[32px] sm:border-[12px]">{preview}</div>}
  </section>;
}

/** Static product preview for marketing pages. Pass dashboard data through props to customize it. */
export function HospitalDashboardPreview({
  brand = "Lifecare",
  title = "Hospital Command Dashboard",
  subtitle = "Executive overview of hospital operations",
  metrics = [
    { label: "Today’s Appointments", value: "248", note: "↗ 12% vs last week" },
    { label: "In Progress", value: "42", note: "↗ 8% vs last week" },
    { label: "Waiting", value: "15", note: "↘ 4% vs last week" },
    { label: "Completed", value: "191", note: "↗ 12% vs last week" },
  ],
  className = "",
}: {
  brand?: string;
  title?: string;
  subtitle?: string;
  metrics?: { label: string; value: string; note?: string }[];
  className?: string;
}) {
  return <div className={`flex min-h-[440px] overflow-hidden rounded-[18px] bg-[#f8fafb] text-left sm:min-h-[530px] ${className}`}>
    <aside className="hidden w-[170px] shrink-0 border-r border-slate-100 bg-white px-3 py-4 sm:block"><div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-900"><Activity size={15} className="text-teal-600" />{brand}</div><div className="mt-5 rounded-md bg-teal-50 px-2 py-2 text-[9px] font-semibold text-teal-800">▦ &nbsp; Dashboard</div><p className="mt-4 px-2 text-[8px] text-slate-400">Clinical</p>{["OPD", "IPD & Beds", "EMR / EHR", "Operation Theatre"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌁ &nbsp; {item}</div>)}<p className="mt-4 px-2 text-[8px] text-slate-400">Diagnostics</p>{["Laboratory", "Radiology", "Pharmacy"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌗ &nbsp; {item}</div>)}<p className="mt-4 px-2 text-[8px] text-slate-400">Operations</p>{["Patients", "Staff", "Inventory", "Billing"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌁ &nbsp; {item}</div>)}</aside>
    <div className="min-w-0 flex-1"><div className="flex h-12 items-center justify-between border-b border-slate-100 bg-white px-3 sm:px-5"><div className="flex w-[55%] items-center gap-2 text-[9px] text-slate-400"><Search size={12} />Search patients, appointments, records...</div><div className="flex items-center gap-3 text-slate-400"><Sun size={12} /><span className="text-xs">♧</span><CircleUserRound size={20} className="text-teal-700" /><span className="hidden text-[8px] text-slate-700 sm:block">Dr. A. Rahman<br /><span className="text-slate-400">Administrator</span></span><ChevronDown size={10} /></div></div>
      <div className="p-3 sm:p-5"><div className="mb-3"><h2 className="text-sm font-semibold text-slate-900 sm:text-base">{title}</h2><p className="mt-0.5 text-[9px] text-slate-500">{subtitle}</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{metrics.map((metric, i) => <div key={`${metric.label}-${i}`} className="rounded-xl border border-slate-100 bg-white p-3 shadow-[0_4px_16px_rgba(15,23,42,.03)]"><p className="flex items-center gap-1 text-[8px] text-slate-500"><CalendarDays size={10} />{metric.label}</p><p className="mt-2 text-xl font-semibold text-slate-900">{metric.value}</p>{metric.note && <p className={`mt-1 text-[8px] ${metric.note.startsWith("↘") ? "text-amber-600" : "text-emerald-600"}`}>{metric.note}</p>}</div>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1.25fr_0.75fr]"><div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"><div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold text-slate-800">Revenue Trend</h3><span className="flex items-center gap-1 text-[8px] text-slate-400">Month <ChevronDown size={9} /></span></div><div className="relative mt-3 h-40 overflow-hidden border-b border-slate-100 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_38px,#f1f5f9_39px)]"><div className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-teal-100/80 to-transparent" style={{ clipPath: "polygon(0 76%,8% 66%,16% 75%,24% 52%,32% 61%,40% 43%,48% 60%,56% 55%,64% 65%,72% 39%,80% 50%,88% 24%,94% 35%,100% 0,100% 100%,0 100%)" }} /><svg className="absolute inset-0 h-full w-full" viewBox="0 0 500 150" preserveAspectRatio="none" aria-label="Revenue trend chart"><polyline points="0,110 40,95 80,108 120,72 160,86 200,61 240,84 280,78 320,91 360,52 400,69 440,28 470,42 500,8" fill="none" stroke="#2ba9a3" strokeWidth="2" /></svg><div className="absolute left-[48%] top-8 rounded-lg bg-white p-2 text-[8px] shadow-md"><span className="text-slate-400">April 2025</span><br /><b className="text-slate-800">65K</b> Revenue</div></div><div className="mt-2 flex justify-between text-[8px] text-slate-400"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span></div></div><div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"><div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold text-slate-800">Patient Flow</h3><span className="flex items-center gap-1 text-[8px] text-slate-400">Week <ChevronDown size={9} /></span></div><div className="mt-7 flex h-32 items-end justify-around gap-2">{[45,68,54,86,63,73,49].map((height, i) => <div key={i} className="flex h-full flex-1 items-end"><div className={`w-full rounded-t-md ${i === 3 ? "bg-teal-500" : "bg-slate-100"}`} style={{ height: `${height}%` }} /></div>)}</div><div className="mt-2 flex justify-around text-[8px] text-slate-400"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div></div></div></div>
    </div>
  </div>;
}
