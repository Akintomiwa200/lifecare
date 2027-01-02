"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, FileText, HeartPulse, Search, Stethoscope } from "lucide-react";
import type { ClinicalRecord, Visit } from "@/lib/domain/types";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { patientHref } from "./patient-utils";
import { card, inputClass, secondaryBtn } from "./ui";
import { ClinicalVitalSigns } from "./clinical-vital-signs";

export function RecordExplorer({ patientId, records, visits }: { patientId: string; records: ClinicalRecord[]; visits: Visit[] }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const types = [...new Set(records.map(r => r.recordType))];
  const filtered = records.filter(r => (type === "all" || r.recordType === type)
    && [r.diagnosis, r.author, r.recordType, r.vitals, r.treatmentPlan].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const selected = filtered.find(r => r.id === selectedId) ?? filtered[0];
  const visit = visits.find(v => v.id === selected?.visitId);
  return <div className="grid items-start gap-4 lg:grid-cols-[minmax(230px,0.85fr)_minmax(0,1.8fr)]">
    <section className={card + " overflow-hidden"}>
      <div className="border-b border-theme-border p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Clinical notes</h2>
          <span className="rounded-full bg-theme-surface-tint px-2.5 py-1 text-xs font-semibold">{filtered.length}</span>
        </div>
        <div className="mt-4 grid gap-2">
          <label className="relative"><Search size={15} className="absolute left-3 top-3 text-theme-muted" />
            <input aria-label="Search clinical notes" placeholder="Search notes" value={search} onChange={e => setSearch(e.target.value)} className={inputClass + " pl-9"} />
          </label>
          <select aria-label="Record type" value={type} onChange={e => setType(e.target.value)} className={inputClass}>
            <option value="all">All record types</option>{types.map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
          </select>
        </div>
      </div>
      <div className="max-h-[620px] overflow-y-auto p-2">
        {filtered.map(r => <button key={r.id} type="button" aria-pressed={selected?.id === r.id} onClick={() => setSelectedId(r.id)}
          className={"mb-1 block w-full rounded-xl px-3 py-3 text-left transition " + (selected?.id === r.id ? "bg-theme-accent-soft" : "hover:bg-theme-surface-tint")}>
          <span className="flex items-center gap-2 text-xs font-semibold text-theme-body"><FileText size={14} /> {titleCase(r.recordType)}</span>
          <strong className="mt-1.5 block text-sm text-theme-ink">{r.diagnosis}</strong>
          <span className="mt-1 block text-[11px] text-theme-muted">{formatDateTime(r.recordedAt)}</span>
        </button>)}
        {!filtered.length && <p className="p-4 text-sm text-theme-muted">No matching clinical notes.</p>}
      </div>
      <Link href={patientHref(patientId, "reports")} className="flex items-center gap-2 border-t border-theme-border px-4 py-3 text-xs font-semibold text-theme-body hover:bg-theme-surface-tint">
        <FileText size={14} /> All reports <ArrowUpRight size={13} />
      </Link>
    </section>
    <section className={card + " min-w-0 overflow-hidden"}>
      {selected ? <>
        <div className="border-b border-theme-border bg-theme-surface-tint/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-theme-accent-soft px-3 py-1 text-xs font-semibold text-theme-ink">{titleCase(selected.recordType)}</span>
            <Link href={patientHref(patientId, "reports") + "?note=" + encodeURIComponent(selected.id)} className={secondaryBtn}>Open report <ArrowUpRight size={14} /></Link>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-theme-muted">Diagnosis / assessment</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{selected.diagnosis}</h2>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-theme-body">
            <span>{selected.author}</span><span>{formatDateTime(selected.recordedAt)}</span>
            <span className="inline-flex items-center gap-1"><Stethoscope size={13} /> {visit ? visit.visitNumber + " · " + visit.department : selected.visitId}</span>
          </div>
        </div>
        <div className="grid gap-5 p-5 sm:p-6">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold"><HeartPulse size={17} className="text-theme-body" /> Vital signs</h3>
            {selected.vitals ? <div className="mt-3"><ClinicalVitalSigns value={selected.vitals} /></div> : <p className="mt-2 text-sm text-theme-muted">No vitals recorded.</p>}
          </div>
          <div className="border-t border-theme-border pt-4">
            <h3 className="flex items-center gap-2 text-sm font-bold"><ClipboardList size={17} className="text-theme-body" /> Treatment plan</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-theme-body">{selected.treatmentPlan || "No treatment plan recorded."}</p>
          </div>
        </div>
      </> : <p className="p-6 text-sm text-theme-muted">Select a clinical note to view its details.</p>}
    </section>
  </div>;
}
