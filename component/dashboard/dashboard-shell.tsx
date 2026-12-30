"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  Baby,
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardPlus,
  CreditCard,
  DatabaseBackup,
  FileCheck2,
  FileHeart,
  FlaskConical,
  Globe2,
  HeartHandshake,
  KeyRound,
  Landmark,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Microscope,
  Pill,
  Receipt,
  ScanLine,
  Scissors,
  ScrollText,
  ServerCog,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Siren,
  Stethoscope,
  Tags,
  UserCog,
  Users,
  Warehouse,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { MODULES } from "@/lib/domain/domains";
import { formatClock } from "@/lib/utils/format";
import { ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import { getAllowedDomainGroups, getDashboardPageMeta, getSidebarSections } from "@/lib/auth/navigation";
import type { TenantSummary } from "@/lib/auth/types";
import { useLifecare } from "../shared/live-provider";

const ICONS: Record<string, ReactNode> = {
  Activity: <Activity size={16} />,
  Baby: <Baby size={16} />,
  BarChart3: <BarChart3 size={16} />,
  BedDouble: <BedDouble size={16} />,
  Building2: <Building2 size={16} />,
  CalendarCheck: <CalendarCheck size={16} />,
  ClipboardPlus: <ClipboardPlus size={16} />,
  CreditCard: <CreditCard size={16} />,
  DatabaseBackup: <DatabaseBackup size={16} />,
  FileCheck2: <FileCheck2 size={16} />,
  FileHeart: <FileHeart size={16} />,
  FlaskConical: <FlaskConical size={16} />,
  Globe2: <Globe2 size={16} />,
  HeartHandshake: <HeartHandshake size={16} />,
  KeyRound: <KeyRound size={16} />,
  Landmark: <Landmark size={16} />,
  LayoutDashboard: <LayoutDashboard size={16} />,
  ListChecks: <ListChecks size={16} />,
  Microscope: <Microscope size={16} />,
  Pill: <Pill size={16} />,
  Receipt: <Receipt size={16} />,
  Scissors: <Scissors size={16} />,
  ScanLine: <ScanLine size={16} />,
  ScrollText: <ScrollText size={16} />,
  ServerCog: <ServerCog size={16} />,
  Settings2: <Settings2 size={16} />,
  ShieldCheck: <ShieldCheck size={16} />,
  ShoppingCart: <ShoppingCart size={16} />,
  Siren: <Siren size={16} />,
  Stethoscope: <Stethoscope size={16} />,
  Tags: <Tags size={16} />,
  UserCog: <UserCog size={16} />,
  Users: <Users size={16} />,
  Warehouse: <Warehouse size={16} />,
};

function roleBadgeClass(role: string) {
  if (role === "SUPER_ADMIN") return "border-violet-200 bg-violet-50 text-violet-700";
  if (role === "HOSPITAL_ADMIN") return "border-teal-200 bg-teal-50 text-teal-700";
  return "border-sky-200 bg-sky-50 text-sky-700";
}

export function DashboardShell({
  children,
  tenants = [],
}: {
  children: ReactNode;
  tenants?: TenantSummary[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { snapshot, viewer, status, lastEvent, toast, clearToast, switchTenant, showToast } = useLifecare();
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [mobileNav, setMobileNav] = useState(false);
  const [clock, setClock] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const sections = getSidebarSections(viewer);
  const domainGroups = getAllowedDomainGroups(viewer);

  useEffect(() => {
    const update = () => setClock(formatClock(new Date()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => clearToast(), 6500);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const currentModule = MODULES.find((m) => pathname === `/modules/${m.domain}/${m.slug}`);
  const meta = getDashboardPageMeta(pathname);
  const pageTitle =
    meta?.title ??
    currentModule?.name ??
    (pathname === "/dashboard"
      ? viewer.isSuperAdmin && !viewer.activeOrgId
        ? "Platform Overview"
        : "Hospital Command Dashboard"
      : "Lifecare Workspace");
  const pageSubtitle =
    pathname === "/dashboard" && viewer.isSuperAdmin && !viewer.activeOrgId
      ? "Hospital tenants, SaaS subscriptions, global accounts and platform-wide activity"
      : meta?.subtitle ??
        currentModule?.description ??
        "Hospital operations, clinical delivery, commercial performance — unified in real time";

  const statusLabel =
    status === "live"
      ? "Real-time live"
      : status === "connecting"
        ? "Connecting…"
        : status === "reconnecting"
          ? "Reconnecting…"
          : "Offline";

  const contextName = viewer.isSuperAdmin
    ? viewer.activeOrgName ?? "Lifecare SaaS Platform"
    : viewer.activeOrgName ?? snapshot.organization.name;
  const contextCode = viewer.isSuperAdmin
    ? viewer.activeOrgCode ?? "ALL-TENANTS"
    : viewer.activeOrgCode ?? snapshot.organization.code;

  async function handleTenantSwitch(orgId: string | null) {
    setSwitching(true);
    try {
      await switchTenant(orgId);
    } finally {
      setSwitching(false);
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      showToast({ ok: false, message: "Could not sign out — please retry." });
      setSigningOut(false);
    }
  }

  const initials = viewer.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex min-h-screen bg-[#f6f8fa] text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[278px] flex-col bg-[#0c1b2a] text-slate-200 transition-transform lg:static lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5"
            onClick={() => setMobileNav(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-base font-black text-[#0c1b2a]">
              L
            </span>
            <span>
              <span className="block text-base font-bold leading-tight tracking-tight text-white">
                lifecare
              </span>
              <span className="block text-[10px] uppercase tracking-[0.18em] text-teal-300/80">
                Multi-Tenant HIS SaaS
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

        {/* Active context card */}
        <div className="border-b border-white/10 px-5 py-3">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            <span>{viewer.isSuperAdmin && !viewer.activeOrgId ? "Platform Scope" : "Hospital Tenant"}</span>
            {viewer.isSuperAdmin && (
              <Globe2 size={12} className="text-teal-300" aria-label="Platform owner" />
            )}
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-white" title={contextName}>
            {contextName}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] text-teal-300">
              {contextCode}
            </span>
            <span>{snapshot.mode === "postgres" ? "PostgreSQL" : "Live store"}</span>
          </div>
          {viewer.isSuperAdmin && (
            <div className="mt-2.5">
              {viewer.activeOrgId ? (
                <button
                  type="button"
                  onClick={() => void handleTenantSwitch(null)}
                  disabled={switching}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/25"
                >
                  <ArrowLeftRight size={12} />
                  {switching ? "Switching…" : "Exit to Platform Overview"}
                </button>
              ) : (
                <p className="text-[10px] leading-snug text-slate-400">
                  Pick a hospital below to view or operate its live workspace.
                </p>
              )}
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.id} className="mb-4">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                {section.title}
              </div>
              <div className="mt-1 space-y-0.5">
                {section.items.map((item) => {
                  const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={`${section.id}-${item.href}`}
                      href={item.href}
                      onClick={() => setMobileNav(false)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                        active
                          ? "bg-teal-500 font-semibold text-[#082032]"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className={active ? "text-[#082032]" : "text-slate-400"}>
                        {ICONS[item.icon] ?? <LayoutDashboard size={16} />}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {domainGroups.length > 0 && (
            <div className="mb-2 border-t border-white/10 pt-3">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Hospital Modules ({domainGroups.reduce((n, d) => n + d.modules.length, 0)})
              </div>
            </div>
          )}

          {domainGroups.map((domain) => {
            const collapsed = collapsedGroups[domain.id];
            return (
              <div key={domain.id} className="mb-4">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({ ...prev, [domain.id]: !prev[domain.id] }))
                  }
                  className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 hover:text-white"
                >
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: domain.color }} />
                    {domain.shortName}
                  </span>
                  <span className="text-[10px] text-slate-500">{collapsed ? "+" : "−"}</span>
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
            <span className={status === "live" ? "text-emerald-300" : "text-amber-300"}>{statusLabel}</span>
            <span className="ml-auto font-mono text-[10px] text-slate-400">{clock ?? "--:--:--"}</span>
          </div>
          <div className="mt-1 truncate text-[10px] text-slate-500">
            {lastEvent ? `Last: ${lastEvent.summary}` : `Signed in as ${ROLE_SHORT_LABELS[viewer.role]}`}
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 lg:hidden"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <LayoutDashboard size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900">{pageTitle}</h1>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${roleBadgeClass(viewer.role)}`}>
                  {ROLE_SHORT_LABELS[viewer.role]}
                </span>
              </div>
              <p className="truncate text-xs text-slate-500">{pageSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {viewer.isSuperAdmin && (
              <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-xs">
                <Building2 size={14} className="text-teal-700" />
                <select
                  aria-label="Switch hospital tenant context"
                  value={viewer.activeOrgId ?? ""}
                  disabled={switching}
                  onChange={(e) => void handleTenantSwitch(e.target.value || null)}
                  className="max-w-[190px] cursor-pointer bg-transparent text-xs font-semibold text-slate-800 outline-none sm:max-w-[230px]"
                >
                  <option value="">All Hospitals (Platform Overview)</option>
                  {tenants.map((t) => (
                    <option key={t.organization.id} value={t.organization.id}>
                      {t.organization.name} ({t.organization.code})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold sm:inline-flex ${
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

            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] text-slate-600 xl:inline">
              {clock ?? "--:--:--"}
            </span>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:bg-slate-50"
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0c1b2a] text-[11px] font-bold text-teal-300">
                  {initials || "U"}
                </span>
                <span className="hidden sm:block">
                  <span className="block max-w-[130px] truncate text-xs font-semibold text-slate-800">
                    {viewer.name}
                  </span>
                  <span className="block text-[10px] text-slate-500">{ROLE_SHORT_LABELS[viewer.role]}</span>
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <div className="text-xs font-bold text-slate-900">{viewer.name}</div>
                    <div className="truncate text-[11px] text-slate-500">{viewer.email}</div>
                    <div className="mt-1 text-[10px] font-semibold text-teal-700">{viewer.roleLabel}</div>
                    {viewer.department && (
                      <div className="text-[10px] text-slate-400">Dept: {viewer.department}</div>
                    )}
                  </div>
                  <div className="py-1">
                    <Link
                      href="/dashboard/account"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <KeyRound size={14} /> Account & Password
                    </Link>
                    {(viewer.permissions.includes("roles:view") || viewer.role === "HOSPITAL_ADMIN" || viewer.isSuperAdmin) && (
                      <Link
                        href="/dashboard/roles"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <ShieldCheck size={14} /> Roles & Permissions Matrix
                      </Link>
                    )}
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut size={14} /> {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-6 lg:px-8">{children}</main>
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
          <button type="button" onClick={clearToast} className="ml-2 opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
