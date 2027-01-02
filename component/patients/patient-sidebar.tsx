"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Phone, UserRound } from "lucide-react";
import type { Appointment, ClinicalOrder, ClinicalRecord, Patient, Visit } from "@/lib/domain/types";
import type { AppRole } from "@/lib/auth/roles";
import { formatDate, formatDateTime, titleCase } from "@/lib/utils/format";
import { patientAge, patientHref, patientSectionsForRole } from "./patient-utils";

function addDays(day: string, count: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

function weekday(day: string) {
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
}

export function PatientSidebar({ patient, appointments, visits, notes, orders, role, referenceDate }: {
  patient: Patient;
  appointments: Appointment[];
  visits: Visit[];
  notes: ClinicalRecord[];
  orders: ClinicalOrder[];
  role: AppRole;
  referenceDate: string;
}) {
  const [tab, setTab] = useState<"profile" | "history" | "more">("profile");
  const initialDay = appointments.find(a => a.scheduledAt >= referenceDate)?.scheduledAt.slice(0, 10)
    ?? appointments[0]?.scheduledAt.slice(0, 10) ?? referenceDate.slice(0, 10);
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [firstDay, setFirstDay] = useState(addDays(initialDay, -2));
  const sections = patientSectionsForRole(role);
  const has = (key: string) => sections.some(s => s.key === key);
  const age = patientAge(patient.dateOfBirth, referenceDate);
  const days = Array.from({ length: 5 }, (_, i) => addDays(firstDay, i));
  const dayAppointments = appointments.filter(a => a.scheduledAt.slice(0, 10) === selectedDay);
  const history = [
    ...(has("visits") ? visits.map(v => ({ id: "visit-" + v.id, date: v.arrivedAt, label: v.department + " · " + v.visitNumber, section: "visits" })) : []),
    ...(has("records") ? notes.map(n => ({ id: "note-" + n.id, date: n.recordedAt, label: titleCase(n.recordType), section: "records" })) : []),
    ...(has("orders") ? orders.map(o => ({ id: "order-" + o.id, date: o.createdAt, label: o.name, section: "orders" })) : []),
    ...(has("appointments") ? appointments.map(a => ({ id: "appointment-" + a.id, date: a.scheduledAt, label: "Appointment · " + a.department, section: "appointments" })) : []),
  ].sort((a, b) => b.date.localeCompare(a.date));
  function moveWeek(direction: number) {
    const next = addDays(firstDay, direction * 5);
    setFirstDay(next);
    setSelectedDay(addDays(next, 2));
  }
  return <aside className="min-w-0 rounded-[22px] border border-theme-surface/80 bg-theme-surface/90 p-4 sm:p-5">
    <div className="flex flex-wrap gap-1" role="group" aria-label="Patient sidebar">
      {([["profile", "Profile"], ["history", "History"], ["more", "3+"]] as const).map(([key, label]) =>
        <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
          className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (tab === key ? "bg-theme-ink text-theme-surface" : "border border-theme-border text-theme-body")}>{label}</button>)}
    </div>
    {tab === "profile" && <>
      <div className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-b from-theme-accent-soft to-theme-surface-tint p-3">
        <div className="grid h-28 place-items-center text-theme-body"><UserRound size={70} strokeWidth={1.2} /></div>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-theme-surface p-2.5">
          <div className="min-w-0"><p className="break-words text-sm font-bold">{patient.firstName} {patient.lastName}</p>
            <p className="text-xs text-theme-muted">{age === null ? "Age not recorded" : age + " yrs"} · {patient.gender}</p></div>
          {patient.phone && <a href={"tel:" + patient.phone} aria-label="Call patient" className="grid size-8 shrink-0 place-items-center rounded-full bg-theme-ink text-theme-surface"><Phone size={14} /></a>}
        </div>
      </div>
      <dl className="mt-4 grid gap-2 break-words text-xs">
        <div><dt className="text-theme-muted">Patient ID</dt><dd className="font-semibold">{patient.mrn}</dd></div>
        {patient.phone && <div><dt className="text-theme-muted">Cell</dt><dd>{patient.phone}</dd></div>}
        {patient.email && <div><dt className="text-theme-muted">Email</dt><dd>{patient.email}</dd></div>}
        <div><dt className="text-theme-muted">Last visit</dt><dd>{visits[0] ? formatDate(visits[0].arrivedAt) : "Not recorded"}</dd></div>
      </dl>
    </>}
    {tab === "history" && <div className="mt-4">
      <h2 className="font-bold">Patient history</h2>
      <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto">
        {history.map(item => <Link key={item.id} href={patientHref(patient.id, item.section)} className="border-l-2 border-theme-primary px-3 py-1 text-xs">
          <strong>{item.label}</strong><p className="text-theme-muted">{formatDateTime(item.date)}</p>
        </Link>)}
        {!history.length && <p className="text-xs text-theme-muted">No history recorded.</p>}
      </div>
    </div>}
    {tab === "more" && <div className="mt-4 grid gap-2">
      <h2 className="font-bold">Patient sections</h2>
      {sections.filter(s => s.key !== "overview").map(s => <Link key={s.key} href={patientHref(patient.id, s.subpage)}
        className="rounded-xl bg-theme-surface-tint px-3 py-2 text-sm font-semibold">{s.label}</Link>)}
    </div>}
    {has("appointments") && <section className="mt-5 border-t border-theme-border pt-4">
      <div className="flex items-center justify-between gap-1">
        <Link href={patientHref(patient.id, "appointments")} className="text-sm font-bold">Appointments</Link>
        <div className="flex gap-1">
          <button type="button" aria-label="Previous five days" onClick={() => moveWeek(-1)} className="rounded-full p-1 hover:bg-theme-surface-tint"><ChevronLeft size={15} /></button>
          <button type="button" aria-label="Next five days" onClick={() => moveWeek(1)} className="rounded-full p-1 hover:bg-theme-surface-tint"><ChevronRight size={15} /></button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1">
        {days.map(day => <button key={day} type="button" aria-pressed={day === selectedDay} onClick={() => setSelectedDay(day)}
          className={"grid min-w-0 justify-items-center rounded-xl px-1 py-2 text-xs " + (day === selectedDay ? "bg-theme-primary text-theme-ink" : "bg-theme-surface-tint text-theme-body")}>
          <strong>{day.slice(8)}</strong><span className="text-[10px]">{weekday(day)}</span>
          {appointments.some(a => a.scheduledAt.slice(0, 10) === day) && <i className="mt-1 size-1.5 rounded-full bg-emerald-500" />}
        </button>)}
      </div>
      <div className="mt-3 grid gap-2">
        {dayAppointments.map(a => <Link key={a.id} href={patientHref(patient.id, "appointments")}
          className="border-l-2 border-theme-primary px-3 py-1 text-xs">
          <strong>{a.department}</strong><p className="text-theme-muted">{formatDateTime(a.scheduledAt)} · {titleCase(a.status)}</p>
        </Link>)}
        {!dayAppointments.length && <p className="text-xs text-theme-muted">No appointments on this date.</p>}
      </div>
    </section>}
  </aside>;
}
