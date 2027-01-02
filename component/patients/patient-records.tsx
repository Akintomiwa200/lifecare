"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ClipboardPlus, FileHeart, Plus } from "lucide-react";
import { canPerformAction } from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn, secondaryBtn } from "./ui";
import { RecordExplorer } from "./record-explorer";
import { PatientPageHeading } from "./patient-page-heading";
import { patientHref } from "./patient-utils";

const RECORD_TYPES = ["CONSULTATION", "PROGRESS_NOTE", "DISCHARGE_SUMMARY", "TRIAGE_NOTE"];

export function PatientRecords({ patientId, initialNew = false }: { patientId: string; initialNew?: boolean }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const patient = snapshot.state.Patient.find(
    (p) => p.id === patientId && (!viewer.activeOrgId || p.orgId === viewer.activeOrgId),
  );
  const visits = patient
    ? snapshot.state.Visit.filter((v) => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
    : [];
  const records = patient
    ? snapshot.state.ClinicalRecord.filter((r) => r.patientId === patient.id).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
    : [];

  const [formOpen, setFormOpen] = useState(initialNew || (records.length === 0 && canPerformAction(viewer.role, "add_emr_note")));
  const [prevInitialNew, setPrevInitialNew] = useState(initialNew);
  if (prevInitialNew !== initialNew) {
    setPrevInitialNew(initialNew);
    if (initialNew) setFormOpen(true);
  }

  const [visitId, setVisitId] = useState("");
  const [recordType, setRecordType] = useState(RECORD_TYPES[0]);
  const [diagnosis, setDiagnosis] = useState("");
  const [vitals, setVitals] = useState("");
  const [treatmentPlan, setTreatmentPlan] = useState("");

  if (!patient) return null;

  const canAdd = canPerformAction(viewer.role, "add_emr_note");
  const effectiveVisitId = visitId && visits.some((v) => v.id === visitId) ? visitId : (visits[0]?.id ?? "");

  async function submitNote(e: FormEvent) {
    e.preventDefault();
    if (!patient || !effectiveVisitId) return;
    const result = await runAction({
      type: "add_emr_note",
      patientId: patient.id,
      visitId: effectiveVisitId,
      author: viewer.name,
      recordType,
      diagnosis: diagnosis.trim(),
      treatmentPlan: treatmentPlan.trim() || undefined,
      vitals: vitals.trim() || undefined,
    });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) {
      setDiagnosis("");
      setVitals("");
      setTreatmentPlan("");
      setFormOpen(false);
    }
  }

  return (
    <div className="grid gap-5">
      <PatientPageHeading patient={patient} title="Medical records" description="Browse clinical notes, diagnoses and treatment plans." icon={<FileHeart size={24} />}
        action={canAdd && visits.length > 0 && <button type="button" onClick={() => setFormOpen(!formOpen)} className={primaryBtn}><Plus size={15} /> {formOpen ? "Close note form" : "Add clinical note"}</button>} />
      {canAdd && formOpen && <section className={card + " p-5"}>
        {canAdd && formOpen && (
          visits.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-theme-border-strong bg-theme-surface-muted/60 p-6 text-center">
              <ClipboardPlus size={24} className="mx-auto text-theme-muted" />
              <p className="mt-2 text-sm font-semibold text-theme-ink">A visit is required before filing an EMR note</p>
              <p className="mt-1 text-xs text-theme-muted">Register a visit for {patient.mrn} first, then attach the consultation note to it.</p>
              <Link href={`${patientHref(patient.id, "visits")}?new=1`} className={`${primaryBtn} mt-4`}>Register a visit first</Link>
            </div>
          ) : (
            <form onSubmit={(e) => void submitNote(e)} className="mt-5 rounded-2xl border border-theme-border-strong bg-theme-surface-muted/60 p-5">
              <h3 className="text-sm font-bold text-theme-ink">New clinical note</h3>
              <p className="mt-0.5 text-xs text-theme-muted">Filed under {patient.mrn} by {viewer.name}. Only this patient&apos;s visits are selectable.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={fieldLabel}>Encounter / Visit
                  <select value={effectiveVisitId} onChange={(e) => setVisitId(e.target.value)} required className={inputClass}>
                    {visits.map((v) => <option key={v.id} value={v.id}>{v.visitNumber} · {v.department} · {formatDate(v.arrivedAt)} ({titleCase(v.status)})</option>)}
                  </select>
                </label>
                <label className={fieldLabel}>Record type
                  <select value={recordType} onChange={(e) => setRecordType(e.target.value)} className={inputClass}>
                    {RECORD_TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
                  </select>
                </label>
                <label className={`${fieldLabel} sm:col-span-2`}>Diagnosis
                  <input required minLength={1} maxLength={200} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Primary diagnosis" className={inputClass} />
                </label>
                <label className={`${fieldLabel} sm:col-span-2`}>Vitals
                  <input maxLength={200} value={vitals} onChange={(e) => setVitals(e.target.value)} placeholder="e.g. BP 120/80 mmHg · HR 72 bpm · Temp 36.8 °C · SpO2 98%" className={inputClass} />
                </label>
                <label className={`${fieldLabel} sm:col-span-2`}>Treatment plan
                  <textarea rows={3} maxLength={500} value={treatmentPlan} onChange={(e) => setTreatmentPlan(e.target.value)} placeholder="Medication, follow-up plan, advice…" className={inputClass} />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="submit" disabled={busy || !diagnosis.trim()} className={primaryBtn}>{busy ? "Filing note…" : "Save clinical note"}</button>
                <button type="button" onClick={() => setFormOpen(false)} disabled={busy} className={secondaryBtn}>Cancel</button>
              </div>
            </form>
          )
        )}
      </section>}

      <RecordExplorer patientId={patient.id} records={records} visits={visits} />
    </div>
  );
}
