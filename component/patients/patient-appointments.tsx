"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction } from "@/lib/auth/permissions";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { matchesPatientAppointment, patientHref } from "./patient-utils";
import { PatientPageHeading } from "./patient-page-heading";
import { card, primaryBtn } from "./ui";

function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function dayLabel(day: string) {
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
}

export function PatientAppointments({ patientId }: { patientId: string }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [dayOffset, setDayOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState("");
  const patient = snapshot.state.Patient.find(p => p.id === patientId);
  if (!patient) return null;
  const all = snapshot.state.Appointment.filter(a => matchesPatientAppointment(a, patient)).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  const now = snapshot.generatedAt;
  const upcoming = all.filter(a => a.scheduledAt >= now && ["BOOKED", "CONFIRMED"].includes(a.status));
  const anchor = upcoming.at(-1)?.scheduledAt.slice(0, 10) ?? all[0]?.scheduledAt.slice(0, 10) ?? now.slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => shift(anchor, dayOffset + i - 3));
  const filtered = all.filter(a => (filter === "all" || (filter === "upcoming" ? upcoming.some(u => u.id === a.id) : a.status === filter))
    && (!selectedDay || a.scheduledAt.slice(0, 10) === selectedDay));
  const selected = filtered.find(a => a.id === selectedId) ?? filtered[0];
  const canBook = canPerformAction(viewer.role, "book_appointment");
  const canConfirm = canPerformAction(viewer.role, "confirm_appointment");
  async function confirm(id: string) {
    const result = await runAction({ type: "confirm_appointment", appointmentId: id });
    showToast({ ok: result.ok, message: result.message });
  }
  return <div className="grid gap-5">
    <PatientPageHeading patient={patient} title="Appointments" description="Booking schedule and appointment details." icon={<CalendarDays size={24} />}
      action={canBook && <Link className={primaryBtn} href={`/modules/patient/online-registration/new?patientId=${encodeURIComponent(patient.id)}&returnTo=${encodeURIComponent(patientHref(patient.id, "appointments"))}`}><CalendarPlus size={16} /> Book appointment</Link>} />
    <section className={card + " p-4 sm:p-5"}>
      <div className="flex items-center justify-between"><h2 className="font-bold">Schedule</h2>
        <div className="flex items-center gap-2">
          {selectedDay && <button type="button" onClick={() => setSelectedDay("")} className="text-xs font-semibold underline">All dates</button>}
          <button type="button" aria-label="Previous week" onClick={() => { setDayOffset(n => n - 7); setSelectedDay(""); }} className="rounded-full bg-theme-surface-tint p-2"><ChevronLeft size={16} /></button>
          <button type="button" aria-label="Next week" onClick={() => { setDayOffset(n => n + 7); setSelectedDay(""); }} className="rounded-full bg-theme-surface-tint p-2"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-3">{days.map(day => <button key={day} type="button" aria-pressed={selectedDay === day}
        onClick={() => setSelectedDay(d => d === day ? "" : day)}
        className={"grid justify-items-center gap-1 rounded-xl px-1 py-2 sm:py-3 " + (selectedDay === day ? "bg-theme-primary" : "bg-theme-surface-tint")}>
        <span className="text-[10px] text-theme-muted">{dayLabel(day)}</span><strong className="text-sm sm:text-lg">{day.slice(8)}</strong>
        <i className={"size-1.5 rounded-full " + (all.some(a => a.scheduledAt.slice(0, 10) === day) ? "bg-emerald-500" : "bg-transparent")} />
      </button>)}</div>
      <p className="mt-2 text-xs text-theme-muted">{days[0]} – {days[6]} · Select a day to filter bookings</p>
    </section>
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className={card + " overflow-hidden"}>
        <div className="border-b border-theme-border p-4">
          <h2 className="font-bold">Bookings ({filtered.length})</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">{["all", "upcoming", "BOOKED", "CONFIRMED", "COMPLETED"].map(f =>
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
              className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (filter === f ? "bg-theme-ink text-theme-surface" : "bg-theme-surface-tint")}>{f === "all" ? "All" : titleCase(f)}</button>)}</div>
        </div>
        {filtered.map(a => <button key={a.id} type="button" aria-pressed={selected?.id === a.id} onClick={() => setSelectedId(a.id)}
          className={"flex w-full items-center justify-between gap-2 border-b border-theme-border p-4 text-left " + (selected?.id === a.id ? "bg-theme-accent-soft" : "hover:bg-theme-surface-tint")}>
          <div><strong className="text-sm">{a.department}</strong><p className="mt-1 text-xs text-theme-muted">{formatDateTime(a.scheduledAt)}</p></div><Badge value={a.status} />
        </button>)}
        {!filtered.length && <p className="p-5 text-sm text-theme-muted">No matching bookings.</p>}
      </section>
      <section className={card + " p-5"}>
        <h2 className="font-bold">Booking details</h2>
        {selected ? <div className="mt-4 grid gap-3">
          <h3 className="text-xl font-bold">{selected.department}</h3><div><Badge value={selected.status} /></div>
          <p className="flex items-center gap-2 text-sm"><Clock size={15} /> {formatDateTime(selected.scheduledAt)}</p>
          <dl className="grid gap-3 rounded-xl bg-theme-surface-tint p-4 text-sm">
            <div><dt className="text-xs text-theme-muted">Channel</dt><dd>{titleCase(selected.channel)}</dd></div>
            <div><dt className="text-xs text-theme-muted">Phone</dt><dd>{selected.phone}</dd></div>
            <div><dt className="text-xs text-theme-muted">Booked on</dt><dd>{formatDateTime(selected.createdAt)}</dd></div>
            <div><dt className="text-xs text-theme-muted">Notes</dt><dd>{selected.notes || "No notes"}</dd></div>
          </dl>
          {canConfirm && selected.status === "BOOKED" && <button type="button" disabled={busy} onClick={() => void confirm(selected.id)} className={primaryBtn}>Confirm booking</button>}
        </div> : <p className="mt-3 text-sm text-theme-muted">Select a booking to see its details.</p>}
      </section>
    </div>
  </div>;
}
