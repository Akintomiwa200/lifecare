"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Activity, ChevronLeft, ChevronRight, Download, FileText, HeartPulse, Pencil, Phone, Plus, Search, Thermometer, UserRound, X } from "lucide-react";
import type { ClinicalRecord, Patient, Visit } from "@/lib/domain/types";
import { formatDate, formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "../shared/live-provider";
import { PatientHeartIllustration } from "./patient-heart-illustration";

const card = "min-w-0 rounded-[22px] border border-theme-surface/80 bg-theme-surface/90 p-4 sm:p-5";
const button = "inline-flex items-center justify-center gap-2 rounded-xl border border-theme-border-strong bg-theme-surface px-3 py-2 text-xs font-semibold text-theme-body hover:bg-theme-surface-tint";
const field = "w-full rounded-xl border border-theme-border-strong bg-theme-surface px-3 py-2 text-sm text-theme-ink";
const sections = ["Visits", "Clinical notes", "Orders", "Appointments"] as const;
type Section = typeof sections[number];
const systems = ["Heart status", "Vital signs", "Visit history"] as const;

function ageOf(dob: string | null, today: string) {
  if (!dob) return null;
  const age = Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5, 10) ? 1 : 0);
  return Number.isFinite(age) && age >= 0 ? age : null;
}
function measurement(records: ClinicalRecord[], pattern: RegExp) {
  for (const record of records) {
    const match = record.vitals?.match(pattern);
    if (match) return { value: match[1].trim(), date: record.recordedAt };
  }
  return null;
}
function NoteDialog({ patient, visits, onClose }: { patient: Patient; visits: Visit[]; onClose: () => void }) {
  const { viewer, runAction, busy, showToast } = useLifecare();
  const dialog = useRef<HTMLDialogElement>(null);
  const [visitId, setVisitId] = useState(visits[0]?.id ?? "");
  const [type, setType] = useState("PROGRESS_NOTE");
  const [diagnosis, setDiagnosis] = useState("");
  const [vitals, setVitals] = useState("");
  const [plan, setPlan] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = await runAction({ type: "add_emr_note", patientId: patient.id, visitId, author: viewer.name, recordType: type, diagnosis: diagnosis.trim(), vitals, treatmentPlan: plan });
    if (!result.ok) { setError(result.message); return; }
    showToast({ ok: true, message: result.message });
    onClose();
  }
  return <dialog ref={dialog} onCancel={onClose} aria-labelledby="note-title" className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[440px] border-0 bg-theme-surface p-6 text-theme-ink shadow-xl backdrop:bg-black/30">
    <div className="flex items-center justify-between"><h2 id="note-title" className="text-xl font-bold">Add clinical note</h2><button type="button" onClick={onClose} aria-label="Close note" className={button}><X size={16} /></button></div>
    <p className="mt-2 text-sm text-theme-muted">{patient.firstName} {patient.lastName}</p>
    {visits.length ? <form onSubmit={e => void submit(e)} className="mt-5 grid gap-4">
      <label className="grid gap-1 text-sm font-semibold">Visit<select required value={visitId} onChange={e => setVisitId(e.target.value)} className={field}>
        {visits.map(v => <option key={v.id} value={v.id}>{v.visitNumber} · {formatDate(v.arrivedAt)}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm font-semibold">Note type<select value={type} onChange={e => setType(e.target.value)} className={field}>
        {["PROGRESS_NOTE", "CONSULTATION", "DISCHARGE_SUMMARY", "TRIAGE_NOTE"].map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm font-semibold">Diagnosis / assessment<textarea required value={diagnosis} onChange={e => setDiagnosis(e.target.value)} className={field} rows={3} /></label>
      <label className="grid gap-1 text-sm font-semibold">Recorded vitals<textarea value={vitals} onChange={e => setVitals(e.target.value)} className={field} rows={2} /></label>
      <label className="grid gap-1 text-sm font-semibold">Treatment plan<textarea value={plan} onChange={e => setPlan(e.target.value)} className={field} rows={3} /></label>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <button disabled={busy} className={button + " bg-theme-primary"}>{busy ? "Saving…" : "Save note"}</button>
    </form> : <p className="mt-5 text-sm text-theme-muted">A visit is required before adding a clinical note.</p>}
  </dialog>;
}

export function PatientRecordWorkspace({ canAddNote, patientId, compact = false, onEdit, onNotes }: {
  canAddNote: boolean; patientId?: string; compact?: boolean; onEdit?: () => void; onNotes?: () => void;
}) {
  const { snapshot, status } = useLifecare();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [picker, setPicker] = useState(false);
  const [search, setSearch] = useState("");
  const [system, setSystem] = useState(0);
  const [section, setSection] = useState<Section>("Visits");
  const [noteOpen, setNoteOpen] = useState(false);
  const detailsRef = useRef<HTMLElement>(null);
  const patients = [...snapshot.state.Patient].sort((a, b) => a.lastName.localeCompare(b.lastName));
  const latestNote = [...snapshot.state.ClinicalRecord].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
  const selectedPatient = patientId ? patients.find(p => p.id === patientId) : patients.find(p => p.id === params.get("patient")) ?? patients.find(p => p.id === latestNote?.patientId) ?? patients[0];
  if (!selectedPatient) return <section className={card}><h1 className="text-xl font-bold">Patient records</h1><p className="mt-2 text-sm text-theme-muted">No patient records are available in this workspace.</p></section>;
  const patient: Patient = selectedPatient;
  const today = snapshot.generatedAt.slice(0, 10);
  const age = ageOf(patient.dateOfBirth, today);
  const visits = snapshot.state.Visit.filter(v => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt));
  const notes = snapshot.state.ClinicalRecord.filter(n => n.patientId === patient.id).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  const orders = snapshot.state.ClinicalOrder.filter(o => o.patientId === patient.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const appointments = snapshot.state.Appointment.filter(a => a.patientId === patient.id).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  const diagnoses = [...new Set(notes.map(n => n.diagnosis).filter(Boolean))];
  const vitals = [
    { label: "Heart rate", reading: measurement(notes, /(?:\bHR|heart\s*rate)\s*[:=]?\s*(\d+(?:\.\d+)?\s*bpm)/i) },
    { label: "Blood pressure", reading: measurement(notes, /(?:\bBP|blood\s*pressure)\s*[:=]?\s*(\d+\s*\/\s*\d+\s*(?:mmHg)?)/i) },
    { label: "Temperature", reading: measurement(notes, /(?:temp(?:erature)?)\s*[:=]?\s*(\d+(?:\.\d+)?\s*°?\s*[CF])/i) },
    { label: "Oxygen saturation", reading: measurement(notes, /(?:SpO2|oxygen\s*saturation)\s*[:=]?\s*(\d+(?:\.\d+)?\s*%)/i) },
  ];
  const sugar = measurement(notes, /(?:blood\s*sugar|glucose)\s*[:=]?\s*(\d+(?:\.\d+)?\s*(?:mg\/dL|mmol\/L)?)/i);
  function choose(id: string) {
    router.replace(pathname + "?patient=" + encodeURIComponent(id), { scroll: false });
    setPicker(false); setSearch(""); setSystem(0); setSection("Visits");
  }
  function download() {
    const lines = [
      "Patient record", patient.firstName + " " + patient.lastName, "MRN: " + patient.mrn,
      "Date of birth: " + (patient.dateOfBirth ? formatDate(patient.dateOfBirth) : "Not recorded"),
      "Gender: " + patient.gender, "Phone: " + patient.phone, "Status: " + patient.status,
      "Insurance: " + (patient.insuranceProvider ?? "Not recorded"), "", "Visits",
      ...visits.map(v => [v.visitNumber, formatDateTime(v.arrivedAt), v.department, v.status].join(" · ")),
      "", "Clinical notes", ...notes.map(n => [formatDateTime(n.recordedAt), n.recordType, n.author, n.diagnosis, n.vitals, n.treatmentPlan].filter(Boolean).join("\n")),
      "", "Orders", ...orders.map(o => [o.name, o.orderType, o.status, o.result].filter(Boolean).join(" · ")),
      "", "Appointments", ...appointments.map(a => [formatDateTime(a.scheduledAt), a.department, a.status].join(" · ")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "patient-record-" + patient.mrn.replace(/[^a-z0-9_-]/gi, "_") + ".txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function goToNotes() {
    setSection("Clinical notes");
    detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const matching = patients.filter(p => (p.firstName + " " + p.lastName + " " + p.mrn).toLowerCase().includes(search.toLowerCase().trim()));
  return <div className="grid gap-4 text-theme-ink">
    <section className={card + " relative"}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-theme-accent-soft text-theme-body"><UserRound size={30} /></span>
          <div className="min-w-0"><h1 className="text-xl font-bold tracking-tight">{patient.firstName} {patient.lastName}</h1>
            <p className="mt-1 text-xs text-theme-muted">{patient.gender} · {patient.dateOfBirth ? formatDate(patient.dateOfBirth) : "DOB not recorded"}{age !== null ? " (" + age + " years)" : ""}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {patient.phone && <a href={"tel:" + patient.phone} className={button} aria-label="Call patient"><Phone size={14} /></a>}
              {(!compact || onNotes) && <button type="button" onClick={onNotes ?? goToNotes} className={button} aria-label="Clinical notes"><FileText size={14} /></button>}
              <button type="button" onClick={download} className={button}><Download size={14} /> Download record</button>
              {onEdit && <button type="button" onClick={onEdit} className={button} aria-label="Edit patient details"><Pencil size={14} /></button>}
            </div>
          </div>
        </div>
        <div><h2 className="text-sm font-semibold">Recorded diagnoses</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{diagnoses.length ? diagnoses.map(d => <span key={d} className="rounded-lg bg-theme-surface-tint px-2.5 py-1.5 text-xs text-theme-body">{d}</span>) : <span className="text-xs text-theme-muted">No diagnoses available.</span>}</div>
        </div>
      </div>
      {!compact && <div className="mt-4">
        <button type="button" className={button} aria-expanded={picker} onClick={() => setPicker(v => !v)}><Search size={14} /> Change patient</button>
        <span className="ml-3 text-xs text-theme-muted">MRN {patient.mrn}</span>
      </div>}
      {!compact && picker && <div className="absolute left-4 top-full z-20 mt-1 w-[min(360px,90%)] rounded-2xl border border-theme-border-strong bg-theme-surface p-3 shadow-lg">
        <input autoFocus aria-label="Search patients" placeholder="Search name or MRN" value={search} onChange={e => setSearch(e.target.value)} className={field} />
        <div className="mt-2 max-h-60 overflow-y-auto">{matching.map(p => <button key={p.id} type="button" onClick={() => choose(p.id)} className="flex w-full justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-theme-surface-tint">
          <span>{p.firstName} {p.lastName}</span><small className="text-theme-muted">{p.mrn}</small>
        </button>)}{!matching.length && <p className="p-2 text-xs text-theme-muted">No matching patients.</p>}</div>
      </div>}
    </section>
    {!compact && <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(210px,1fr)]">
      <section className={card}>
        <div className="flex items-center justify-between gap-2"><h2 className="font-bold">{systems[system]}</h2>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous overview" onClick={() => setSystem((system + systems.length - 1) % systems.length)} className={button}><ChevronLeft size={14} /></button>
            <button type="button" aria-label="Next overview" onClick={() => setSystem((system + 1) % systems.length)} className={button}><ChevronRight size={14} /></button>
          </div>
        </div>
        {system === 0 ? <div className="mt-3 grid min-h-[270px] grid-cols-[minmax(95px,1fr)_minmax(0,2.3fr)] gap-3">
          <div className="grid content-start gap-2">
            <div className="rounded-xl bg-rose-600 p-3 text-white">
              <HeartPulse size={20} /><p className="mt-2 text-xs">Heart rate</p><strong className="text-lg">{vitals[0].reading?.value ?? "—"}</strong>
              {vitals[0].reading && <p className="mt-1 text-[10px] text-white/85">{formatDateTime(vitals[0].reading.date)}</p>}
            </div>
            {vitals.slice(1).map(v => <div key={v.label} className="rounded-xl bg-theme-surface-tint p-2.5">
              <p className="text-[11px] text-theme-muted">{v.label}</p><strong className="text-sm">{v.reading?.value ?? "—"}</strong>
            </div>)}
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="h-[250px] w-full"><PatientHeartIllustration /></div>
            <span className="text-[10px] text-theme-muted">Anatomical illustration</span>
          </div>
        </div> : system === 1 ? <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {vitals.map(v => <div key={v.label} className="rounded-xl bg-theme-surface-tint p-4"><p className="text-xs text-theme-muted">{v.label}</p><strong className="mt-1 block text-lg">{v.reading?.value ?? "Not recorded"}</strong>
            {v.reading && <p className="text-[11px] text-theme-muted">{formatDateTime(v.reading.date)}</p>}</div>)}
        </div> : <div className="mt-4 grid gap-2">{visits.slice(0, 5).map(v => <div key={v.id} className="rounded-xl bg-theme-surface-tint p-3 text-sm"><strong>{v.visitNumber}</strong><p className="text-xs text-theme-muted">{v.department} · {formatDateTime(v.arrivedAt)}</p></div>)}
          {!visits.length && <p className="text-sm text-theme-muted">No visits available.</p>}</div>}
      </section>
      <div className="grid content-start gap-4">
        <section className={card}>
          <h2 className="font-bold">Blood sugar</h2>
          <div className="mx-auto my-4 grid size-28 place-items-center rounded-full border-[7px] border-amber-200 border-r-amber-500">
            <div className="text-center"><strong className="block text-xl">{sugar?.value ?? "—"}</strong><span className="text-[10px] text-theme-muted">{sugar ? formatDate(sugar.date) : "Not recorded"}</span></div>
          </div>
        </section>
        <section className={card}>
          <h2 className="font-bold">Vital signs</h2>
          <div className="mt-3 grid gap-3">{vitals.slice(1).map((v, i) => <div key={v.label} className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-theme-surface-tint text-theme-body">{i === 1 ? <Thermometer size={16} /> : <Activity size={16} />}</span>
            <div><p className="text-[11px] text-theme-muted">{v.label}</p><strong className="text-sm">{v.reading?.value ?? "Not recorded"}</strong>
              {v.reading && <p className="text-[10px] text-theme-muted">{formatDateTime(v.reading.date)}</p>}</div>
          </div>)}</div>
        </section>
      </div>
    </div>
    }
    {!compact && <section ref={detailsRef} className={card + " scroll-mt-32"}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Patient record</h2>
        {canAddNote && <button type="button" onClick={() => setNoteOpen(true)} className={button + " bg-theme-primary"}><Plus size={15} /> Add note</button>}</div>
      <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Record sections">
        {sections.map(s => <button key={s} type="button" aria-pressed={section === s} onClick={() => setSection(s)}
          className={section === s ? "rounded-full bg-theme-primary px-3 py-1.5 text-xs font-semibold" : "rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs text-theme-body"}>{s}</button>)}
      </div>
      <div className="grid gap-2 text-sm">
        {section === "Visits" && visits.map(v => <article key={v.id} className="rounded-xl bg-theme-surface-tint p-3"><strong>{v.visitNumber} · {v.department}</strong><p className="text-xs text-theme-muted">{formatDateTime(v.arrivedAt)} · {titleCase(v.status)} · {titleCase(v.visitType)}</p></article>)}
        {section === "Clinical notes" && notes.map(n => <article key={n.id} className="rounded-xl bg-theme-surface-tint p-3"><strong>{titleCase(n.recordType)} · {n.author}</strong><p className="text-xs text-theme-muted">{formatDateTime(n.recordedAt)}</p><p className="mt-2">{n.diagnosis}</p>{n.vitals && <p className="mt-1 text-theme-body">Vitals · {n.vitals}</p>}{n.treatmentPlan && <p className="mt-1 text-theme-body">Plan · {n.treatmentPlan}</p>}</article>)}
        {section === "Orders" && orders.map(o => <article key={o.id} className="rounded-xl bg-theme-surface-tint p-3"><strong>{o.name}</strong><p className="text-xs text-theme-muted">{titleCase(o.orderType)} · {titleCase(o.status)} · {formatDateTime(o.createdAt)}</p>{o.result && <p className="mt-2">{o.result}</p>}</article>)}
        {section === "Appointments" && appointments.map(a => <article key={a.id} className="rounded-xl bg-theme-surface-tint p-3"><strong>{a.department}</strong><p className="text-xs text-theme-muted">{formatDateTime(a.scheduledAt)} · {titleCase(a.status)}</p></article>)}
        {((section === "Visits" && !visits.length) || (section === "Clinical notes" && !notes.length) || (section === "Orders" && !orders.length) || (section === "Appointments" && !appointments.length)) &&
          <p className="py-5 text-sm text-theme-muted">No {section.toLowerCase()} available for this patient.</p>}
      </div>
    </section>}
    {!compact && <p className="flex items-center gap-2 text-xs text-theme-muted"><i className={"size-2 rounded-full " + (status === "live" ? "bg-emerald-500" : "bg-amber-500")} />{status === "live" ? "Live updates" : "Reconnecting"}</p>}
    {!compact && noteOpen && <NoteDialog patient={patient} visits={visits} onClose={() => setNoteOpen(false)} />}
  </div>;
}
