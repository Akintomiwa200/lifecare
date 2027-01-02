"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Stethoscope } from "lucide-react";
import type { Snapshot } from "@/lib/domain/types";
import styles from "./doctor-overview.module.css";

const palette = [
  "var(--deep)", "var(--theme-primary)", "var(--mid)",
  "color-mix(in srgb, var(--theme-primary) 35%, var(--theme-surface))",
];
function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function month(day: string, n = 0) {
  const d = new Date(day.slice(0, 7) + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
function format(value: string, options: Intl.DateTimeFormatOptions) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(d);
}
function group(values: string[]) {
  const counts = new Map<string, number>();
  values.forEach(v => counts.set(v || "Other", (counts.get(v || "Other") ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}
function Spark({ values, index }: { values: number[]; index: number }) {
  const max = Math.max(1, ...values);
  const points = values.map((v, i) => [4 + i * 112 / Math.max(1, values.length - 1), 39 - v / max * 30]);
  const path = points.map(([x, y], i) => i === 0 ? "M" + x + " " + y : "L" + x + " " + y).join(" ");
  return <svg viewBox="0 0 120 46" preserveAspectRatio="none" className="h-12 w-full" aria-hidden="true">
    <path d={path} fill="none" stroke={palette[index]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
  </svg>;
}
function Ribbon() {
  return <svg className={styles.ribbon} viewBox="0 0 800 200" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="doctor-ribbon" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="var(--theme-accent-soft)" /><stop offset=".4" stopColor="var(--theme-primary)" /><stop offset="1" stopColor="var(--deep)" />
      </linearGradient>
    </defs>
    <path d="M0 200 C55 90 105 8 225 64 S525 211 800 36 L800 171 Q800 200 760 200Z" fill="url(#doctor-ribbon)" />
    <path d="M18 200 C87 58 146 33 257 91 S558 225 800 68" fill="none" stroke="var(--theme-accent-soft)" strokeWidth="5" />
    <path d="M40 200 C109 70 156 50 267 106 S568 226 800 91" fill="none" stroke="var(--theme-surface)" strokeOpacity=".6" strokeWidth="2" />
    <path d="M63 200 C126 84 175 72 282 123 S580 230 800 114" fill="none" stroke="var(--theme-primary-hover)" strokeWidth="5" />
  </svg>;
}
function Ring({ rows }: { rows: [string, number][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  let offset = 0;
  const segments = rows.map(([, n], i) => {
    const start = offset;
    offset += n / Math.max(1, total) * 100;
    return palette[i % palette.length] + " " + start + "% " + offset + "%";
  });
  return <div className="mx-auto my-4 grid size-28 place-items-center rounded-full" style={{ background: total ? "conic-gradient(" + segments.join(",") + ")" : "var(--theme-surface-tint)" }}>
    <div className="grid size-[82px] place-items-center rounded-full bg-theme-surface"><div className="grid text-center"><strong className="text-xl">{total}</strong><small className={styles.muted}>Total</small></div></div>
  </div>;
}

export function DoctorOverview({ snapshot, name }: { snapshot: Snapshot; name: string }) {
  const today = snapshot.generatedAt.slice(0, 10);
  const hour = new Date(snapshot.generatedAt).getUTCHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  const displayName = /^(Dr\.?|Prof\.?)\s/i.test(name) ? name.split(" ").slice(0, 2).join(" ") : name.split(" ")[0];
  const appointments = snapshot.state.Appointment;
  const visits = snapshot.state.Visit;
  const latest = [...appointments.map(a => a.scheduledAt.slice(0, 10)), ...visits.map(v => v.arrivedAt.slice(0, 10))].sort().at(-1) ?? today;
  const initialAnchor = latest.slice(0, 7) < today.slice(0, 7) ? latest : today;
  const [anchor, setAnchor] = useState(initialAnchor);
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  const [day, setDay] = useState(appointments.some(a => a.scheduledAt.slice(0, 10) === today) ? today : [...appointments.map(a => a.scheduledAt.slice(0, 10))].sort().at(-1) ?? today);
  const [page, setPage] = useState(0);
  const year = today.slice(0, 4) + "-01-01";
  const week = shift(today, -((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7));
  const inRange = (date: string, start: string, end: string) => date.slice(0, 10) >= start && date.slice(0, 10) < end;
  const count = (start: string, end: string) => appointments.filter(a => inRange(a.scheduledAt, start, end)).length;
  const summaries = [
    { label: "This year", start: year, end: month(year, 12), points: Array.from({ length: 12 }, (_, i) => count(month(year, i), month(year, i + 1))) },
    { label: "This month", start: month(today), end: month(today, 1), points: Array.from({ length: 7 }, (_, i) => count(shift(today, i - 6), shift(today, i - 5))) },
    { label: "This week", start: week, end: shift(week, 7), points: Array.from({ length: 7 }, (_, i) => count(shift(week, i), shift(week, i + 1))) },
  ];
  const anchorWeek = shift(anchor, -((new Date(anchor + "T12:00:00Z").getUTCDay() + 6) % 7));
  const start = period === "year" ? month(anchor, -Number(anchor.slice(5, 7)) + 1) : period === "month" ? month(anchor) : anchorWeek;
  const end = period === "year" ? month(start, 12) : period === "month" ? month(anchor, 1) : shift(anchorWeek, 7);
  const bookingsInPeriod = appointments.filter(a => inRange(a.scheduledAt, start, end));
  const visitsInPeriod = visits.filter(v => inRange(v.arrivedAt, start, end));
  const channels = group(bookingsInPeriod.map(a => a.channel));
  const departments = group(bookingsInPeriod.map(a => a.department));
  const practitioners = group(visitsInPeriod.map(v => v.assignedTo || "Unassigned"));
  const patientIds = new Set(visitsInPeriod.map(v => v.patientId));
  const genders = group(snapshot.state.Patient.filter(p => patientIds.has(p.id)).map(p => p.gender));
  const completed = visitsInPeriod.filter(v => v.dischargedAt && v.status === "DISCHARGED");
  const durations = completed.map(v => (new Date(v.dischargedAt!).getTime() - new Date(v.arrivedAt).getTime()) / 3600000).filter(n => Number.isFinite(n) && n >= 0);
  const avg = durations.length ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1) : "—";
  const rate = visitsInPeriod.length ? Math.round(completed.length / visitsInPeriod.length * 100) : 0;
  const durationProgress = durations.length ? Math.min(100, Number(avg) / 24 * 100) : 0;
  const activityMonths = new Set([...appointments.map(a => a.scheduledAt.slice(0, 7)), ...visits.map(v => v.arrivedAt.slice(0, 7))]).size;
  const dailyChart = activityMonths < 4;
  const chart = Array.from({ length: 12 }, (_, i) => {
    const m = dailyChart ? shift(latest, i - 11) : month(today, i - 11);
    const next = dailyChart ? shift(m, 1) : month(m, 1);
    return { label: dailyChart ? format(m + "T12:00:00Z", { day: "numeric" }) : format(m, { month: "short" }), bookings: count(m, next), visits: visits.filter(v => inRange(v.arrivedAt, m, next)).length };
  });
  const peak = Math.max(1, ...chart.map(b => b.bookings + b.visits));
  const daily = appointments.filter(a => a.scheduledAt.slice(0, 10) === day).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const pages = Math.max(1, Math.ceil(daily.length / 6));
  const current = Math.min(page, pages - 1);
  return <div className={styles.dashboard}>
    <section className={styles.hero} aria-label="Appointment overview">
      <Ribbon />
      <div className={styles.heroGrid}>
        <div className={styles.total}>
          <div>
            <h2 className="text-[30px] font-medium leading-tight tracking-tight text-theme-ink">{greeting} <span className="font-bold text-[color:color-mix(in_srgb,var(--theme-primary)_55%,var(--theme-ink))]">{displayName}!</span></h2>
            <p className="mt-1 text-[19.5px] leading-snug text-theme-muted">{format(snapshot.generatedAt, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
          </div>
          <div className="grid">
            <span className={styles.eyebrow}>Total appointments</span>
            <strong className={styles.totalValue}>{appointments.length.toLocaleString("en")}</strong>
            <span className={styles.muted}>All recorded bookings</span>
          </div>
        </div>
        {summaries.map((s, i) => <div className={styles.heroCard} key={s.label}>
          <h3 className={styles.eyebrow}>{s.label} appointments</h3>
          <Spark values={s.points} index={i} />
          <strong className="text-[clamp(20px,2.3vw,32px)] font-bold tracking-tight">{count(s.start, s.end).toLocaleString("en")}</strong>
          <span className={styles.muted}>Scheduled {s.label.toLowerCase()}</span>
        </div>)}
      </div>
    </section>
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={styles.heading}>Periodic summary</h2>
        <div className="flex flex-wrap items-center gap-2">
        <span className={styles.muted}>{format(anchor + "T12:00:00Z", { month: "long", year: "numeric" })}</span>
        <select aria-label="Summary period" value={period} onChange={e => setPeriod(e.target.value as typeof period)} className="rounded-full border border-theme-border-strong bg-theme-surface px-4 py-2 text-xs font-semibold">
          <option value="week">Weekly</option><option value="month">Monthly</option><option value="year">Yearly</option>
        </select>
        <input aria-label="Summary date" type="date" value={anchor} onChange={e => { if (e.target.value) setAnchor(e.target.value); }} className="rounded-full border border-theme-border-strong bg-theme-surface px-3 py-2 text-xs" />
        </div>
      </div>
      <div className={styles.statsGrid}>
        <div className={styles.card + " " + styles.stat}>
          <p className={styles.eyebrow}>Appointments</p><div className="mt-5 flex items-baseline gap-1"><strong className={styles.value}>{bookingsInPeriod.length}</strong><span className={styles.muted}>Total</span></div>
        </div>
        <div className={styles.card + " " + styles.stat}>
          <p className={styles.eyebrow}>Visit completion</p><div className="mt-3 flex items-center justify-between gap-1"><strong className={styles.value}>{rate}%</strong>
            <span className="grid size-10 place-items-center rounded-full bg-theme-accent-soft text-theme-ink"><Stethoscope size={21} /></span></div>
        </div>
        <div className={styles.card + " " + styles.stat}>
          <p className={styles.eyebrow}>Appointment channels</p>
          <div className="mt-3 flex items-end gap-2">{channels.slice(0, 4).map(([label, n], i) => <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-10 w-full items-end"><i className="w-full rounded-t-md" style={{ height: Math.max(12, n / channels[0][1] * 100) + "%", background: palette[i] }} /></div>
            <span className="max-w-full truncate text-[10px] text-theme-muted" title={label}>{label}</span><strong className="text-xs">{n}</strong>
          </div>)}</div>
          {!channels.length && <p className="mt-4 text-xs text-theme-muted">No bookings</p>}
        </div>
        <div className={styles.card + " " + styles.stat}>
          <p className={styles.eyebrow}>Average visit hours</p><div className="mt-3 flex items-center justify-between gap-1">
            <div><strong className={styles.value}>{avg}</strong> <span className={styles.muted}>hrs</span></div>
            <div aria-label="Average visit duration on a 24-hour scale" className={styles.ring + " size-11"} style={{ background: "conic-gradient(var(--deep) " + durationProgress + "%, var(--theme-surface-tint) 0)" }}><i className="size-9 rounded-full bg-theme-surface" /></div>
          </div>
        </div>
      </div>
    </section>
    <div className={styles.chartGrid}>
      <section className={styles.card}>
        <h2 className={styles.heading}>Top practitioners</h2><p className={styles.muted}>Visits in selected period</p>
        <div className="mt-4 grid gap-3">{practitioners.slice(0, 4).map(([person, n], i) => <div key={person} className="flex min-w-0 items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-theme-surface-tint text-xs font-bold" style={{ color: palette[i] }}>{person.slice(0, 1).toUpperCase()}</span>
          <span className="min-w-0 flex-1 truncate text-xs font-semibold">{person}</span><span className={styles.muted}>{n} visits</span>
        </div>)}
          {!practitioners.length && <p className={styles.muted}>No visits in this period.</p>}
        </div>
      </section>
      <section className={styles.card}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className={styles.heading}>Clinical activity</h2><p className={styles.muted}>{dailyChart ? "12 days ending " + format(latest + "T12:00:00Z", { month: "short", day: "numeric" }) : "Last 12 months"}</p></div>
          <div className="flex gap-3 text-[11px] text-theme-body"><span>● Visits</span><span className="text-theme-primary-hover">● Appointments</span></div>
        </div>
        <div className={styles.chartArea + " mt-4"}>
          {chart.map((b, i) => <div className={styles.barColumn} key={i}>
            <div className={styles.barSpace}><div className={styles.bar} style={{ height: (b.bookings + b.visits) / peak * 100 + "%" }} title={b.label + ": " + b.visits + " visits, " + b.bookings + " appointments"}>
              <i style={{ flex: b.bookings, background: "var(--theme-primary)" }} /><i style={{ flex: b.visits, background: "var(--deep)" }} />
            </div></div><span className="text-[10px] text-theme-muted">{b.label}</span>
          </div>)}
        </div>
      </section>
    </div>
    <div className={styles.lowerGrid}>
      <section className={styles.card}>
        <h2 className={styles.heading}>Booking sources</h2><Ring rows={channels} />
        <div className="grid gap-2">{channels.map(([label, n], i) => <div key={label} className="flex items-center gap-2 text-xs">
          <i className="size-2 rounded-full" style={{ background: palette[i % palette.length] }} /><span className="flex-1">{label}</span><strong>{n}</strong>
        </div>)}</div>
      </section>
      <section className={styles.card}>
        <h2 className={styles.heading}>Gender</h2><p className={styles.muted}>Patients with visits</p>
        <div className="mt-4 flex justify-center gap-3">{genders.map(([label, n], i) => <div key={label} className={styles.pillTrack}>
          <div className="grid w-full justify-items-center gap-1 rounded-full py-2 text-xs font-bold" style={{ height: Math.max(35, n / genders[0][1] * 100) + "%", background: palette[i % palette.length], color: "var(--theme-ink)" }}>
            <span>{label}</span><span>{n}</span>
          </div>
        </div>)}</div>
        {!genders.length && <p className="mt-4 text-xs text-theme-muted">No patient visits.</p>}
      </section>
      <section className={styles.card}>
        <h2 className={styles.heading}>Department activity</h2><p className={styles.muted}>Appointments by department</p>
        <div className={styles.map + " mt-3 grid grid-cols-2 items-center gap-2 p-3"}>
          {departments.slice(0, 6).map(([label, n], i) => <div key={label} className="flex items-center gap-2 rounded-full bg-theme-surface/85 px-2 py-1.5 text-xs">
            <i className="size-3 shrink-0 rounded-full" style={{ background: palette[i % palette.length] }} /><span className="min-w-0 flex-1 truncate">{label}</span><strong>{n}</strong>
          </div>)}
          {!departments.length && <p className="text-xs text-theme-muted">No appointments in this period.</p>}
        </div>
      </section>
    </div>
    <section className={styles.card}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className={styles.heading}>{day === today ? "Today's booking" : "Daily bookings"}</h2>
        <input type="date" aria-label="Booking date" value={day} onChange={e => { if (e.target.value) { setDay(e.target.value); setPage(0); } }} className="rounded-full border border-theme-border-strong bg-theme-surface px-3 py-1.5 text-xs" />
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[490px] text-left text-xs">
        <thead className="border-b border-theme-border-strong text-theme-muted"><tr>{["Patient", "Department", "Time (UTC)", "Booking place", "Status"].map(h => <th className="px-2 py-3 font-semibold" key={h}>{h}</th>)}</tr></thead>
        <tbody>{daily.slice(current * 6, current * 6 + 6).map(a => {
          const linked = (a.patientId ? snapshot.state.Patient.find(p => p.id === a.patientId) : undefined)
            ?? snapshot.state.Patient.find(p => p.phone === a.phone);
          return <tr key={a.id} className="border-b border-theme-border">
          <td className="px-2 py-3 font-semibold">{linked ? <Link href={`/dashboard/patients/${encodeURIComponent(linked.id)}`} className="hover:underline">{a.patientName}</Link> : a.patientName}</td><td className="px-2 py-3">{a.department}</td>
          <td className="px-2 py-3">{format(a.scheduledAt, { hour: "numeric", minute: "2-digit" })}</td><td className="px-2 py-3">{a.channel}</td>
          <td className="px-2 py-3"><span className="rounded-full bg-theme-surface-tint px-2 py-1 font-semibold text-theme-body">{a.status.replaceAll("_", " ")}</span></td>
        </tr>;
        })}</tbody>
      </table></div>
      {!daily.length && <p className="py-6 text-center text-xs text-theme-muted">No bookings for this date.</p>}
      <div className="mt-4 flex items-center justify-between text-xs text-theme-muted"><span>{daily.length} bookings</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)} className="rounded-full bg-theme-surface-tint p-2 disabled:opacity-40"><ChevronLeft size={15} /></button>
          <span>{current + 1} / {pages}</span>
          <button type="button" aria-label="Next page" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)} className="rounded-full bg-theme-surface-tint p-2 disabled:opacity-40"><ChevronRight size={15} /></button>
        </div>
      </div>
    </section>
  </div>;
}
