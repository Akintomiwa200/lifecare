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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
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
  LifeBuoy,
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
  UserRound,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { MODULES } from "@/lib/domain/domains";
import { ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import { getAllowedDomainGroups, getDashboardPageMeta, getSidebarSections } from "@/lib/auth/navigation";
import type { TenantSummary } from "@/lib/auth/types";
import { useLifecare } from "../shared/live-provider";
import { WorkspaceSearch } from "./workspace-search";
import { WorkspaceActivity } from "./workspace-activity";
import { WorkspaceMessages } from "./workspace-messages";
import { DoctorSidebarNav } from "./doctor-sidebar-nav";
import { SidebarAvatar, SidebarProfile, SidebarRail } from "./sidebar-rail";
import { HospitalMark } from "./hospital-mark";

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
  const { snapshot, viewer, status, toast, clearToast, switchTenant, showToast } = useLifecare();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [mobileNav, setMobileNav] = useState(false);
  const [railOnly, setRailOnly] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const sections = getSidebarSections(viewer);
  const domainGroups = getAllowedDomainGroups(viewer);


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
  const doctorDashboard = viewer.role === "DOCTOR" && pathname === "/dashboard";
  const appointmentOverview = pathname === "/modules/patient/online-registration";
  const patientRecordPage = pathname === "/modules/patient/patient-profile" || pathname === "/modules/clinical/electronic-medical-record";
  const patientOverviewPage = /^\/dashboard\/patients\/[^/]+$/.test(pathname);
  const pageTitle = pathname === "/dashboard"
    ? viewer.isSuperAdmin && !viewer.activeOrgId
      ? "Platform Overview"
      : `${ROLE_SHORT_LABELS[viewer.role]} Workspace`
    : meta?.title ?? currentModule?.name ?? "Lifecare Workspace";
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

  return (
    <div className="workspace-canvas flex min-h-screen text-theme-ink">
      {/* Sidebar */}
      {mobileNav && <button type="button" className="fixed inset-0 z-30 bg-black/25 lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close navigation overlay" />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(320px,100vw)] flex-none bg-[linear-gradient(155deg,color-mix(in_srgb,var(--theme-surface)_68%,transparent),color-mix(in_srgb,var(--theme-surface-tint)_62%,transparent)_55%,color-mix(in_srgb,var(--theme-surface)_54%,transparent))] text-theme-body shadow-[4px_0_24px_-14px_color-mix(in_srgb,var(--theme-ink)_30%,transparent)] backdrop-blur-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-theme-primary-hover [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-theme-primary-hover ${railOnly ? "lg:w-[60px]" : "lg:w-[280px]"} ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}
      >
        {railOnly && <SidebarRail
          hospitalName={viewer.isSuperAdmin && !viewer.activeOrgId ? "Platform overview" : contextName}
          compact={railOnly}
          pathname={pathname}
          onToggle={() => setRailOnly((v) => !v)}
          onModules={() => {
            setRailOnly(false);
            window.requestAnimationFrame(() => document.getElementById("sidebar-modules")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
          }}
        />}
        <div className={`flex min-w-0 flex-1 flex-col ${railOnly ? "min-[1024px]:hidden" : ""}`}>
        <div className="flex items-center justify-between gap-2 px-5 py-4">
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center gap-2.5"
            onClick={() => setMobileNav(false)}
          >
            <HospitalMark className="size-10 shrink-0" />
            <span className="min-w-0 text-base font-bold leading-tight tracking-tight text-theme-ink" title={contextName}>
              {viewer.isSuperAdmin && !viewer.activeOrgId ? "Platform overview" : contextName}
            </span>
          </Link>
          <button
            type="button"
            className="hidden rounded-lg p-1.5 text-theme-muted hover:bg-theme-surface-tint lg:inline-flex"
            onClick={() => setRailOnly(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="rounded-lg p-1 text-theme-muted hover:bg-theme-surface-tint lg:hidden"
            onClick={() => setMobileNav(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Active context card (doctor identity lives in the top navbar) */}
        {viewer.role !== "DOCTOR" && <div className="px-5 py-3">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-theme-muted">
            <span>{viewer.isSuperAdmin && !viewer.activeOrgId ? "Platform Scope" : "Hospital Tenant"}</span>
            {viewer.isSuperAdmin && (
              <Globe2 size={12} className="text-teal-700" aria-label="Platform owner" />
            )}
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-theme-ink" title={contextName}>
            {contextName}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-theme-muted">
            <span className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] text-teal-700">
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
                >
                  <ArrowLeftRight size={12} />
                  {switching ? "Switching…" : "Exit to Platform Overview"}
                </button>
              ) : (
                <p className="text-[10px] leading-snug text-theme-muted">
                  Pick a hospital below to view or operate its live workspace.
                </p>
              )}
            </div>
          )}
        </div>}

        {viewer.role === "DOCTOR" ? <DoctorSidebarNav
          modules={domainGroups.flatMap((group) => group.modules)}
          pathname={pathname}
          onNavigate={() => setMobileNav(false)}
        /> : <nav className="hide-scrollbar flex-1 overflow-y-auto px-3 py-4 font-sans">
          {sections.map((section) => (
            <div key={section.id} className="mb-4">
              <div className="px-3 py-1.5 text-[13px] font-medium text-theme-muted">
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
                      className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-normal transition ${
                        active
                          ? "bg-theme-surface-tint font-semibold text-theme-ink"
                          : "text-theme-body hover:bg-theme-surface-tint hover:text-theme-ink"
                      }`}
                    >
                      <span className={active ? "text-theme-ink" : "text-theme-muted"}>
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
            <div id="sidebar-modules" className="mb-2 pt-3">
              <div className="px-3 pb-1 text-[13px] font-medium text-theme-muted">
                Hospital Modules ({domainGroups.reduce((n, d) => n + d.modules.length, 0)})
              </div>
            </div>
          )}

          {domainGroups.map((domain) => {
            const open = openGroups[domain.id] ?? false;
            return (
              <div key={domain.id} className="mb-4">
                <button
                  type="button"
                  onClick={() =>
                    setOpenGroups((prev) => ({ ...prev, [domain.id]: !(prev[domain.id] ?? false) }))
                  }
                  aria-expanded={open}
                  className="flex min-h-10 w-full items-center justify-between rounded-xl px-3 text-[14px] font-normal text-theme-body hover:bg-theme-surface-tint hover:text-theme-ink"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-theme-muted">
                      {domain.id === "patient" ? <Users size={18} /> : domain.id === "clinical" ? <Activity size={18} /> : domain.id === "it-core" ? <ServerCog size={18} /> : <CreditCard size={18} />}
                    </span>
                    {domain.shortName}
                  </span>
                  <ChevronDown size={15} className={`text-theme-muted transition-transform ${open ? "" : "-rotate-90"}`} />
                </button>
                  <div hidden={!open} className="mt-1 space-y-0.5">
                    {domain.modules.map((module) => {
                      const href = `/modules/${module.domain}/${module.slug}`;
                      const active = pathname === href;
                      return (
                        <Link
                          key={module.slug}
                          href={href}
                          onClick={() => setMobileNav(false)}
                          className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-normal transition ${
                            active
                              ? "bg-theme-surface-tint font-semibold text-theme-ink"
                              : "text-theme-body hover:bg-theme-surface-tint hover:text-theme-ink"
                          }`}
                        >
                          <span className="text-theme-muted">
                            {ICONS[module.icon] ?? <Activity size={16} />}
                          </span>
                          <span className="truncate">{module.name}</span>
                        </Link>
                      );
                    })}
                  </div>
              </div>
            );
          })}
        </nav>}

        <SidebarProfile name={viewer.name} email={viewer.email} userId={viewer.userId} />
        </div>
      </aside>

      {/* Main area */}
      <div className="workspace-canvas flex min-w-0 flex-1 flex-col">
        <header className={doctorDashboard
          ? "workspace-canvas sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 px-4 py-[2em] lg:px-6"
          : "workspace-canvas sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 px-4 py-[2em] lg:px-6"}>
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" className="rounded-full bg-theme-surface p-2 text-theme-body lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open navigation">
              <LayoutDashboard size={18} />
            </button>
            {!doctorDashboard && <WorkspaceSearch modules={domainGroups.flatMap((group) => group.modules)} />}
          </div>
          <div className={doctorDashboard ? "flex shrink-0 items-center gap-1.5 sm:gap-2 [&>div>button]:size-8" : "flex shrink-0 items-center gap-2 sm:gap-3"}>
            {doctorDashboard && <WorkspaceSearch compact modules={domainGroups.flatMap((group) => group.modules)} />}
            <WorkspaceActivity events={snapshot.events} connection={statusLabel} />
            <WorkspaceMessages />            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className={doctorDashboard ? "grid place-items-center rounded-full bg-theme-primary text-theme-ink transition hover:bg-theme-primary-hover" : "flex items-center gap-2 rounded-full px-1.5 py-1 text-left transition hover:bg-theme-surface-tint"}
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
              >
                {doctorDashboard ? <LayoutDashboard size={16} /> : <SidebarAvatar name={viewer.name} userId={viewer.userId} />}
                {!doctorDashboard && <span className="hidden min-w-0 md:block">
                  <span className="block max-w-[180px] truncate text-xs font-semibold leading-tight text-theme-ink lg:max-w-[200px] xl:max-w-[300px]" title={viewer.name}>
                    {viewer.name}
                  </span>
                  <span className="mt-0.5 block max-w-[180px] truncate text-[10px] leading-tight text-theme-muted lg:max-w-[200px] xl:max-w-[300px]" title={contextName}>
                    {contextName}
                  </span>
                </span>}
                {!doctorDashboard && <ChevronDown size={14} className="text-slate-400" />}
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl border border-white/10 bg-[#33343b] p-3 text-white shadow-[0_16px_35px_-12px_rgba(15,23,42,0.45)]">
                  <div className="px-1 pb-3">
                    <div className="truncate text-[13px] font-semibold">{viewer.name}</div>
                    <div className="mt-1 truncate text-[11px] text-white/60">{viewer.email}</div>
                    <div className="mt-1 truncate text-[10px] font-medium text-white/50">{viewer.roleLabel}</div>
                  </div>
                  <div className="grid gap-1">
                    <Link href="/dashboard/account#profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10 focus-visible:bg-white/10">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-[#7065aa] text-white"><UserRound size={14} /></span>
                      Profile
                    </Link>
                    <Link href="/dashboard/account#settings" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10 focus-visible:bg-white/10">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-[#557f9d] text-white"><Settings2 size={14} /></span>
                      Settings
                    </Link>
                    <Link href="/contact" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10 focus-visible:bg-white/10">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-[#4d887d] text-white"><LifeBuoy size={14} /></span>
                      Help & Support
                    </Link>
                    {(viewer.permissions.includes("roles:view") || viewer.role === "HOSPITAL_ADMIN" || viewer.isSuperAdmin) && (
                      <Link href="/dashboard/roles" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-xs font-medium text-white/90 hover:bg-white/10 focus-visible:bg-white/10">
                        <span className="grid h-6 w-6 place-items-center rounded-md bg-[#a45b9b] text-white"><ShieldCheck size={14} /></span>
                        Roles & Permissions
                        {pathname === "/dashboard/roles" && <Check size={15} className="ml-auto text-white/80" />}
                      </Link>
                    )}
                  </div>
                  <div className="mt-3 border-t border-white/10 pt-2">
                    <button type="button" onClick={() => void handleLogout()} disabled={signingOut} className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-2 text-left text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white focus-visible:bg-white/10">
                      <LogOut size={16} /> {signingOut ? "Logging out…" : "Log Out"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-10 lg:px-6">
          {!doctorDashboard && pathname !== "/schedule" && !appointmentOverview && !patientRecordPage && !patientOverviewPage && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-theme-ink">{pageTitle}</h1>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${roleBadgeClass(viewer.role)}`}>{ROLE_SHORT_LABELS[viewer.role]}</span>
              </div>
              <p className="mt-1 text-xs text-theme-muted">{pageSubtitle}</p>
            </div>
            {viewer.isSuperAdmin && <label className="flex items-center gap-2 rounded-full border border-theme-border-strong bg-theme-surface px-3 py-2 text-xs">
              <Building2 size={14} className="text-theme-body" />
              <select
                aria-label="Switch hospital tenant context"
                value={viewer.activeOrgId ?? ""}
                disabled={switching}
                onChange={(e) => void handleTenantSwitch(e.target.value || null)}
                className="max-w-[230px] cursor-pointer bg-transparent font-semibold text-theme-ink outline-none"
              >
                <option value="">All Hospitals (Platform Overview)</option>
                {tenants.map((t) => <option key={t.organization.id} value={t.organization.id}>{t.organization.name} ({t.organization.code})</option>)}
              </select>
            </label>}
          </div>}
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
          <button type="button" onClick={clearToast} className="ml-2 opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
