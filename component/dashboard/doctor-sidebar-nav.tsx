"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, CalendarClock, CalendarDays, ChevronDown, ClipboardList, FileText, House, Settings2, Stethoscope, Users } from "lucide-react";
import type { ModuleDefinition } from "@/lib/domain/domains";
import { useWorkspaceView } from "./workspace-view";

export function DoctorSidebarNav({ modules, pathname, onNavigate }: {
  modules: readonly ModuleDefinition[]; pathname: string; onNavigate: () => void;
}) {
  const [patientOpen, setPatientOpen] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(false);
  const view = useWorkspaceView();
  const bySlug = (slug: string) => modules.find((m) => m.slug === slug);
  const hrefFor = (m: ModuleDefinition) => `/modules/${m.domain}/${m.slug}`;
  const appointment = bySlug("online-registration");
  const chart = bySlug("electronic-medical-record");
  const profile = bySlug("patient-profile");
  const used = new Set([appointment?.slug, chart?.slug, profile?.slug]);
  const tools = modules.filter((m) => !used.has(m.slug));
  const base = "flex min-h-9 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors";
  const active = "bg-theme-surface-tint font-semibold text-theme-ink";
  const idle = "text-theme-body hover:bg-theme-surface-tint";
  const dashboard = pathname === "/dashboard";
  const link = (label: string, href: string, Icon: typeof House, selected: boolean) => (
    <a href={href} onClick={onNavigate} className={`${base} ${selected ? active : idle}`} aria-current={selected ? "page" : undefined}>
      <Icon size={17} className={selected ? "text-theme-body" : "text-theme-muted"} />{label}
    </a>
  );
  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Clinical navigation">
      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-theme-muted">Main</div>
      <div className="grid gap-1">
        {link("Home", "/dashboard#overview", House, dashboard && view === "overview")}
        {appointment && link("Appointments", hrefFor(appointment), CalendarDays, pathname === hrefFor(appointment))}
        {link("Schedule", "/dashboard#schedule", CalendarClock, dashboard && view === "schedule")}
        <button type="button" onClick={() => setPatientOpen((v) => !v)} aria-expanded={patientOpen} className={`${base} ${dashboard && view === "patients" ? active : idle} w-full text-left`}>
          <Users size={17} className="text-theme-muted" /> Patient <ChevronDown size={14} className={`ml-auto transition-transform ${patientOpen ? "" : "-rotate-90"}`} />
        </button>
        {patientOpen && <div className="ml-5 grid gap-0.5 border-l border-theme-border-strong pl-3">
          {link("Patient directory", "/dashboard#patients", Users, dashboard && view === "patients")}
          {chart && link("Medical chart", hrefFor(chart), FileText, pathname === hrefFor(chart))}
          {profile && link("Patient records", hrefFor(profile), ClipboardList, pathname === hrefFor(profile))}
        </div>}
        {tools.length > 0 && <>
          <button type="button" onClick={() => setToolsOpen((v) => !v)} aria-expanded={toolsOpen} className={`${base} ${idle} w-full text-left`}>
            <Stethoscope size={17} className="text-theme-muted" /> Clinical tools <ChevronDown size={14} className={`ml-auto transition-transform ${toolsOpen ? "" : "-rotate-90"}`} />
          </button>
          {toolsOpen && <div className="ml-5 grid gap-0.5 border-l border-theme-border-strong pl-3">
            {tools.map((m) => <Link key={m.slug} href={hrefFor(m)} onClick={onNavigate} className={`${base} ${pathname === hrefFor(m) ? active : idle}`}><Activity size={15} className="text-theme-muted" />{m.name}</Link>)}
          </div>}
        </>}
        {link("Settings", "/dashboard/account#settings", Settings2, pathname === "/dashboard/account")}
      </div>
    </nav>
  );
}
