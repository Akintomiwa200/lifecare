"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowRight, CalendarDays, ClipboardList, FileText, HeartPulse, Search, Users } from "lucide-react";
import { accessibleModules } from "@/lib/auth/permissions";
import { ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import { useLifecare } from "../shared/live-provider";
import { WORKSPACE_PROFILES } from "./workspace-profile";
import styles from "./role-workspace.module.css";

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
  return <div className={styles.empty}><ClipboardList size={22} /><p>{children}</p></div>;
}

export function RoleWorkspace() {
  const { snapshot, viewer, status } = useLifecare();
  const profile = WORKSPACE_PROFILES[viewer.role];
  const today = snapshot.generatedAt.slice(0, 10);
  const [day, setDay] = useState(today);
  const [tab, setTab] = useState<"overview" | "schedule" | "worklist" | "patients">("overview");
  const [query, setQuery] = useState("");
  const isCare = viewer.role === "DOCTOR" || viewer.role === "RECEPTIONIST";
  const modules = accessibleModules(viewer.role);
  const relevant = modules.filter((m) => m.tables.some((t) => profile.tables.some((table) => table === t)));
  const moduleFor = (table: string) => modules.find((m) => m.tables.includes(table));
  const moduleHref = (table: string) => {
    const destination = moduleFor(table);
    return destination ? `/modules/${destination.domain}/${destination.slug}` : null;
  };
  const metrics = profile.metrics(snapshot, today);
  const work = profile.items(snapshot);
  const filteredWork = work.filter((r) => `${r.title} ${r.detail} ${r.status}`.toLowerCase().includes(query.toLowerCase()));
  const patients = snapshot.state.Patient.filter((p) => `${p.firstName} ${p.lastName} ${p.mrn}`.toLowerCase().includes(query.toLowerCase()));
  const schedule = snapshot.state.Appointment.filter((a) => a.scheduledAt.slice(0, 10) === day).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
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
  function selectTab(next: typeof tab) { setTab(next); setQuery(""); }

  const renderWork = (limit?: number) => {
    const rows = limit ? work.slice(0, limit) : filteredWork;
    return rows.length ? <div className={styles.workRows}>{rows.map((row) => {
      const href = moduleHref(row.table);
      const content = <><span className={styles.rowIcon}><FileText size={17} /></span><span className={styles.rowText}><strong>{row.title}</strong><small>{row.detail}</small></span><span className={styles.status}>{row.status.replaceAll("_", " ")}</span>{href && <ArrowRight size={15} />}</>;
      return href ? <Link key={row.id} href={href} className={styles.workRow}>{content}</Link> : <div key={row.id} className={styles.workRow}>{content}</div>;
    })}</div> : <Empty>No matching records to show.</Empty>;
  };
  const renderSchedule = (rows: typeof schedule) => rows.length ? (
    <div className={styles.scheduleRows}>{rows.map((a) => (
      <div className={styles.scheduleRow} key={a.id}>
        <span className={styles.time}>{displayTime(a.scheduledAt)}</span>
        <span className={styles.timelineDot} />
        <div className={styles.appointment}><span className={styles.avatar}><Users size={17} /></span><span className={styles.rowText}><strong>{a.patientName}</strong><small>{a.department} · {a.channel}</small></span><span className={styles.status}>{a.status.replaceAll("_", " ")}</span></div>
      </div>
    ))}</div>
  ) : <Empty>No appointments scheduled for this date.</Empty>;

  return (
    <div className={styles.workspace}>
      <div className={styles.tabs} role="tablist" aria-label="Workspace views">
        {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? styles.activeTab : ""} onClick={() => selectTab(t.id)}>{t.label}</button>)}
      </div>
      {tab === "overview" && <>
        <div className={styles.topGrid}>
          <section className={styles.welcome}>
            <div className={styles.welcomePattern} aria-hidden="true"><Activity size={100} strokeWidth={1.5} /></div>
            <span className={styles.roleLabel}>{ROLE_SHORT_LABELS[viewer.role]} workspace</span>
            <h2>Hello, {viewer.name.split(" ")[0]} <span aria-hidden="true">✦</span></h2>
            <p>{profile.description}</p>
            <div className={styles.welcomeLine}><i /></div>
          </section>
          {metrics.map((m, i) => {
            const Icon = icons[i % icons.length];
            return <div key={m.label} className={styles.metric}><span className={`${styles.metricIcon} ${styles[m.tone]}`}><Icon size={20} /></span><span className={styles.metricLabel}>{m.label}</span><strong>{m.value.toLocaleString("en")}</strong></div>;
          })}
        </div>
        <div className={styles.overviewGrid}>
          {isCare ? <section className={styles.panel}>
            <div className={styles.panelHead}><div><h3>Appointment schedule</h3><p>{displayDay(today)} · UTC</p></div><button type="button" className={styles.roundButton} onClick={() => { setDay(today); selectTab("schedule"); }} aria-label="Open schedule"><ArrowRight size={17} /></button></div>
            {renderSchedule(todaySchedule.slice(0, 4))}
          </section> : <section className={styles.panel}>
            <div className={styles.panelHead}><div><h3>{profile.queueTitle}</h3><p>Latest workspace records</p></div><button type="button" className={styles.roundButton} onClick={() => selectTab("worklist")} aria-label="Open worklist"><ArrowRight size={17} /></button></div>
            {renderWork(5)}
          </section>}
          <section className={styles.panel}>
            <div className={styles.panelHead}><div><h3>{isCare ? "Visit activity" : "Workspace tools"}</h3><p>{isCare ? "Recorded visits over the last 7 days" : "Open a relevant module"}</p></div></div>
            {isCare ? <div className={styles.activityChart} aria-label="Daily visit counts">
              {visitDays.map((d) => <div key={d.date} className={styles.chartColumn}><span>{d.count}</span><div className={styles.barTrack}><i style={{ height: `${d.count / maxVisits * 100}%` }} /></div><small>{d.date.slice(5)}</small></div>)}
            </div> : <div className={styles.toolLinks}>{relevant.map((m) => <Link key={m.slug} href={`/modules/${m.domain}/${m.slug}`}>{m.name}<ArrowDownRight size={15} /></Link>)}</div>}
          </section>
        </div>
        {isCare && <section className={styles.panel}>
          <div className={styles.panelHead}><div><h3>Recent visits</h3><p>Patient visits in this workspace</p></div><button type="button" className={styles.roundButton} onClick={() => selectTab("worklist")} aria-label="Open visit worklist"><ArrowRight size={17} /></button></div>
          {renderWork(5)}
        </section>}
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><h3>Quick access</h3><p>Tools for your workspace</p></div><span className={styles.live}><i />{status === "live" ? "Live updates" : "Updating"}</span></div>
          <div className={styles.quickLinks}>{relevant.map((m) => <Link key={m.slug} href={`/modules/${m.domain}/${m.slug}`}>{m.name}<ArrowRight size={15} /></Link>)}</div>
        </section>
      </>}
      {tab === "schedule" && <section className={styles.panel}>
        <div className={styles.panelHead}><div><h3>Appointment schedule</h3><p>{displayDay(day)} · UTC</p></div>
          <div className={styles.dateControls}><button type="button" onClick={() => setDay(shiftDay(day, -1))} aria-label="Previous day">‹</button><button type="button" onClick={() => setDay(today)}>Today</button><button type="button" onClick={() => setDay(shiftDay(day, 1))} aria-label="Next day">›</button></div>
        </div>
        {renderSchedule(schedule)}
      </section>}
      {(tab === "worklist" || tab === "patients") && <section className={styles.panel}>
        <div className={styles.panelHead}><div><h3>{tab === "patients" ? "Patient directory" : profile.queueTitle}</h3><p>Search available workspace records</p></div></div>
        <label className={styles.search}><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tab === "patients" ? "Search name or MRN" : "Search worklist"} /></label>
        {tab === "worklist" ? renderWork() : patients.length ? <div className={styles.workRows}>{patients.map((p) => <div className={styles.workRow} key={p.id}><span className={styles.rowIcon}><Users size={17} /></span><span className={styles.rowText}><strong>{p.firstName} {p.lastName}</strong><small>{p.mrn}</small></span><span className={styles.status}>{p.status}</span></div>)}</div> : <Empty>No matching patients to show.</Empty>}
      </section>}
    </div>
  );
}
