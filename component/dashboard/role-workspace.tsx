"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ArrowDownRight, ArrowRight, CalendarDays, ClipboardList, FileText, HeartPulse, Search, Users } from "lucide-react";
import { accessibleModules } from "@/lib/auth/permissions";
import { ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import { useLifecare } from "../shared/live-provider";
import { WORKSPACE_PROFILES } from "./workspace-profile";
import { navigateWorkspaceView, useWorkspaceView, type WorkspaceView } from "./workspace-view";
import { DoctorOverview } from "./doctor-overview";

const BOX =
  "rounded-[20px] border border-theme-border-strong shadow-[0_8px_22px_-18px_color-mix(in_srgb,var(--theme-ink)_35%,transparent)]";

const TONE_CLASSES: Record<"blue" | "violet" | "green" | "orange", string> = {
  blue: "bg-[#e0f1fb] text-[#3489bd]",
  violet: "bg-[#eee8fc] text-[#7454c5]",
  green: "bg-[#dcf5e8] text-[#268457]",
  orange: "bg-[#fff0d9] text-[#ac6d21]",
};

const ROW_ICON =
  "grid size-[35px] flex-none place-items-center rounded-[11px] bg-theme-surface-tint text-theme-body";

const ROW_TEXT = "min-w-0 flex-1";
const ROW_STRONG = "block overflow-hidden text-ellipsis whitespace-nowrap text-[0.8rem] font-[650]";
const ROW_SMALL = "mt-[3px] block overflow-hidden text-ellipsis whitespace-nowrap text-[0.7rem] text-theme-muted";
const STATUS_BADGE =
  "max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap rounded-full bg-theme-surface-tint px-2 py-1 text-[0.65rem] font-semibold text-theme-body";

const WORK_ROW_BASE =
  "flex min-w-0 items-center gap-2.5 rounded-xl border border-theme-border bg-theme-surface-muted p-2.5";

const LINK_TILE =
  "flex items-center justify-between gap-2 rounded-xl border border-theme-border p-3 text-[0.78rem] font-semibold hover:border-theme-primary hover:bg-theme-surface-tint";

const PANEL_HEAD = "mb-[17px] flex items-center justify-between gap-3";
const PANEL_H3 = "text-[1.1rem] font-bold tracking-[-0.035em]";
const PANEL_P = "mt-[3px] text-xs text-theme-muted";

function displayTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(date);
}
function displayDay(value: string) {
  return new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}
function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
function Empty({ children }: { children: string }) {
  return <div className="grid justify-items-center gap-2 rounded-[14px] border border-dashed border-theme-border-strong bg-theme-surface-muted px-3 py-[30px] text-center text-[0.8rem] text-theme-muted"><ClipboardList size={22} /><p>{children}</p></div>;
}

export function RoleWorkspace() {
  const { snapshot, viewer, status } = useLifecare();
  const router = useRouter();
  const profile = WORKSPACE_PROFILES[viewer.role];
  const today = snapshot.generatedAt.slice(0, 10);
  const requestedTab = useWorkspaceView();
  const [query, setQuery] = useState("");
  const isCare = viewer.role === "DOCTOR" || viewer.role === "RECEPTIONIST";
  const tab = !isCare && requestedTab === "patients" ? "overview" : requestedTab;
  const modules = accessibleModules(viewer.role);
  const relevant = modules.filter((m) => m.tables.some((t) => profile.tables.some((table) => table === t)));
  const moduleFor = (table: string) => {
    const preferredSlug = table === "Appointment"
      ? "online-registration"
      : viewer.role === "DOCTOR" && table === "Visit"
        ? "electronic-medical-record"
        : null;
    return (preferredSlug ? modules.find((m) => m.slug === preferredSlug) : undefined) ?? modules.find((m) => m.tables.includes(table));
  };
  const moduleHref = (table: string) => {
    const destination = moduleFor(table);
    return destination ? `/modules/${destination.domain}/${destination.slug}` : null;
  };
  const metrics = profile.metrics(snapshot, today);
  const work = profile.items(snapshot);
  const filteredWork = work.filter((r) => `${r.title} ${r.detail} ${r.status}`.toLowerCase().includes(query.toLowerCase()));
  const patients = snapshot.state.Patient.filter((p) => `${p.firstName} ${p.lastName} ${p.mrn}`.toLowerCase().includes(query.toLowerCase()));
  const todaySchedule = snapshot.state.Appointment.filter((a) => a.scheduledAt.slice(0, 10) === today).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const visitDays = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(today, i - 6);
    return { date, count: snapshot.state.Visit.filter((v) => v.arrivedAt.slice(0, 10) === date).length };
  });
  const maxVisits = Math.max(1, ...visitDays.map((d) => d.count));
  const icons = [CalendarDays, HeartPulse, Activity];
  const tabs = [
    { id: "overview" as const, label: "Overview" },
    ...(isCare ? [{ id: "schedule" as const, label: "Schedule" }, { id: "patients" as const, label: "Patients" }] : []),
    { id: "worklist" as const, label: "Worklist" },
  ];
  function selectTab(next: WorkspaceView | "schedule") {
    if (next === "schedule") { router.push("/schedule"); return; }
    navigateWorkspaceView(next); setQuery("");
  }

  const patientIdForRow = (row: { id: string; table: string }): string | null => {
    if (row.table === "Patient") return row.id;
    if (row.table === "Visit") return snapshot.state.Visit.find((v) => v.id === row.id)?.patientId ?? null;
    return null;
  };
  const patientForAppointment = (a: { patientId: string | null; phone: string }) =>
    (a.patientId ? snapshot.state.Patient.find((p) => p.id === a.patientId) : undefined)
    ?? snapshot.state.Patient.find((p) => p.phone === a.phone);

  const renderWork = (limit?: number) => {
    const rows = limit ? work.slice(0, limit) : filteredWork;
    return rows.length ? <div className="grid gap-[7px]">{rows.map((row) => {
      const pid = patientIdForRow(row);
      const href = pid ? `/dashboard/patients/${encodeURIComponent(pid)}` : moduleHref(row.table);
      const content = <><span className={ROW_ICON}><FileText size={17} /></span><span className={ROW_TEXT}><strong className={ROW_STRONG}>{row.title}</strong><small className={ROW_SMALL}>{row.detail}</small></span><span className={STATUS_BADGE}>{row.status.replaceAll("_", " ")}</span>{href && <ArrowRight size={15} />}</>;
      return href ? <Link key={row.id} href={href} className={`${WORK_ROW_BASE} hover:border-theme-primary hover:bg-theme-surface-tint`}>{content}</Link> : <div key={row.id} className={WORK_ROW_BASE}>{content}</div>;
    })}</div> : <Empty>No matching records to show.</Empty>;
  };
  const renderSchedule = (rows: typeof todaySchedule) => rows.length ? (
    <div className="grid">{rows.map((a) => (
      <div className="grid min-h-[65px] grid-cols-[65px_12px_minmax(0,1fr)] items-center gap-[9px] border-t border-theme-border max-[720px]:grid-cols-[51px_8px_minmax(0,1fr)] max-[720px]:gap-1.5" key={a.id}>
        <span className="text-[0.68rem] font-semibold text-theme-muted">{displayTime(a.scheduledAt)}</span>
        <span className="size-[9px] rounded-full bg-[var(--ws-accent)] shadow-[0_0_0_3px_var(--theme-surface-tint)]" />
        <div className="flex min-w-0 items-center gap-2.5 rounded-xl bg-theme-surface-muted p-[9px] max-[720px]:flex-wrap"><span className={ROW_ICON}><Users size={17} /></span><span className={ROW_TEXT}>{(() => { const p = patientForAppointment(a); return p ? <Link href={`/dashboard/patients/${encodeURIComponent(p.id)}`} className={`${ROW_STRONG} hover:underline`}>{a.patientName}</Link> : <strong className={ROW_STRONG}>{a.patientName}</strong>; })()}<small className={ROW_SMALL}>{a.department} · {a.channel}</small></span><span className={STATUS_BADGE}>{a.status.replaceAll("_", " ")}</span></div>
      </div>
    ))}</div>
  ) : <Empty>No appointments scheduled for this date.</Empty>;

  if (viewer.role === "DOCTOR" && tab === "overview") {
    return <DoctorOverview snapshot={snapshot} name={viewer.name} />;
  }

  return (
    <div className="grid gap-5 text-theme-ink [--ws-accent:color-mix(in_srgb,var(--theme-primary)_48%,#7256c8)] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-theme-primary-hover [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-theme-primary-hover">
      <div className="flex w-fit flex-wrap gap-[5px] rounded-[14px] border border-theme-border-strong bg-theme-surface p-[5px]" role="tablist" aria-label="Workspace views">
        {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`cursor-pointer rounded-[10px] px-[14px] py-2 text-[0.8rem] font-semibold ${tab === t.id ? "bg-[var(--ws-accent)] text-white" : "text-theme-body hover:bg-theme-surface-tint"}`} onClick={() => selectTab(t.id)}>{t.label}</button>)}
      </div>
      {tab === "overview" && <>
        <div className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] gap-3.5 max-[1050px]:grid-cols-[repeat(3,minmax(0,1fr))]">
          <section className={`${BOX} relative isolate min-h-[166px] overflow-hidden bg-[linear-gradient(125deg,color-mix(in_srgb,var(--ws-accent)_78%,#28204b),var(--ws-accent))] p-[22px] text-white max-[1050px]:col-span-full max-[1050px]:min-h-[auto]`}>
            <div className="absolute right-[-12px] top-[-8px] z-[-1] -rotate-20 text-[#ffffff30]" aria-hidden="true"><Activity size={100} strokeWidth={1.5} /></div>
            <span className="text-[0.65rem] font-bold uppercase tracking-[0.1em] opacity-85">{ROLE_SHORT_LABELS[viewer.role]} workspace</span>
            <h2 className="mt-2 text-[clamp(1.35rem,2.2vw,2rem)] font-bold leading-[1.15] tracking-[-0.05em]">Hello, {viewer.name.split(" ")[0]} <span aria-hidden="true">✦</span></h2>
            <p className="mt-1.5 max-w-[340px] text-[0.8rem] leading-normal text-[#ffffffdf]">{profile.description}</p>
            <div className="mt-[15px] h-1 w-20 rounded-[10px] bg-[#ffffff40]"><i className="block h-full w-[40%] rounded-[inherit] bg-white" /></div>
          </section>
          {metrics.map((m, i) => {
            const Icon = icons[i % icons.length];
            return <div key={m.label} className={`${BOX} flex flex-col items-start justify-center gap-2 bg-theme-surface p-[18px] max-[720px]:p-3`}><span className={`grid size-9 flex-none place-items-center rounded-full ${TONE_CLASSES[m.tone]}`}><Icon size={20} /></span><span className="text-[0.75rem] leading-[1.3] text-theme-body">{m.label}</span><strong className="text-[clamp(1.35rem,2.2vw,2rem)] font-bold leading-none tracking-[-0.055em]">{m.value.toLocaleString("en")}</strong></div>;
          })}
        </div>
        <div className="grid grid-cols-[1.2fr_1fr] gap-4 max-[720px]:grid-cols-1">
          {isCare ? <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
            <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>Appointment schedule</h3><p className={PANEL_P}>{displayDay(today)} · UTC</p></div><button type="button" className="grid size-[34px] cursor-pointer place-items-center rounded-full bg-theme-surface-tint text-theme-body hover:bg-theme-accent-soft" onClick={() => selectTab("schedule")} aria-label="Open schedule"><ArrowRight size={17} /></button></div>
            {renderSchedule(todaySchedule.slice(0, 4))}
          </section> : <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
            <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>{profile.queueTitle}</h3><p className={PANEL_P}>Latest workspace records</p></div><button type="button" className="grid size-[34px] cursor-pointer place-items-center rounded-full bg-theme-surface-tint text-theme-body hover:bg-theme-accent-soft" onClick={() => selectTab("worklist")} aria-label="Open worklist"><ArrowRight size={17} /></button></div>
            {renderWork(5)}
          </section>}
          <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
            <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>{isCare ? "Visit activity" : "Workspace tools"}</h3><p className={PANEL_P}>{isCare ? "Recorded visits over the last 7 days" : "Open a relevant module"}</p></div></div>
            {isCare ? <div className="flex min-h-[185px] items-end gap-2.5 px-1 py-2" aria-label="Daily visit counts">
              {visitDays.map((d) => <div key={d.date} className="grid min-w-0 flex-1 justify-items-center gap-1.5 text-[0.7rem] text-theme-muted"><span>{d.count}</span><div className="flex h-[125px] w-full items-end overflow-hidden rounded-lg bg-theme-surface-muted"><i className="block w-full rounded-t-lg bg-[linear-gradient(180deg,var(--ws-accent),var(--theme-primary))]" style={{ height: `${d.count / maxVisits * 100}%` }} /></div><small>{d.date.slice(5)}</small></div>)}
            </div> : <div className="grid gap-2">{relevant.map((m) => <Link key={m.slug} href={`/modules/${m.domain}/${m.slug}`} className={LINK_TILE}>{m.name}<ArrowDownRight size={15} /></Link>)}</div>}
          </section>
        </div>
        {isCare && <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
          <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>Recent visits</h3><p className={PANEL_P}>Patient visits in this workspace</p></div><button type="button" className="grid size-[34px] cursor-pointer place-items-center rounded-full bg-theme-surface-tint text-theme-body hover:bg-theme-accent-soft" onClick={() => selectTab("worklist")} aria-label="Open visit worklist"><ArrowRight size={17} /></button></div>
          {renderWork(5)}
        </section>}
        <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
          <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>Quick access</h3><p className={PANEL_P}>Tools for your workspace</p></div><span className="inline-flex items-center gap-1.5 text-[0.7rem] text-theme-muted"><i className="size-[7px] rounded-full bg-[#39a778]" />{status === "live" ? "Live updates" : "Updating"}</span></div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">{relevant.map((m) => <Link key={m.slug} href={`/modules/${m.domain}/${m.slug}`} className={LINK_TILE}>{m.name}<ArrowRight size={15} /></Link>)}</div>
        </section>
      </>}
      {(tab === "worklist" || tab === "patients") && <section className={`${BOX} min-w-0 bg-theme-surface p-[clamp(16px,2vw,24px)]`}>
        <div className={PANEL_HEAD}><div><h3 className={PANEL_H3}>{tab === "patients" ? "Patient directory" : profile.queueTitle}</h3><p className={PANEL_P}>Search available workspace records</p></div></div>
        <label className="mb-4 flex max-w-[420px] items-center gap-[9px] rounded-xl border border-theme-border-strong px-3 py-[9px] text-theme-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-theme-primary-hover"><Search size={16} /><input className="w-full bg-transparent text-[0.85rem] text-theme-ink outline-none" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tab === "patients" ? "Search name or MRN" : "Search worklist"} /></label>
        {tab === "worklist" ? renderWork() : patients.length ? <div className="grid gap-[7px]">{patients.map((p) => {
          const href = `/dashboard/patients/${encodeURIComponent(p.id)}`;
          const content = <><span className={ROW_ICON}><Users size={17} /></span><span className={ROW_TEXT}><strong className={ROW_STRONG}>{p.firstName} {p.lastName}</strong><small className={ROW_SMALL}>{p.mrn}</small></span><span className={STATUS_BADGE}>{p.status}</span><ArrowRight size={15} /></>;
          return <Link key={p.id} href={href + "?patient=" + encodeURIComponent(p.id)} className={`${WORK_ROW_BASE} hover:border-theme-primary hover:bg-theme-surface-tint`}>{content}</Link>;
        })}</div> : <Empty>No matching patients to show.</Empty>}
      </section>}
    </div>
  );
}
