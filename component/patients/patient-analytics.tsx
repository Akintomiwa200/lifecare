"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, HeartPulse } from "lucide-react";
import { useLifecare } from "@/component/shared/live-provider";
import { tablesForRole } from "@/lib/auth/permissions";
import { formatDate, formatDateTime, titleCase } from "@/lib/utils/format";
import { matchesPatientAppointment, patientHref } from "./patient-utils";
import { PatientHeartIllustration } from "@/component/modules/patient-heart-illustration";
import { PatientSidebar } from "./patient-sidebar";

const panel = "min-w-0 rounded-[22px] border border-theme-surface/80 bg-theme-surface/90 p-4 sm:p-5";
const chip = "rounded-full px-3 py-1.5 text-xs font-semibold";
const metrics = [
  { label: "Heart rate", unit: "bpm", pattern: /(?:\bHR|heart\s*rate)\s*[:=]?\s*(\d+(?:\.\d+)?)/i },
  { label: "Blood pressure", unit: "mmHg", pattern: /(?:\bBP|blood\s*pressure)\s*[:=]?\s*(\d+)\s*\/\s*\d+/i },
  { label: "Glucose", unit: "", pattern: /(?:blood\s*sugar|glucose)\s*[:=]?\s*(\d+(?:\.\d+)?)/i },
  { label: "Temperature", unit: "", pattern: /temp(?:erature)?\s*[:=]?\s*(\d+(?:\.\d+)?)/i },
  { label: "Oxygen", unit: "%", pattern: /(?:SpO2|oxygen\s*saturation)\s*[:=]?\s*(\d+(?:\.\d+)?)/i },
] as const;
const reportTabs = ["Lab reports", "Pharmacy orders", "Clinical notes", "Diagnoses", "Visits"] as const;
type ReportTab = typeof reportTabs[number];
const readingTypes = {
  heart: { label: "Heart rate", vital: /(?:\bHR|heart\s*rate)\s*[:=]?\s*(\d+(?:\.\d+)?\s*bpm)/i },
  pressure: { label: "Blood pressure", vital: /(?:\bBP|blood\s*pressure)\s*[:=]?\s*(\d+\s*\/\s*\d+\s*(?:mmHg)?)/i },
  temperature: { label: "Temperature", vital: /temp(?:erature)?\s*[:=]?\s*(\d+(?:\.\d+)?\s*°?\s*[CF])/i },
  oxygen: { label: "Oxygen saturation", vital: /(?:SpO2|oxygen\s*saturation)\s*[:=]?\s*(\d+(?:\.\d+)?\s*%)/i },
  sugar: { label: "Blood glucose", vital: /(?:blood\s*sugar|glucose)\s*[:=]?\s*(\d+(?:\.\d+)?\s*(?:mg\/dL|mmol\/L)?)/i, lab: /\b(?:blood\s*sugar|(?:blood\s*|fasting\s*)?glucose)\b/i },
  count: { label: "Blood count", vital: /(?:blood\s*count|\bCBC|\bFBC)\s*[:=]\s*([^;,\n]+)/i, lab: /\bblood count\b|\bCBC\b|\bFBC\b/i },
  cholesterol: { label: "Cholesterol", vital: /cholesterol\s*[:=]\s*([^;,\n]+)/i, lab: /\bcholesterol\b/i },
} satisfies Record<string, { label: string; vital: RegExp; lab?: RegExp }>;
type ReadingKey = keyof typeof readingTypes;
type Reading = { type: ReadingKey; value: string; date: string; visitId: string; source: string };
function shiftDay(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function shiftMonth(day: string, n: number) {
  const d = new Date(day.slice(0, 7) + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
function shortDay(day: string, weekday: boolean) {
  return new Intl.DateTimeFormat("en", { timeZone: "UTC", ...(weekday ? { weekday: "short" } : { month: "short" }) }).format(new Date(day + "T12:00:00Z"));
}

export function PatientAnalytics({ patientId }: { patientId: string }) {
  const { snapshot, viewer } = useLifecare();
  const [metric, setMetric] = useState(0);
  const [range, setRange] = useState<"weekly" | "monthly">("weekly");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [reportTab, setReportTab] = useState<ReportTab>("Lab reports");
  const [readingVisit, setReadingVisit] = useState("latest");
  const [showHistory, setShowHistory] = useState(false);
  const patient = snapshot.state.Patient.find(p => p.id === patientId);
  if (!patient) return null;
  const allowed = new Set(tablesForRole(viewer.role));
  const notes = snapshot.state.ClinicalRecord.filter(n => n.patientId === patient.id).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  const orders = snapshot.state.ClinicalOrder.filter(o => o.patientId === patient.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const keys = Object.keys(readingTypes) as ReadingKey[];
  const readings: Reading[] = [];
  for (const key of keys) {
    const definition: { label: string; vital: RegExp; lab?: RegExp } = readingTypes[key];
    for (const note of notes) {
      const match = note.vitals?.match(definition.vital);
      if (match) readings.push({ type: key, value: match[1].trim(), date: note.recordedAt, visitId: note.visitId, source: "Clinical note" });
    }
    if (definition.lab) {
      for (const order of orders) {
        if (/lab/i.test(order.orderType) && definition.lab.test(order.name) && order.result) {
          readings.push({ type: key, value: order.result, date: order.createdAt, visitId: order.visitId, source: "Lab order" });
        }
      }
    }
  }
  readings.sort((a, b) => b.date.localeCompare(a.date));
  const visibleReadings = readingVisit === "latest" ? readings : readings.filter(r => r.visitId === readingVisit);
  const latest = (key: ReadingKey) => visibleReadings.find(r => r.type === key);
  const heartRate = latest("heart");
  const sugar = latest("sugar");
  const bloodCount = latest("count");
  const cholesterol = latest("cholesterol");
  const visits = snapshot.state.Visit.filter(v => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt));
  const appointments = snapshot.state.Appointment.filter(a => matchesPatientAppointment(a, patient)).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  const today = snapshot.generatedAt.slice(0, 10);
  const anchor = notes[0]?.recordedAt.slice(0, 10) ?? today;
  const points = Array.from({ length: range === "weekly" ? 7 : 12 }, (_, i) => {
    const start = range === "weekly" ? shiftDay(anchor, i - 6) : shiftMonth(anchor, i - 11);
    const end = range === "weekly" ? shiftDay(start, 1) : shiftMonth(start, 1);
    const note = notes.find(n => n.recordedAt.slice(0, 10) >= start && n.recordedAt.slice(0, 10) < end && metrics[metric].pattern.test(n.vitals ?? ""));
    const match = note?.vitals?.match(metrics[metric].pattern);
    return { start, label: shortDay(start, range === "weekly"), value: match ? Number(match[1]) : null, date: note?.recordedAt };
  });
  const max = Math.max(1, ...points.map(p => p.value ?? 0));
  const selected = points.find(p => p.start === selectedDay) ?? [...points].reverse().find(p => p.value !== null);
  const fields = [patient.firstName, patient.lastName, patient.mrn, patient.gender, patient.dateOfBirth, patient.phone, patient.email, patient.bloodGroup, patient.insuranceProvider];
  const completeness = Math.round(fields.filter(Boolean).length / fields.length * 100);
  const availableTabs = reportTabs.filter(t => t === "Visits" ? allowed.has("Visit") : t === "Clinical notes" || t === "Diagnoses" ? allowed.has("ClinicalRecord") : allowed.has("ClinicalOrder"));
  const currentTab = availableTabs.includes(reportTab) ? reportTab : availableTabs[0];
  const reportRows = currentTab === "Lab reports" || currentTab === "Pharmacy orders"
    ? orders.filter(o => currentTab === "Lab reports" ? /lab/i.test(o.orderType) : /pharm/i.test(o.orderType)).map(o => ({
      id: o.id, name: o.name, author: o.orderedBy, date: o.createdAt, comment: o.result || "—", status: o.status, href: patientHref(patient.id, "orders"),
    }))
    : currentTab === "Visits" ? visits.map(v => ({
      id: v.id, name: v.visitNumber, author: v.department, date: v.arrivedAt, comment: v.chiefComplaint || "—", status: v.status, href: patientHref(patient.id, "visits"),
    })) : notes.map(n => ({
      id: n.id, name: currentTab === "Diagnoses" ? n.diagnosis : titleCase(n.recordType), author: n.author, date: n.recordedAt,
      comment: currentTab === "Diagnoses" ? n.treatmentPlan || "—" : n.diagnosis, status: "RECORDED", href: patientHref(patient.id, "records"),
    }));
  return <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(220px,25%)]">
    <div className="grid min-w-0 gap-4">
    <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(200px,0.8fr)]">
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Heart status</h2>
          {allowed.has("ClinicalRecord") && <Link href={patientHref(patient.id, "records")} className="inline-flex items-center gap-1 text-xs font-semibold text-theme-body">Full report <ArrowUpRight size={14} /></Link>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-xs text-theme-muted" htmlFor="reading-visit">Reading period</label>
          <select id="reading-visit" value={readingVisit} onChange={e => setReadingVisit(e.target.value)} className="max-w-full rounded-full border border-theme-border bg-theme-surface-tint px-3 py-1.5 text-xs">
            <option value="latest">Latest per measurement</option>
            {visits.filter(v => readings.some(r => r.visitId === v.id)).map(v => <option key={v.id} value={v.id}>{formatDate(v.arrivedAt)} · {v.visitNumber}</option>)}
          </select>
        </div>
        <div className="mt-3 grid grid-cols-[minmax(105px,0.85fr)_minmax(0,2fr)] items-center gap-3 sm:gap-5">
          <div className="grid gap-2">
            <div className="rounded-xl bg-rose-600 p-3 text-white">
              <HeartPulse size={20} />
              <p className="mt-1 text-xs">Heart rate</p>
              <strong className="text-xl">{heartRate?.value ?? "—"}</strong>
              {heartRate && <p className="text-[10px] text-white/85">{formatDateTime(heartRate.date)}</p>}
            </div>
            {[
              { label: "Blood count", result: bloodCount },
              { label: "Cholesterol", result: cholesterol },
              { label: "Blood glucose", result: sugar },
              { label: "Oxygen saturation", result: latest("oxygen") },
            ].map(item => <div key={item.label} className="rounded-xl bg-theme-surface-tint p-2.5">
              <p className="text-[11px] text-theme-muted">{item.label}</p>
              <p className="break-words text-sm font-bold">{item.result?.value ?? "—"}</p>
              {item.result && <p className="text-[10px] text-theme-muted">{item.result.source === "Lab order" ? "Order date · " : ""}{formatDateTime(item.result.date)}</p>}
            </div>)}
          </div>
          <div className="flex min-w-0 flex-col items-center justify-center">
            <div className="h-[240px] w-full sm:h-[300px]"><PatientHeartIllustration /></div>
            <span className="text-[10px] text-theme-muted">Anatomical illustration</span>
          </div>
        </div>
      </section>
      <div className="grid content-start gap-4">
        <section className={panel}>
          <h2 className="font-bold">Blood sugar</h2>
          <div className="mx-auto my-4 grid size-28 place-items-center rounded-full border-[7px] border-amber-200 border-r-amber-500">
            <div className="text-center"><strong className="block text-xl">{sugar?.value ?? "—"}</strong><span className="text-[10px] text-theme-muted">{sugar ? formatDate(sugar.date) : "Not recorded"}</span></div>
          </div>
        </section>
        <section className={panel}>
          <h2 className="font-bold">Vital signs</h2>
          <dl className="mt-3 grid gap-3 text-sm">
            {(["pressure", "temperature", "oxygen"] as const).map(key => {
              const result = latest(key);
              return <div key={key} className="border-b border-theme-border pb-2 last:border-0 last:pb-0">
                <dt className="text-xs text-theme-muted">{readingTypes[key].label}</dt>
                <dd className="font-semibold">{result?.value ?? "Not recorded"}</dd>
                {result && <dd className="text-[10px] text-theme-muted">{formatDateTime(result.date)}</dd>}
              </div>;
            })}
          </dl>
        </section>
      </div>
    </div>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-bold">Measurement history</h2><p className="text-xs text-theme-muted">Readings across recorded visits and lab orders</p></div>
        <button type="button" aria-expanded={showHistory} onClick={() => setShowHistory(v => !v)} className="rounded-full border border-theme-border px-3 py-1.5 text-xs font-semibold">{showHistory ? "Hide history" : "View history"}</button>
      </div>
      {showHistory && <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs">
        <thead className="text-theme-muted"><tr>{["Measurement", "Value", "Date", "Source"].map(h => <th key={h} className="border-b border-theme-border px-2 py-2">{h}</th>)}</tr></thead>
        <tbody>{readings.filter(r => readingVisit === "latest" || r.visitId === readingVisit).map((r, i) => <tr key={r.type + r.date + i} className="border-b border-theme-border">
          <td className="px-2 py-2 font-semibold">{readingTypes[r.type].label}</td><td className="px-2 py-2">{r.value}</td>
          <td className="whitespace-nowrap px-2 py-2">{formatDateTime(r.date)}</td>
          <td className="px-2 py-2"><Link href={patientHref(patient.id, r.source === "Lab order" ? "orders" : "records")} className="underline">{r.source}</Link></td>
        </tr>)}</tbody>
      </table>{!visibleReadings.length && <p className="py-3 text-xs text-theme-muted">No readings recorded for this period.</p>}</div>}
    </section>
  <div className="grid gap-4">
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-4 md:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.4fr)]">
        <section className={panel}>
          <h2 className="font-bold">Record completeness</h2>
          <div className="relative mx-auto mt-5 grid aspect-square max-w-[150px] place-items-center rounded-full" style={{ background: "conic-gradient(var(--theme-primary-hover) " + completeness + "%, var(--theme-surface-tint) 0)" }}>
            <div className="grid size-[78%] place-content-center rounded-full bg-theme-surface text-center"><strong className="text-3xl">{completeness}%</strong><span className="text-[10px] text-theme-muted">Complete</span></div>
          </div>
          <p className="mt-3 text-center text-xs text-theme-muted">Demographic fields recorded</p>
          {allowed.has("ClinicalRecord") && <Link href={patientHref(patient.id, "records")} className="mt-4 block rounded-full bg-theme-primary px-3 py-2 text-center text-xs font-semibold">Full report</Link>}
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Analytics</h2>
            <select aria-label="Analytics range" value={range} onChange={e => { setRange(e.target.value as typeof range); setSelectedDay(null); }} className="rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-semibold">
              <option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </select></div>
          <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Vital sign">
            {metrics.map((m, i) => <button type="button" key={m.label} aria-pressed={metric === i} onClick={() => { setMetric(i); setSelectedDay(null); }}
              className={chip + (metric === i ? " bg-theme-ink text-theme-surface" : " bg-theme-surface-tint text-theme-body")}>{m.label}</button>)}
          </div>
          <div className="mt-5 flex h-[155px] items-end gap-1.5" aria-label={metrics[metric].label + " readings"}>
            {points.map(p => <button type="button" key={p.start} disabled={p.value === null} onClick={() => setSelectedDay(p.start)}
              aria-label={p.label + ": " + (p.value ?? "No reading")} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="flex w-full flex-1 items-end"><i className="w-full rounded-t-md" style={{ height: p.value === null ? "0%" : p.value / max * 100 + "%", background: p.start === selected?.start ? "var(--theme-primary-hover)" : "var(--theme-accent-soft)" }} /></span>
              <small className="text-[10px] text-theme-muted">{p.label}</small>
            </button>)}
          </div>
          <p className="mt-3 text-xs text-theme-muted">{selected?.value != null ? metrics[metric].label + ": " + selected.value + " " + metrics[metric].unit + " · " + formatDateTime(selected.date) : "No recorded readings in this period."}</p>
        </section>
      </div>
      {availableTabs.length > 0 && <section className={panel}>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Report type">
          {availableTabs.map(t => <button key={t} type="button" aria-pressed={currentTab === t} onClick={() => setReportTab(t)}
            className={chip + (currentTab === t ? " bg-theme-ink text-theme-surface" : " bg-theme-surface-tint text-theme-body")}>{t}</button>)}
        </div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs">
          <thead className="text-theme-muted"><tr>{["Report", "Referred by", "Date", "Comments", "Result"].map(h => <th key={h} className="border-b border-theme-border px-2 py-2 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{reportRows.slice(0, 8).map(r => <tr key={r.id} className="border-b border-theme-border">
            <td className="px-2 py-3"><Link href={r.href} className="font-semibold hover:underline">{r.name}</Link></td>
            <td className="px-2 py-3">{r.author}</td><td className="whitespace-nowrap px-2 py-3">{formatDate(r.date)}</td>
            <td className="px-2 py-3">{r.comment}</td><td className="px-2 py-3"><span className="rounded-full bg-theme-surface-tint px-2 py-1 font-semibold">{titleCase(r.status)}</span></td>
          </tr>)}</tbody>
        </table></div>
        {!reportRows.length && <p className="py-5 text-sm text-theme-muted">No {currentTab?.toLowerCase()} recorded.</p>}
        {reportRows.length > 8 && <Link href={reportRows[0].href} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold">View all <ArrowUpRight size={13} /></Link>}
      </section>}
    </div>
  </div>
    </div>
    <PatientSidebar patient={patient} appointments={appointments} visits={visits} notes={notes} orders={orders} role={viewer.role} referenceDate={snapshot.generatedAt} />
  </div>;
}
