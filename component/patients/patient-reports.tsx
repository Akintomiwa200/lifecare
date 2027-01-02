"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, FileText, Printer, Search, Stethoscope, UserRound } from "lucide-react";
import { useLifecare } from "@/component/shared/live-provider";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { patientFullName, patientHref } from "./patient-utils";
import { PatientPageHeading } from "./patient-page-heading";
import { ClinicalVitalSigns } from "./clinical-vital-signs";
import { card, inputClass, secondaryBtn } from "./ui";

type Report = {
  id: string;
  kind: "Clinical note" | "Lab result" | "Radiology result" | "Other result";
  title: string;
  date: string;
  author: string;
  visitId: string;
  fields: { label: string; value: string }[];
  section: "records" | "orders";
};

export function PatientReports({ patientId, initialNote }: { patientId: string; initialNote?: string }) {
  const { snapshot } = useLifecare();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [selectedId, setSelectedId] = useState(initialNote ? "note-" + initialNote : "");
  const patient = snapshot.state.Patient.find(p => p.id === patientId);
  if (!patient) return null;
  const visits = snapshot.state.Visit.filter(v => v.patientId === patientId);
  const reports: Report[] = [
    ...snapshot.state.ClinicalRecord.filter(n => n.patientId === patientId).map(n => ({
      id: "note-" + n.id, kind: "Clinical note" as const, title: n.diagnosis, date: n.recordedAt,
      author: n.author, visitId: n.visitId, section: "records" as const,
      fields: [
        { label: "Note type", value: titleCase(n.recordType) },
        { label: "Diagnosis / assessment", value: n.diagnosis },
        { label: "Vitals", value: n.vitals || "Not recorded" },
        { label: "Treatment plan", value: n.treatmentPlan || "Not recorded" },
      ],
    })),
    ...snapshot.state.ClinicalOrder.filter(o => o.patientId === patientId && o.result).map(o => ({
      id: "order-" + o.id,
      kind: (/lab/i.test(o.orderType) ? "Lab result" : /radio/i.test(o.orderType) ? "Radiology result" : "Other result") as Report["kind"],
      title: o.name, date: o.createdAt, author: o.orderedBy, visitId: o.visitId, section: "orders" as const,
      fields: [
        { label: "Order type", value: titleCase(o.orderType) },
        { label: "Priority", value: titleCase(o.priority) },
        { label: "Status", value: titleCase(o.status) },
        { label: "Result / dispense note", value: o.result || "Not recorded" },
      ],
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const kinds = [...new Set(reports.map(r => r.kind))];
  const filtered = reports.filter(r => (kind === "all" || r.kind === kind)
    && [r.title, r.author, r.kind, ...r.fields.map(f => f.value)].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const selected = filtered.find(r => r.id === selectedId) ?? filtered[0];
  const visit = visits.find(v => v.id === selected?.visitId);
  return <div className="grid gap-4">
    <style>{`@media print {
      body * { visibility: hidden !important; }
      #patient-report-print, #patient-report-print * { visibility: visible !important; }
      #patient-report-print { position: absolute !important; left: 0; top: 0; width: 100%; background: white !important; color: black !important; border: 0 !important; }
    }`}</style>
    <PatientPageHeading patient={patient} title="Patient reports" description="Review and print clinical notes and resulted orders." icon={<FileText size={24} />}
      action={<button type="button" disabled={!selected} onClick={() => window.print()} className={secondaryBtn}><Printer size={15} /> Print report</button>} />
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(230px,0.85fr)_minmax(0,1.8fr)]">
      <section className={card + " overflow-hidden"}>
        <div className="border-b border-theme-border p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">Report library</h2>
            <span className="rounded-full bg-theme-surface-tint px-2.5 py-1 text-xs font-semibold">{filtered.length}</span>
          </div>
          <div className="mt-4 grid gap-2">
            <label className="relative"><Search size={15} className="absolute left-3 top-3 text-theme-muted" />
              <input aria-label="Search reports" placeholder="Search reports" value={search} onChange={e => setSearch(e.target.value)} className={inputClass + " pl-9"} /></label>
            <select aria-label="Report type" value={kind} onChange={e => setKind(e.target.value)} className={inputClass}>
              <option value="all">All report types</option>{kinds.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
        </div>
        <div className="max-h-[620px] overflow-y-auto p-2">
          {filtered.map(r => <button key={r.id} type="button" aria-pressed={selected?.id === r.id} onClick={() => setSelectedId(r.id)}
            className={"mb-1 block w-full rounded-xl px-3 py-3 text-left transition " + (selected?.id === r.id ? "bg-theme-accent-soft" : "hover:bg-theme-surface-tint")}>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-theme-body"><FileText size={14} /> {r.kind}</span>
            <strong className="mt-1.5 block text-sm">{r.title}</strong><span className="mt-1 block text-[11px] text-theme-muted">{formatDateTime(r.date)}</span>
          </button>)}
          {!filtered.length && <p className="p-4 text-sm text-theme-muted">No matching reports.</p>}
        </div>
      </section>
      {selected ? <section className={card + " min-w-0 overflow-hidden"}>
        <article id="patient-report-print">
          <div className="border-b border-theme-border bg-theme-surface-tint/60 p-5 sm:p-6">
            <span className="rounded-full bg-theme-accent-soft px-3 py-1 text-xs font-semibold">{selected.kind === "Clinical note" ? selected.fields.find(f => f.label === "Note type")?.value ?? selected.kind : selected.kind}</span>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-theme-muted">{selected.kind === "Clinical note" ? "Diagnosis / assessment" : "Report title"}</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{selected.title}</h2>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2"><UserRound size={16} className="mt-0.5 shrink-0 text-theme-muted" /><div><p className="text-xs text-theme-muted">Patient</p><strong>{patientFullName(patient)}</strong><p className="text-xs text-theme-muted">{patient.mrn}</p></div></div>
              <div className="flex items-start gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0 text-theme-muted" /><div><p className="text-xs text-theme-muted">{selected.section === "orders" ? "Order date" : "Recorded"}</p><strong>{formatDateTime(selected.date)}</strong></div></div>
              <div className="flex items-start gap-2"><UserRound size={16} className="mt-0.5 shrink-0 text-theme-muted" /><div><p className="text-xs text-theme-muted">Author / ordered by</p><strong>{selected.author}</strong></div></div>
              <div className="flex items-start gap-2"><Stethoscope size={16} className="mt-0.5 shrink-0 text-theme-muted" /><div><p className="text-xs text-theme-muted">Encounter</p><strong>{visit ? visit.visitNumber + " · " + visit.department : selected.visitId}</strong></div></div>
            </div>
          </div>
          <div className="grid gap-5 p-5 sm:p-6">
            {selected.fields.filter(f => selected.kind !== "Clinical note" || !["Note type", "Diagnosis / assessment"].includes(f.label)).map(f => <div key={f.label}>
              <h3 className="text-sm font-bold">{f.label === "Vitals" ? "Vital signs" : f.label}</h3>
              <div className="mt-2">{f.label === "Vitals" && f.value !== "Not recorded" ? <ClinicalVitalSigns value={f.value} /> : <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-theme-body">{f.value}</p>}</div>
            </div>)}
          </div>
        </article>
        <div className="border-t border-theme-border px-5 py-4"><Link href={patientHref(patientId, selected.section)} className={secondaryBtn}>Open source page</Link></div>
      </section> : <section className={card + " p-6 text-sm text-theme-muted"}>Select a report to view its details.</section>}
    </div>
  </div>;
}
