"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Plus, UserRound, X } from "lucide-react";
import type { Appointment } from "@/lib/domain/types";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "../shared/live-provider";

const card = "min-w-0 rounded-[22px] border border-theme-surface/80 bg-theme-surface/90 p-5";
const pill = "inline-flex items-center rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-semibold text-theme-body";
const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-theme-primary px-4 py-2.5 text-sm font-semibold text-theme-ink hover:bg-theme-primary-hover disabled:opacity-50";
const newAppointmentHref = "/modules/patient/online-registration/new";
type Range = "week" | "year";
type Bucket = { label: string; start: string; end: string; count: number };
type Panel = { kind: "detail"; id: string };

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
function dateLabel(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
}
function statusStyle(status: string) {
  if (status === "CONFIRMED" || status === "COMPLETED") return "bg-emerald-100 text-emerald-800";
  if (status === "BOOKED") return "bg-theme-accent-soft text-theme-ink";
  return "bg-theme-surface-tint text-theme-body";
}
function Status({ value }: { value: string }) {
  return <span className={"inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold " + statusStyle(value)}>{titleCase(value)}</span>;
}
function MiniBars({ buckets, selected }: { buckets: Bucket[]; selected: boolean }) {
  const max = Math.max(1, ...buckets.map(b => b.count));
  if (!selected) return <div className="mt-4 flex h-11 items-end gap-1" aria-hidden="true">
    {buckets.map(b => <span key={b.start} className="relative flex flex-1 justify-center" style={{ height: Math.max(12, b.count / max * 100) + "%" }}>
      <i className="w-px bg-theme-primary/35" />
      <i className="absolute top-0 size-2 rounded-full bg-theme-primary/70" />
    </span>)}
  </div>;
  return <div className="mt-4 flex h-11 items-end gap-1" aria-hidden="true">
    {buckets.map(b => <i key={b.start} className={selected ? "flex-1 rounded-t-md bg-white/45" : "flex-1 rounded-t-md bg-theme-primary/50"} style={{ height: Math.max(4, b.count / max * 100) + "%" }} />)}
  </div>;
}

const bookingsHref = "/modules/patient/online-registration/bookings";

export function AppointmentsWorkspace({ canBook, canConfirm, listOnly = false, initialFilter = "all", initialSlice = null }: {
  canBook: boolean; canConfirm: boolean; listOnly?: boolean; initialFilter?: string; initialSlice?: { start: string; end: string } | null;
}) {
  const { snapshot, viewer, status, runAction, busy, showToast } = useLifecare();
  const router = useRouter();
  const [now, setNow] = useState(snapshot.generatedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toISOString()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = now.slice(0, 10);
  const [range, setRange] = useState<Range>("year");
  const [activeBucket, setActiveBucket] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [filter, setFilter] = useState(initialFilter);
  const [slice, setSlice] = useState<{ start: string; end: string } | null>(initialSlice);
  const [page, setPage] = useState(0);
  const listRef = useRef<HTMLElement>(null);
  const appointments = snapshot.state.Appointment;
  const buckets: Bucket[] = Array.from({ length: range === "year" ? 12 : 7 }, (_, i) => {
    const start = range === "year" ? month(today, i - 11) : shift(today, i - 6);
    const end = range === "year" ? month(start, 1) : shift(start, 1);
    return {
      start, end,
      label: dateLabel(start, range === "year" ? { month: "short" } : { weekday: "short" }),
      count: appointments.filter(a => a.scheduledAt.slice(0, 10) >= start && a.scheduledAt.slice(0, 10) < end).length,
    };
  });
  const first = buckets[0].start;
  const end = buckets[buckets.length - 1].end;
  const inRange = appointments.filter(a => a.scheduledAt.slice(0, 10) >= first && a.scheduledAt.slice(0, 10) < end);
  const booked = inRange.filter(a => a.status === "BOOKED").length;
  const confirmed = inRange.filter(a => a.status === "CONFIRMED").length;
  const peak = Math.max(1, ...buckets.map(b => b.count));
  const tasks = [...appointments].filter(a => a.status === "BOOKED").sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const upcoming = [...appointments].filter(a => a.scheduledAt >= now && ["BOOKED", "CONFIRMED"].includes(a.status)).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];
  const next = upcoming ?? [...appointments].sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))[0];
  const statuses = [...new Set(appointments.map(a => a.status))].sort();
  const rows = [...appointments].filter(a =>
    (filter === "all" || a.status === filter) &&
    (!slice || (a.scheduledAt.slice(0, 10) >= slice.start && a.scheduledAt.slice(0, 10) < slice.end))
  ).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const current = Math.min(page, pages - 1);
  const selected = panel?.kind === "detail" ? appointments.find(a => a.id === panel.id) : undefined;

  function showList(nextFilter = "all", nextSlice: typeof slice = null) {
    if (!listOnly) {
      const params = new URLSearchParams({ status: nextFilter });
      if (nextSlice) { params.set("start", nextSlice.start); params.set("end", nextSlice.end); }
      router.push(bookingsHref + "?" + params.toString());
      return;
    }
    setFilter(nextFilter);
    setSlice(nextSlice);
    setPage(0);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function confirm(id: string) {
    const result = await runAction({ type: "confirm_appointment", appointmentId: id });
    showToast({ ok: result.ok, message: result.message });
  }

  const patientFor = (a: Appointment) =>
    (a.patientId ? snapshot.state.Patient.find(p => p.id === a.patientId) : undefined)
    ?? snapshot.state.Patient.find(p => p.phone === a.phone);
  const patient = next ? patientFor(next) : undefined;
  const lastVisit = patient ? [...snapshot.state.Visit].filter(v => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))[0] : undefined;
  const age = patient?.dateOfBirth ? (() => {
    const birth = patient.dateOfBirth.slice(0, 10);
    const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - (today.slice(5) < birth.slice(5) ? 1 : 0);
    return years >= 0 ? years : null;
  })() : null;
  const displayName = /^(Dr\.?|Prof\.?)\s/i.test(viewer.name) ? viewer.name.split(" ").slice(0, 2).join(" ") : viewer.name.split(" ")[0];
  const selectedBucket = buckets.find(b => b.start === activeBucket) ?? [...buckets].reverse().find(b => b.count > 0) ?? buckets[buckets.length - 1];
  const confirmedPercent = inRange.length ? Math.round(confirmed / inRange.length * 100) : 0;
  const vivid = "color-mix(in srgb, var(--theme-primary-hover) 78%, var(--theme-ink))";

  return <div className={listOnly ? "grid gap-4 text-theme-ink" : "grid gap-4 text-theme-ink lg:grid-cols-[minmax(0,1fr)_minmax(185px,25%)] " + (rows.length ? "items-stretch" : "items-start")}>
      <div className="grid min-w-0 content-start gap-4">
    {!listOnly && <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-[clamp(26px,3vw,38px)] font-bold tracking-tight">Welcome back, {displayName}</h1>
        <p className="mt-1 text-sm text-theme-muted">Your appointment activity at a glance.</p></div>
      {canBook && <Link href={newAppointmentHref} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-white" style={{ background: vivid }}><Plus size={16} /> New appointment</Link>}
    </header>}
        {!listOnly && <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Total appointments", value: inRange.length, status: "all" },
              { label: "Awaiting confirmation", value: booked, status: "BOOKED" },
              { label: "Confirmed", value: confirmed, status: "CONFIRMED" },
            ].map((m, i) => <section key={m.status}
              className="min-w-0 overflow-hidden rounded-[20px] border border-theme-surface/80 p-4"
              style={{ background: i === 1 ? vivid : "color-mix(in srgb, var(--theme-surface) 88%, transparent)", color: i === 1 ? "white" : undefined }}>
              <div className="flex flex-wrap items-center justify-between gap-1">
                <h2 className="text-xs font-semibold">{m.label}</h2>
                <button type="button" onClick={() => showList(m.status, { start: first, end })}
                  className={i === 1 ? "rounded-full bg-white/20 px-2 py-1 text-[10px] font-semibold" : "rounded-full bg-theme-surface-tint px-2 py-1 text-[10px] font-semibold"}>View report</button>
              </div>
              <strong className="mt-3 block text-[30px] leading-none tracking-tight">{m.value.toLocaleString("en")}</strong>
              <p className="mt-1 text-[11px] opacity-75">{range === "year" ? "Last 12 months" : "Last 7 days"}</p>
              {i < 2 ? <MiniBars buckets={buckets.map(b => ({
                ...b, count: m.status === "all" ? b.count : appointments.filter(a => a.status === m.status && a.scheduledAt.slice(0, 10) >= b.start && a.scheduledAt.slice(0, 10) < b.end).length
              }))} selected={i === 1} /> : <div className="mt-4 flex h-11 overflow-hidden rounded-xl bg-theme-surface-tint text-[11px] font-bold">
                <span className="grid place-items-center overflow-hidden text-white" style={{ width: confirmedPercent + "%", background: vivid }}>{confirmedPercent > 12 ? confirmedPercent + "%" : ""}</span>
                <span className="grid flex-1 place-items-center text-theme-body">{100 - confirmedPercent}%</span>
              </div>}
            </section>)}
          </div>
          <section className={card}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h2 className="text-lg font-bold tracking-tight">Appointments</h2>
                <p className="mt-1 text-xs text-theme-muted">{dateLabel(first, { month: "short", day: "numeric", year: "numeric" })} – {dateLabel(shift(end, -1), { month: "short", day: "numeric", year: "numeric" })}</p></div>
              <label className={pill}>Select range
                <select aria-label="Activity range" value={range} onChange={e => { setRange(e.target.value as Range); setActiveBucket(null); }} className="cursor-pointer bg-transparent pl-2 outline-none">
                  <option value="year">12 months</option><option value="week">7 days</option>
                </select><ChevronDown size={13} />
              </label>
            </div>
            <div className="mt-6 flex gap-2">
              <div className="flex h-[200px] flex-col justify-between text-right text-[10px] text-theme-muted">
                {Array.from({ length: 5 }, (_, i) => <span key={i}>{Math.round(peak * (4 - i) / 4)}</span>)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="grid h-[200px] gap-1" style={{ gridTemplateColumns: "repeat(" + buckets.length + ", minmax(0, 1fr))" }}>
                  {buckets.map(b => <button key={b.start} type="button" onClick={() => setActiveBucket(b.start)}
                    aria-pressed={selectedBucket.start === b.start} aria-label={b.label + ": " + b.count + " appointments"}
                    className="flex flex-col items-center justify-end gap-1 rounded-lg hover:bg-theme-surface-tint/60">
                    {Array.from({ length: 10 }, (_, i) => <i key={i} className="aspect-square w-[80%] max-w-[15px] rounded-full"
                      style={{ background: i >= 10 - Math.ceil(b.count / peak * 10)
                        ? selectedBucket.start === b.start ? vivid : "color-mix(in srgb, var(--theme-primary) 27%, var(--theme-surface))"
                        : "transparent" }} />)}
                  </button>)}
                </div>
                <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: "repeat(" + buckets.length + ", minmax(0, 1fr))" }}>
                  {buckets.map(b => <span key={b.start} className="text-center text-[10px] text-theme-muted">{b.label}</span>)}
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <button type="button" onClick={() => showList("all", selectedBucket)} className={pill}>View {selectedBucket.label} report <ChevronRight size={13} className="ml-1" /></button>
            </div>
          </section>
        </>}
      <section ref={listRef} className={card + " scroll-mt-32"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {listOnly && <Link href="/modules/patient/online-registration" className="text-xs font-semibold text-theme-body">Appointment overview</Link>}
            <h2 className="text-lg font-bold">Appointment list</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {slice && <button type="button" className={pill} onClick={() => { setSlice(null); setPage(0); }}>Clear date filter <X size={13} className="ml-1" /></button>}
            {canBook && <Link href={newAppointmentHref} className={primary + " !py-2 !text-xs"}><Plus size={14} /> New appointment</Link>}
          </div>
        </div>
        <div className="my-4 flex flex-wrap gap-1.5" role="group" aria-label="Appointment status">
          {[["all", "All statuses"], ...[...new Set(["BOOKED", "COMPLETED", "CONFIRMED", "WAITING", ...statuses, ...(filter !== "all" ? [filter] : [])])].map(s => [s, titleCase(s)])].map(([value, label]) =>
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setFilter(value); setPage(0); }}
              className={filter === value ? "rounded-full bg-theme-primary px-3 py-1.5 text-xs font-semibold text-theme-ink" : "rounded-full px-3 py-1.5 text-xs font-medium text-theme-body hover:bg-theme-surface-tint"}>{label}</button>
          )}
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs">
          <thead className="text-theme-muted"><tr>{["Patient", "Department", "Scheduled (UTC)", "Status", ""].map((h, i) => <th key={i} className="border-b border-theme-border px-2 py-2">{h}</th>)}</tr></thead>
          <tbody>{rows.slice(current * 8, current * 8 + 8).map(a => {
            const linked = patientFor(a);
            return <tr key={a.id} className="border-b border-theme-border">
            <td className="px-2 py-3 font-semibold">
              {linked ? <Link href={`/dashboard/patients/${encodeURIComponent(linked.id)}`} className="hover:underline">{a.patientName}</Link> : a.patientName}
            </td><td className="px-2 py-3">{a.department}</td>
            <td className="px-2 py-3">{formatDateTime(a.scheduledAt)}</td><td className="px-2 py-3"><Status value={a.status} /></td>
            <td className="px-2 py-3"><button type="button" onClick={() => setPanel({ kind: "detail", id: a.id })} className="font-semibold text-theme-body underline underline-offset-2">Details</button></td>
          </tr>;
          })}</tbody>
        </table></div>
        {!rows.length && <p className="py-8 text-center text-sm text-theme-muted">No matching appointments.</p>}
        <div className="mt-4 flex items-center justify-between text-xs text-theme-muted">
          <span>{rows.length} appointments</span><div className="flex items-center gap-2">
            <button type="button" disabled={!current} aria-label="Previous page" onClick={() => setPage(current - 1)} className={pill + " disabled:opacity-40"}><ChevronLeft size={15} /></button>
            {current + 1} / {pages}
            <button type="button" disabled={current + 1 >= pages} aria-label="Next page" onClick={() => setPage(current + 1)} className={pill + " disabled:opacity-40"}><ChevronRight size={15} /></button>
          </div>
        </div>
      </section>
      </div>
      {!listOnly && <aside className="flex min-w-0 flex-col gap-3">
        <section className={card}>
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">Booking tasks</h2>
            <button type="button" onClick={() => showList("BOOKED")} className={pill}>View all</button></div>
          <div className="mt-3 grid gap-2">{tasks.slice(0, 2).map(a => <div key={a.id} className="rounded-xl bg-theme-surface-tint/70 p-3">
            <button type="button" onClick={() => setPanel({ kind: "detail", id: a.id })} className="text-left text-sm font-semibold">{a.patientName}</button>
            <p className="mt-1 text-[11px] text-theme-muted">{formatDateTime(a.scheduledAt)}</p>
            {canConfirm && <button type="button" disabled={busy} onClick={() => void confirm(a.id)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-theme-body disabled:opacity-50"><Check size={14} /> Confirm</button>}
          </div>)}</div>
          {!tasks.length && <p className="mt-3 text-sm text-theme-muted">No bookings awaiting confirmation.</p>}
        </section>
        <section className={card}>
          <h2 className="font-bold">{upcoming ? "Next patient details" : "Latest patient details"}</h2>
          {next ? <>
            <div className="mt-4 flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-theme-surface-tint"><UserRound size={21} /></span>
              <div className="min-w-0">
                {patient ? <Link href={`/dashboard/patients/${encodeURIComponent(patient.id)}`} className="text-sm font-semibold hover:underline">{next.patientName}</Link> : <strong className="text-sm">{next.patientName}</strong>}
                <p className="text-xs text-theme-muted">{next.department}</p>
              </div></div>
            <div className="mt-3"><Status value={next.status} /></div>
            <dl className="mt-4 grid gap-2 rounded-xl bg-theme-surface-tint/70 p-3 text-xs">
              {[["Patient ID", patient?.mrn ?? "—"], ["Gender", patient?.gender ?? "—"], ["Age", age === null ? "—" : String(age)], ["Scheduled", formatDateTime(next.scheduledAt)], ["Last visit", lastVisit ? dateLabel(lastVisit.arrivedAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" }) : "—"]].map(([label, value]) =>
                <div key={label} className="flex justify-between gap-2"><dt className="text-theme-muted">{label}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setPanel({ kind: "detail", id: next.id })} className={pill}><Clock size={13} className="mr-1" /> View details</button>
              {patient && <Link href={`/dashboard/patients/${encodeURIComponent(patient.id)}`} className={pill}>Patient record <ArrowUpRight size={13} className="ml-1" /></Link>}
            </div>
          </> : <p className="mt-3 text-sm text-theme-muted">No upcoming appointments.</p>}
        </section>
        {canBook && <Link href={newAppointmentHref} className={"relative isolate flex min-h-[145px] flex-col items-start justify-end overflow-hidden rounded-[20px] p-4 text-left text-white " + (rows.length ? "flex-1" : "")}>
          <Image src="/images/production-microscope.jpg" alt="" fill sizes="250px" className="-z-20 object-cover" />
          <span className="absolute inset-0 -z-10" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--theme-primary-hover) 85%, transparent), #10283dcc)" }} />
          <span className="inline-flex rounded-full border border-white/50 px-2 py-1 text-[10px]">Appointments</span>
          <span className="mt-5 flex items-end justify-between gap-2 text-base font-bold">Book an appointment <ArrowUpRight size={19} /></span>
        </Link>}
        <div className="mt-auto flex items-center gap-2 px-2 text-xs text-theme-muted"><i className={"size-2 rounded-full " + (status === "live" ? "bg-emerald-500" : "bg-amber-500")} />{status === "live" ? "Live updates" : "Reconnecting"}</div>
      </aside>}
    {panel && <AppointmentDialog selected={selected} canConfirm={canConfirm} onClose={() => setPanel(null)} onConfirm={confirm} />}
  </div>;
}

function AppointmentDialog({ selected, canConfirm, onClose, onConfirm }: {
  selected?: Appointment; canConfirm: boolean; onClose: () => void; onConfirm: (id: string) => Promise<void>;
}) {
  const { snapshot, busy } = useLifecare();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);
  const linkedPatient = selected
    ? (selected.patientId ? snapshot.state.Patient.find(p => p.id === selected.patientId) : undefined)
      ?? snapshot.state.Patient.find(p => p.phone === selected.phone)
    : undefined;
  return <dialog ref={ref} onCancel={onClose} aria-labelledby="appointment-dialog-title"
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[440px] overflow-y-auto border-0 bg-theme-surface p-6 text-theme-ink shadow-2xl backdrop:bg-black/30">
    <div className="flex items-center justify-between gap-3">
      <h2 id="appointment-dialog-title" className="text-xl font-bold">Appointment details</h2>
      <button type="button" aria-label="Close panel" onClick={onClose} className="rounded-full bg-theme-surface-tint p-2"><X size={19} /></button>
    </div>
    {selected ? <div className="mt-6 grid gap-5">
      <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-full bg-theme-surface-tint"><UserRound size={24} /></span>
        <div>
          {linkedPatient ? <Link href={`/dashboard/patients/${encodeURIComponent(linkedPatient.id)}`} className="font-bold hover:underline">{selected.patientName}</Link> : <h3 className="font-bold">{selected.patientName}</h3>}
          <div className="mt-1"><Status value={selected.status} /></div>
        </div></div>
      <dl className="grid gap-3 rounded-2xl bg-theme-surface-tint p-4 text-sm">
        {[["Department", selected.department], ["Scheduled", formatDateTime(selected.scheduledAt)], ["Channel", titleCase(selected.channel)], ["Phone", selected.phone], ...(linkedPatient ? [["MRN", linkedPatient.mrn]] : [])].map(([label, value]) =>
          <div key={label} className="flex justify-between gap-3"><dt className="text-theme-muted">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}
      </dl>
      {selected.notes && <p className="rounded-2xl bg-theme-surface-tint/60 p-3 text-xs"><strong>Notes:</strong> {selected.notes}</p>}
      {linkedPatient && (
        <Link href={`/dashboard/patients/${encodeURIComponent(linkedPatient.id)}`} className="inline-flex items-center justify-center gap-2 rounded-full border border-theme-border-strong px-4 py-2.5 text-xs font-semibold text-theme-body hover:bg-theme-surface-tint">
          Open full patient record <ArrowUpRight size={14} />
        </Link>
      )}
      {canConfirm && selected.status === "BOOKED" && <button type="button" disabled={busy} onClick={() => void onConfirm(selected.id)} className={primary}><CalendarDays size={17} /> Confirm appointment</button>}
    </div> : <p className="mt-6 text-sm text-theme-muted">This appointment is no longer available.</p>}
  </dialog>;
}
