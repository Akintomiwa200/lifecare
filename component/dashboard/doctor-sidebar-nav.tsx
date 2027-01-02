"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Baby,
  BedDouble,
  Building2,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  ClipboardPlus,
  FileHeart,
  FlaskConical,
  House,
  LayoutDashboard,
  ListChecks,
  Microscope,
  Pill,
  Scissors,
  Settings2,
  Siren,
  Stethoscope,
  Users,
} from "lucide-react";
import type { ModuleDefinition } from "@/lib/domain/domains";
import { navigateWorkspaceView, useWorkspaceView, type WorkspaceView } from "./workspace-view";

const MODULE_ICONS: Record<string, typeof Activity> = {
  Activity,
  BarChart3,
  Baby,
  BedDouble,
  Building2,
  CalendarCheck,
  ClipboardPlus,
  FileHeart,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  Microscope,
  Pill,
  Scissors,
  Siren,
  Stethoscope,
  Users,
};

const ITEM_BASE = "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-normal transition [&_svg]:size-[18px]";
const ITEM_ACTIVE = "bg-theme-surface-tint font-semibold text-theme-ink";
const ITEM_IDLE = "text-theme-body hover:bg-theme-surface-tint hover:text-theme-ink";
const GROUP_HEADER =
  "flex min-h-10 w-full items-center justify-between rounded-xl px-3 text-[14px] font-normal text-theme-body hover:bg-theme-surface-tint hover:text-theme-ink";

const GROUP_ICONS = {
  patients: Users,
  clinical: Stethoscope,
  diagnostics: FlaskConical,
  more: LayoutDashboard,
};

const CLINICAL_ORDER = [
  "outpatient",
  "inpatient",
  "emergency",
  "critical-care",
  "operating-theatre",
  "delivery-room",
  "bed-management",
] as const;

const DIAGNOSTICS_ORDER = ["diagnostic-support", "pharmacy", "catalogue"] as const;

const present = (items: (ReactNode | null)[]): ReactNode[] => items.filter((item): item is ReactNode => item !== null);

export function DoctorSidebarNav({ modules, pathname, onNavigate }: {
  modules: readonly ModuleDefinition[]; pathname: string; onNavigate: () => void;
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const view = useWorkspaceView();
  const bySlug = (slug: string) => modules.find((m) => m.slug === slug);
  const hrefFor = (m: ModuleDefinition) => `/modules/${m.domain}/${m.slug}`;
  const isOpen = (id: string) => openGroups[id] ?? false;
  const toggleGroup = (id: string) => setOpenGroups((prev) => ({ ...prev, [id]: !(prev[id] ?? false) }));
  const dashboard = pathname === "/dashboard";
  const used = new Set<string>();

  const handleNavigate = (href: string) => {
    onNavigate();
    if (href.startsWith("/dashboard#") && window.location.pathname === "/dashboard") {
      const nextView = href.slice("/dashboard#".length);
      if (nextView === "overview" || nextView === "patients" || nextView === "worklist") {
        navigateWorkspaceView(nextView as WorkspaceView);
      }
    }
  };

  const viewItem = (key: string, label: string, href: string, icon: ReactNode, selected: boolean) => (
    <Link
      key={key}
      href={href}
      onClick={() => handleNavigate(href)}
      aria-current={selected ? "page" : undefined}
      className={`${ITEM_BASE} ${selected ? ITEM_ACTIVE : ITEM_IDLE}`}
    >
      <span className={selected ? "text-theme-ink" : "text-theme-muted"}>{icon}</span>
      <span className="truncate">{label}</span>
    </Link>
  );

  const moduleItem = (slug: string, labelOverride?: string) => {
    const m = bySlug(slug);
    if (!m) return null;
    used.add(m.slug);
    const href = hrefFor(m);
    const selected = pathname === href;
    const Icon = MODULE_ICONS[m.icon] ?? Stethoscope;
    return (
      <Link
        key={m.slug}
        href={href}
        onClick={() => handleNavigate(href)}
        aria-current={selected ? "page" : undefined}
        className={`${ITEM_BASE} ${selected ? ITEM_ACTIVE : ITEM_IDLE}`}
      >
        <span className={selected ? "text-theme-ink" : "text-theme-muted"}><Icon size={16} /></span>
        <span className="truncate" title={labelOverride ?? m.name}>{labelOverride ?? m.name}</span>
      </Link>
    );
  };

  const renderGroup = (id: keyof typeof GROUP_ICONS, title: string, items: ReactNode[]) => {
    if (items.length === 0) return null;
    const open = isOpen(id);
    const Icon = GROUP_ICONS[id];
    return (
      <div key={id} className="mb-3">
        <button type="button" onClick={() => toggleGroup(id)} aria-expanded={open} className={GROUP_HEADER}>
          <span className="flex items-center gap-3"><Icon size={18} className="text-theme-muted" />{title}</span>
          <ChevronDown size={13} className={`transition-transform ${open ? "" : "-rotate-90"}`} />
        </button>
        <div hidden={!open} className="mt-1 space-y-0.5 pl-4">{items}</div>
      </div>
    );
  };

  const mainItems = present([
    viewItem("overview", "Home", "/dashboard#overview", <House size={16} />, dashboard && view === "overview"),
    moduleItem("online-registration", "Appointments"),
    viewItem("new-appointment", "New appointment", "/modules/patient/online-registration/new", <CalendarCheck size={16} />, pathname === "/modules/patient/online-registration/new" || pathname === "/dashboard/appointments/new"),
    viewItem("schedule", "Schedule", "/schedule", <CalendarClock size={16} />, pathname === "/schedule"),
    viewItem("worklist", "Worklist", "/dashboard#worklist", <ListChecks size={16} />, dashboard && view === "worklist"),
  ]);

  const patientItems = present([
    viewItem("patients", "Patient directory", "/dashboard/patients", <Users size={16} />, pathname === "/dashboard/patients" || pathname.startsWith("/dashboard/patients/")),
    moduleItem("patient-profile"),
    moduleItem("electronic-medical-record"),
    moduleItem("registration"),
  ]);

  const clinicalItems = CLINICAL_ORDER.map((slug) => moduleItem(slug));
  const diagnosticsItems = DIAGNOSTICS_ORDER.map((slug) => moduleItem(slug));

  // Guarantee every module granted to the doctor appears somewhere in the sidebar.
  const remainingItems = modules
    .filter((m) => !used.has(m.slug))
    .map((m) => moduleItem(m.slug))
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <nav className="hide-scrollbar flex-1 overflow-y-auto px-3 py-4 font-sans" aria-label="Clinical navigation">
      <div className="mb-3">
        <div className="space-y-0.5">{mainItems}</div>
      </div>
      {renderGroup("patients", "Patients", patientItems)}
      {renderGroup("clinical", "Clinical care", present(clinicalItems))}
      {renderGroup("diagnostics", "Diagnostics & pharmacy", present(diagnosticsItems))}
      {renderGroup("more", "Insights & tools", remainingItems)}
      <div className="mt-4">
        {viewItem("settings", "Settings", "/dashboard/account#settings", <Settings2 size={16} />, pathname === "/dashboard/account")}
      </div>
    </nav>
  );
}
