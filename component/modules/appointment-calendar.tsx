"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, MapPin, Phone, Plus, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import type { Appointment } from "@/lib/domain/types";
import { titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { matchesPatientAppointment, patientHref } from "@/component/patients/patient-utils";

function shift(day: string, n: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function month(day: string, n: number) {
  const d = new Date(day.slice(0, 7) + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
function monday(day: string) {
  return shift(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
}
function label(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
}
function time(value: string) {
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }).format(new Date(value));
}
function eventStyle(status: string) {
  if (status === "CONFIRMED") return "bg-emerald-100 text-emerald-900";
  if (status === "COMPLETED") return "bg-theme-surface-tint text-theme-body";
  if (status === "CANCELLED" || status === "CANCELED") return "bg-rose-100 text-rose-900";
  return "bg-theme-accent-soft text-theme-ink";
}

export function AppointmentCalendar({ patientId, canBook, canConfirm }: { patientId?: string; canBook: boolean; canConfirm: boolean }) {
  const { snapshot, status, runAction, busy, showToast } = useLifecare();
  const [clock, setClock] = useState(snapshot.generatedAt);
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date().toISOString()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = clock.slice(0, 10);
  const [anchor, setAnchor] = useState(today);
  const [view, setView] = useState<"Monthly" | "Weekly">("Monthly");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedId) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedId(null);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedId]);
  const patient = snapshot.state.Patient.find(p => p.id === patientId);
  const all = snapshot.state.Appointment.filter(a => !patientId || (patient && matchesPatientAppointment(a, patient)));
  const statuses = [...new Set(all.map(a => a.status))].sort();
  const filtered = all.filter(a => (filter === "all" || a.status === filter)
    && [a.patientName, a.department, a.channel, a.status, a.notes].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const start = view === "Monthly" ? monday(month(anchor, 0)) : monday(anchor);
  const endMonth = month(anchor, 1);
  const length = view === "Weekly" ? 7 : Math.ceil((Math.round((new Date(endMonth + "T12:00:00Z").getTime() - new Date(start + "T12:00:00Z").getTime()) / 86400000)) / 7) * 7;
  const days = Array.from({ length }, (_, i) => shift(start, i));
  const selected = filtered.find(a => a.id === selectedId);
  const linked = selected ? snapshot.state.Patient.find(p => p.id === selected.patientId) : undefined;
  const bookings = new Map<string, Appointment[]>();
  for (const a of [...filtered].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))) {
    const day = a.scheduledAt.slice(0, 10);
    bookings.set(day, [...(bookings.get(day) ?? []), a]);
  }
  function move(direction: number) {
    setAnchor(d => view === "Monthly" ? month(d, direction) : shift(d, direction * 7));
    setSelectedId(null);
  }
  async function confirm(id: string) {
    const result = await runAction({ type: "confirm_appointment", appointmentId: id });
    showToast({ ok: result.ok, message: result.message });
  }
  const newHref = patientId ? "/modules/patient/online-registration/new?patientId=" + encodeURIComponent(patientId) + "&returnTo=" + encodeURIComponent(patientHref(patientId, "appointments")) : "/modules/patient/online-registration/new";
  return <section className="min-w-0 rounded-[24px] border border-theme-border bg-theme-surface/90 p-3 text-theme-ink sm:p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
        <p className="mt-1 text-xs text-theme-muted">{patient ? patient.firstName + " " + patient.lastName + " · " : ""}Calendar · UTC</p></div>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs text-theme-muted"><i className={"size-2 rounded-full " + (status === "live" ? "bg-emerald-500" : "bg-amber-500")} />{status === "live" ? "Live" : "Reconnecting"}</span>
        {canBook && <Link href={newHref} className="inline-flex items-center gap-1.5 rounded-full bg-theme-primary px-4 py-2 text-xs font-semibold"><Plus size={15} /> Book appointment</Link>}
      </div>
    </div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label={"Previous " + view.toLowerCase()} onClick={() => move(-1)} className="rounded-full p-2 hover:bg-theme-surface-tint"><ChevronLeft size={17} /></button>
        <h2 className="text-lg font-bold">{label(anchor, { month: "long", year: "numeric" })}</h2>
        <button type="button" aria-label={"Next " + view.toLowerCase()} onClick={() => move(1)} className="rounded-full p-2 hover:bg-theme-surface-tint"><ChevronRight size={17} /></button>
        <button type="button" onClick={() => { setAnchor(today); setSelectedId(null); }} className="rounded-full border border-theme-border px-3 py-1 text-xs font-semibold">Today</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative"><Search size={16} className="absolute left-3 top-2.5 text-theme-muted" />
          <input aria-label="Search appointments" placeholder="Search" value={search} onChange={e => { setSearch(e.target.value); setSelectedId(null); }} className="w-28 rounded-full border border-theme-border bg-theme-surface px-3 py-2 pl-9 text-xs sm:w-36" /></label>
        <button type="button" aria-label="Filter appointments" aria-expanded={showFilters} onClick={() => setShowFilters(v => !v)} className="rounded-full bg-theme-surface-tint p-2"><SlidersHorizontal size={16} /></button>
        <label className="flex items-center gap-1 rounded-full bg-theme-surface-tint px-3 py-2 text-xs font-semibold">
          <CalendarDays size={15} /><select aria-label="Calendar view" value={view} onChange={e => { setView(e.target.value as typeof view); setSelectedId(null); }} className="bg-transparent outline-none">
            <option>Monthly</option><option>Weekly</option>
          </select><ChevronDown size={13} />
        </label>
      </div>
    </div>
    {showFilters && <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-theme-surface-tint p-3 text-xs">
      <label htmlFor="calendar-status" className="font-semibold">Status</label>
      <select id="calendar-status" value={filter} onChange={e => { setFilter(e.target.value); setSelectedId(null); }} className="rounded-full bg-theme-surface px-3 py-1.5">
        <option value="all">All statuses</option>{statuses.map(s => <option key={s} value={s}>{titleCase(s)}</option>)}
      </select>
    </div>}
    <div className="overflow-x-auto pb-2">
      <div className="min-w-[620px]">
        <div className="mb-2 grid grid-cols-7 gap-1">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <span key={d} className="text-center text-xs font-medium text-theme-muted">{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day, i) => {
            const outside = view === "Monthly" && day.slice(0, 7) !== anchor.slice(0, 7);
            const events = bookings.get(day) ?? [];
            const active = events.some(a => a.id === selectedId);
            return <div key={day} className={"relative min-w-0 rounded-xl border p-2 " + (active ? "z-30 " : "") + (view === "Weekly" ? "min-h-[260px] " : "min-h-[102px] sm:min-h-[112px] ")
              + (active ? "border-theme-primary bg-theme-accent-soft" : "border-theme-border/60 bg-theme-surface")
              + (outside && !active ? " opacity-55" : "")}
              style={!active && i % 7 >= 5 ? { backgroundImage: "repeating-linear-gradient(135deg, transparent, transparent 6px, color-mix(in srgb, var(--theme-border) 25%, transparent) 6px, color-mix(in srgb, var(--theme-border) 25%, transparent) 10px)" } : undefined}>
              <span className={"grid size-6 place-items-center rounded-full text-xs font-semibold " + (day === today ? "bg-theme-primary text-theme-ink" : "text-theme-muted")}>{Number(day.slice(8))}</span>
              <div className="mt-1 grid gap-1">
                {events.map(a => <button key={a.id} type="button" aria-pressed={selectedId === a.id} onClick={() => setSelectedId(selectedId === a.id ? null : a.id)}
                  className={"min-w-0 rounded-lg p-1.5 text-left " + (selectedId === a.id ? "bg-theme-primary text-theme-ink" : eventStyle(a.status))}>
                  <span className="flex items-center gap-1"><UserRound size={12} className="shrink-0" /><strong className="truncate text-[10px] sm:text-xs">{a.department}</strong></span>
                  <span className="mt-1 block text-[10px] opacity-80">{time(a.scheduledAt)}</span>
                </button>)}
              </div>
              {active && selected && <div role="region" aria-label="Appointment details"
                className={"absolute z-40 w-[260px] rounded-2xl border border-theme-border bg-theme-surface p-4 shadow-xl " + (i % 7 >= 4 ? "right-0 " : "left-0 ")
                  + (view === "Weekly" ? "top-8" : i >= days.length - 14 ? "bottom-full mb-1" : "top-full mt-1")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-theme-accent-soft"><UserRound size={17} /></span>
                    <div><h3 className="text-sm font-bold">{selected.department}</h3><p className="text-xs text-theme-muted">{selected.patientName}</p></div></div>
                  <button type="button" aria-label="Close appointment details" onClick={() => setSelectedId(null)} className="rounded-full p-1 hover:bg-theme-surface-tint"><X size={15} /></button>
                </div>
                <div className="mt-3"><span className={"rounded-full px-2.5 py-1 text-[11px] font-semibold " + eventStyle(selected.status)}>{titleCase(selected.status)}</span></div>
                <div className="mt-3 grid gap-2 text-xs text-theme-body">
                  <p className="flex items-center gap-2"><Clock size={14} /> {label(selected.scheduledAt.slice(0, 10), { weekday: "short", day: "numeric", month: "short" })} · {time(selected.scheduledAt)} UTC</p>
                  <p className="flex items-center gap-2"><MapPin size={14} /> {selected.department} · {titleCase(selected.channel)}</p>
                  {selected.notes && <p className="break-words">{selected.notes}</p>}
                </div>
                <div className="mt-4 grid gap-2">
                  {selected.phone && <a href={"tel:" + selected.phone} className="flex items-center justify-center gap-2 rounded-full bg-theme-ink px-3 py-2 text-xs font-semibold text-theme-surface"><Phone size={14} /> Call patient</a>}
                  {linked && <Link href={patientHref(linked.id)} className="text-center text-xs font-semibold text-theme-body underline">Patient record</Link>}
                  {canConfirm && selected.status === "BOOKED" && <button type="button" disabled={busy} onClick={() => void confirm(selected.id)} className="rounded-full bg-theme-primary px-3 py-2 text-xs font-semibold">Confirm booking</button>}
                </div>
              </div>}
            </div>;
          })}
        </div>
      </div>
    </div>
  </section>;
}
