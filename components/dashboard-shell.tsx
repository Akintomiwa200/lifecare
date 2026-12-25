"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Baby,
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  ClipboardPlus,
  DatabaseBackup,
  FileCheck2,
  FileHeart,
  FlaskConical,
  HeartHandshake,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Microscope,
  Pill,
  Receipt,
  Scissors,
  ScanLine,
  ServerCog,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Siren,
  Stethoscope,
  Tags,
  Users,
  Warehouse,
  Wifi,
  WifiOff,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { DOMAINS, MODULES } from "@/lib/domains";
import { formatClock } from "@/lib/format";
import { useLifecare } from "./live-provider";

const ICONS: Record<string, ReactNode> = {
  Activity: <Activity size={16} />,
  Baby: <Baby size={16} />,
  BarChart3: <BarChart3 size={16} />,
  BedDouble: <BedDouble size={16} />,
  Building2: <Building2 size={16} />,
  CalendarCheck: <CalendarCheck size={16} />,
  ClipboardPlus: <ClipboardPlus size={16} />,
  DatabaseBackup: <DatabaseBackup size={16} />,
  FileCheck2: <FileCheck2 size={16} />,
  FileHeart: <FileHeart size={16} />,
  FlaskConical: <FlaskConical size={16} />,
  HeartHandshake: <HeartHandshake size={16} />,
  Landmark: <Landmark size={16} />,
  LayoutDashboard: <LayoutDashboard size={16} />,
  ListChecks: <ListChecks size={16} />,
  Microscope: <Microscope size={16} />,
  Pill: <Pill size={16} />,
  Receipt: <Receipt size={16} />,
  Scissors: <Scissors size={16} />,
  ScanLine: <ScanLine size={16} />,
  ServerCog: <ServerCog size={16} />,
  Settings2: <Settings2 size={16} />,
  ShieldCheck: <ShieldCheck size={16} />,
  ShoppingCart: <ShoppingCart size={16} />,
  Siren: <Siren size={16} />,
  Stethoscope: <Stethoscope size={16} />,
  Tags: <Tags size={16} />,
  Users: <Users size={16} />,
  Warehouse: <Warehouse size={16} />,
};

export type Toast = { ok: boolean; message: string };

export function DashboardShell({
  children,
  onToast,
  toast,
}: {
  children: ReactNode;
  onToast: (toast: Toast | null) => void;
  toast: Toast | null;
}) {
  const pathname = usePathname();
  const { snapshot, status, lastEvent } = useLifecare();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileNav, setMobileNav] = useState(false);
  const [clock, setClock] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setClock(formatClock(new Date()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => onToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast, onToast]);

  const currentModule = MODULES.find(
    (m) => pathname === `/modules/${m.domain}/${m.slug}`,
  );
  const pageTitle = pathname === "/" ? "Enterprise Dashboard" : currentModule?.name ?? "Lifecare";
  const pageSubtitle =
    pathname === "/"
      ? "Hospital operations, clinical delivery, commercial performance — unified in real time"
      : currentModule?.description ?? "";

  const statusLabel =
    status === "live"
      ? "Real-time live"
      : status === "connecting"
        ? "Connecting…"
        : status === "reconnecting"
          ? "Reconnecting…"
          : "Offline";

  return (
    <div className="flex min-h-screen bg-[#f6f8fa] text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[278px] flex-col bg-[#0c1b2a] text-slate-200 transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileNav(false)}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-base font-black text-[#0c1b2a]">
              L
            </span>
            <span>
              <span className="block text-base font-bold leading-tight tracking-tight text-white">
                lifecare
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-teal-300/80">
                HIS · HaaS Platform
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden"
            onClick={() => setMobileNav(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-white/10 px-5 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Active Tenant
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-white">
            {snapshot.organization.name}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
            <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] text-teal-300">
              {snapshot.organization.code}
            </span>
            <span>{snapshot.mode === "postgres" ? "PostgreSQL" : "Demo data"}</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <Link
            href="/"
            onClick={() => setMobileNav(false)}
            className={`mb-4 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              pathname === "/"
                ? "bg-teal-500 text-[#082032]"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <LayoutDashboard size={16} />
            Command Dashboard
          </Link>

          {DOMAINS.map((domain) => {
            const collapsed = collapsedGroups[domain.id];
            return (
              <div key={domain.id} className="mb-4">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({
                      ...prev,
                      [domain.id]: !prev[domain.id],
                    }))
                  }
                  className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: domain.color }}
                    />
                    {domain.shortName}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {collapsed ? "+" : "−"}
                  </span>
                </button>
                {!collapsed && (
                  <div className="mt-1 space-y-0.5">
                    {domain.modules.map((module) => {
                      const href = `/modules/${module.domain}/${module.slug}`;
                      const active = pathname === href;
                      return (
                        <Link
                          key={module.slug}
                          href={href}
                          onClick={() => setMobileNav(false)}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs transition ${
                            active
                              ? "bg-white/12 font-semibold text-white"
                              : "text-slate-300/90 hover:bg-white/8 hover:text-white"
                          }`}
                        >
                          <span className="text-slate-400">
                            {ICONS[module.icon] ?? <Activity size={16} />}
                          </span>
                          <span className="truncate">{module.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-5 py-3">
          <div className="flex items-center gap-2 text-[11px]">
            {status === "live" ? (
              <Wifi size={14} className="text-emerald-400" />
            ) : (
              <WifiOff size={14} className="text-amber-400" />
            )}
            <span className={status === "live" ? "text-emerald-300" : "text-amber-300"}>
              {statusLabel}
            </span>
            <span className="ml-auto font-mono text-[10px] text-slate-400">{clock ?? "--:--:--"}</span>
          </div>
          <div className="mt-1 truncate text-[10px] text-slate-500">
            {lastEvent ? `Last: ${lastEvent.summary}` : "Awaiting live events"}
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-5 py-3.5 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 lg:hidden"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <LayoutDashboard size={18} />
            </button>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                {pageTitle}
              </h1>
              <p className="text-xs text-slate-500">{pageSubtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                status === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${status === "live" ? "animate-pulse bg-emerald-500" : "bg-amber-500"}`}
              />
              {statusLabel}
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] text-slate-600 sm:inline">
              {clock ?? "--:--:--"}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-6 lg:px-8">
          {children}
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex max-w-md items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.message}</span>
          <button type="button" onClick={() => onToast(null)} className="ml-2 opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
