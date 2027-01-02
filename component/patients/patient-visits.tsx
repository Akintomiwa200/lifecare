"use client";

import { useState, type FormEvent } from "react";
import { BedDouble, ClipboardPlus, Stethoscope } from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction, tablesForRole } from "@/lib/auth/permissions";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn, secondaryBtn } from "./ui";
import { patientFullName } from "./patient-utils";
import { PatientPageHeading } from "./patient-page-heading";

const VISIT_TYPES = ["OPD", "IPD", "EMERGENCY", "DELIVERY", "CRITICAL"];
const VISIT_STATUSES = ["REGISTERED", "TRIAGE", "IN_CONSULT", "ADMITTED", "DISCHARGED"];

export function PatientVisits({ patientId, initialNew = false }: { patientId: string; initialNew?: boolean }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const patient = snapshot.state.Patient.find(
    (p) => p.id === patientId && (!viewer.activeOrgId || p.orgId === viewer.activeOrgId),
  );

  const visits = patient
    ? snapshot.state.Visit.filter((v) => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
    : [];

  const departments = snapshot.state.Department.filter((d) => d.status === "ACTIVE").map((d) => d.name);
  const allDepartments = departments.length ? departments : snapshot.state.Department.map((d) => d.name);

  const [formOpen, setFormOpen] = useState(initialNew || (visits.length === 0 && canPerformAction(viewer.role, "create_visit")));
  const [prevInitialNew, setPrevInitialNew] = useState(initialNew);
  if (prevInitialNew !== initialNew) {
    setPrevInitialNew(initialNew);
    if (initialNew) setFormOpen(true);
  }

  const [visitType, setVisitType] = useState("OPD");
  const [department, setDepartment] = useState(allDepartments[0] ?? "");
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [triageLevel, setTriageLevel] = useState("");
  const [bedId, setBedId] = useState("");
  const [bedVisitId, setBedVisitId] = useState("");

  if (!patient) return null;

  const canCreate = canPerformAction(viewer.role, "create_visit");
  const canChangeStatus = canPerformAction(viewer.role, "update_visit_status");
  const hasBedTable = tablesForRole(viewer.role).includes("Bed");
  const canAssignBed = canPerformAction(viewer.role, "assign_bed") && hasBedTable;
  const canReleaseBed = canPerformAction(viewer.role, "release_bed") && hasBedTable;

  const patientBeds = hasBedTable ? snapshot.state.Bed.filter((b) => b.patientId === patient.id && b.status === "OCCUPIED") : [];
  const availableBeds = hasBedTable ? snapshot.state.Bed.filter((b) => b.status !== "OCCUPIED") : [];
  const openVisits = visits.filter((v) => v.status !== "DISCHARGED");

  const effectiveDepartment = department && allDepartments.includes(department) ? department : (allDepartments[0] ?? "");
  const effectiveBedId = bedId && availableBeds.some((b) => b.id === bedId) ? bedId : (availableBeds[0]?.id ?? "");
  const effectiveBedVisitId = bedVisitId && openVisits.some((v) => v.id === bedVisitId) ? bedVisitId : "";

  async function submitVisit(e: FormEvent) {
    e.preventDefault();
    if (!patient || !effectiveDepartment) return;
    const result = await runAction({
      type: "create_visit",
      patientId: patient.id,
      visitType,
      department: effectiveDepartment,
      chiefComplaint: chiefComplaint.trim() || undefined,
      triageLevel: triageLevel || undefined,
    });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) {
      setChiefComplaint("");
      setTriageLevel("");
    }
  }

  async function changeStatus(visitId: string, status: string) {
    const result = await runAction({ type: "update_visit_status", visitId, status });
    showToast({ ok: result.ok, message: result.message });
  }

  async function submitAssignBed(e: FormEvent) {
    e.preventDefault();
    if (!patient || !effectiveBedId) return;
    const result = await runAction({
      type: "assign_bed",
      bedId: effectiveBedId,
      patientId: patient.id,
      ...(effectiveBedVisitId ? { visitId: effectiveBedVisitId } : {}),
    });
    showToast({ ok: result.ok, message: result.message });
  }

  async function releaseBed(id: string) {
    const result = await runAction({ type: "release_bed", bedId: id });
    showToast({ ok: result.ok, message: result.message });
  }

  const activeCount = visits.filter((v) => v.status !== "DISCHARGED").length;
  const admittedCount = visits.filter((v) => v.status === "ADMITTED").length;

  return (
    <div className="grid gap-5">
      <PatientPageHeading patient={patient} title="Visits & admissions" description="Encounter timeline, admissions and ward management." icon={<Stethoscope size={24} />}
        action={canCreate && <button type="button" onClick={() => setFormOpen(!formOpen)} className={primaryBtn}>
          <ClipboardPlus size={15} /> {formOpen ? "Close visit form" : "Register new visit"}
        </button>} />
      <section className={`${card} p-5 sm:p-6`}>
        <div className="grid gap-3 sm:grid-cols-3">
          {[["Total visits", visits.length], ["Active / open visits", activeCount], ["Admitted visits", admittedCount]].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl bg-theme-surface-muted p-4">
              <div className="text-[11px] font-semibold text-theme-muted">{label}</div>
              <strong className="mt-1 block text-2xl font-bold text-theme-ink">{value}</strong>
            </div>
          ))}
        </div>

        {formOpen && canCreate && (
          <form onSubmit={(e) => void submitVisit(e)} className="mt-5 rounded-2xl border border-theme-border-strong bg-theme-surface-muted/60 p-5">
            <h3 className="text-sm font-bold text-theme-ink">Register a visit for {patientFullName(patient)}</h3>
            <p className="mt-0.5 text-xs text-theme-muted">Patient is fixed to {patient.mrn} (belongs to this hospital) — no manual name entry needed.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className={fieldLabel}>Visit type
                <select value={visitType} onChange={(e) => setVisitType(e.target.value)} className={inputClass}>
                  {VISIT_TYPES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
                </select>
              </label>
              <label className={fieldLabel}>Department
                {allDepartments.length ? (
                  <select required value={effectiveDepartment} onChange={(e) => setDepartment(e.target.value)} className={inputClass}>
                    {allDepartments.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                ) : (
                  <input required value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department name" className={inputClass} />
                )}
              </label>
              <label className={fieldLabel}>Triage level (optional)
                <select value={triageLevel} onChange={(e) => setTriageLevel(e.target.value)} className={inputClass}>
                  <option value="">No triage — register directly</option>
                  <option value="LEVEL_1">Level 1 (most urgent)</option>
                  <option value="LEVEL_2">Level 2 (urgent)</option>
                  <option value="LEVEL_3">Level 3 (standard)</option>
                </select>
              </label>
              <label className={fieldLabel}>Chief complaint
                <input maxLength={300} value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)} placeholder="e.g. Fever, cough, headache" className={inputClass} />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="submit" disabled={busy || !effectiveDepartment} className={primaryBtn}>{busy ? "Registering…" : "Create visit"}</button>
              <span className="text-xs text-theme-muted">With a triage level selected, the visit enters TRIAGE; otherwise REGISTERED.</span>
            </div>
          </form>
        )}
      </section>

      {(canAssignBed || patientBeds.length > 0) && (
        <section className={card}>
          <div className="border-b border-theme-border px-5 py-4 sm:px-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-theme-ink"><BedDouble size={17} /> Bed & ward assignment</h2>
          </div>
          <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold text-theme-body">Beds currently occupied by patient</h3>
              {patientBeds.length ? (
                <ul className="mt-3 grid gap-2">
                  {patientBeds.map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-theme-surface-muted p-3 text-xs">
                      <div>
                        <strong className="text-theme-ink">{b.ward} · Room {b.room} · Bed {b.bedNumber}</strong>
                        <p className="mt-0.5 text-theme-muted">Updated {formatDateTime(b.updatedAt)}</p>
                      </div>
                      {canReleaseBed && (
                        <button type="button" disabled={busy} onClick={() => void releaseBed(b.id)} className={secondaryBtn}>Release bed</button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-theme-muted">Patient is not occupying a ward bed right now.</p>
              )}
            </div>
            {canAssignBed && (
              <form onSubmit={(e) => void submitAssignBed(e)} className="rounded-2xl border border-theme-border p-4">
                <h3 className="text-xs font-semibold text-theme-body">Assign an available bed</h3>
                {availableBeds.length ? (
                  <div className="mt-3 grid gap-3">
                    <label className={fieldLabel}>Available bed
                      <select value={effectiveBedId} onChange={(e) => setBedId(e.target.value)} className={inputClass}>
                        {availableBeds.map((b) => <option key={b.id} value={b.id}>{b.ward} · Room {b.room} · Bed {b.bedNumber} ({titleCase(b.status)})</option>)}
                      </select>
                    </label>
                    <label className={fieldLabel}>Link to active visit (optional)
                      <select value={effectiveBedVisitId} onChange={(e) => setBedVisitId(e.target.value)} className={inputClass}>
                        <option value="">No specific visit</option>
                        {openVisits.map((v) => <option key={v.id} value={v.id}>{v.visitNumber} · {v.department} ({titleCase(v.status)})</option>)}
                      </select>
                    </label>
                    <div><button type="submit" disabled={busy || !effectiveBedId} className={primaryBtn}>{busy ? "Assigning…" : "Assign bed"}</button></div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-theme-muted">No unoccupied beds are currently available in this hospital.</p>
                )}
              </form>
            )}
          </div>
        </section>
      )}

      <section className={card + " p-5 sm:p-6"}>
        <div className="flex items-center gap-2"><Stethoscope size={19} /><h2 className="text-lg font-bold">Encounter timeline</h2></div>
        <p className="mt-1 text-xs text-theme-muted">{visits.length} recorded visits</p>
        <div className="mt-5 grid gap-3">
          {visits.map(v => <article key={v.id} className="grid gap-3 rounded-2xl border border-theme-border bg-theme-surface-muted/50 p-4 md:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-theme-accent-soft px-2.5 py-1 text-xs font-semibold">{titleCase(v.visitType)}</span><Badge value={v.status} /></div>
              <h3 className="mt-2 font-bold">{v.department}</h3>
              <p className="text-xs text-theme-muted">{v.visitNumber} · {formatDateTime(v.arrivedAt)}</p>
              {v.chiefComplaint && <p className="mt-2 text-sm">{v.chiefComplaint}</p>}
              <p className="mt-2 text-xs text-theme-muted">{v.triageLevel ? titleCase(v.triageLevel) + " · " : ""}{v.assignedTo || "No practitioner assigned"}{v.dischargedAt ? " · Discharged " + formatDateTime(v.dischargedAt) : ""}</p>
            </div>
            {canChangeStatus && v.status !== "DISCHARGED" && <select aria-label={"Update status for " + v.visitNumber} disabled={busy} value=""
              onChange={e => { if (e.target.value) void changeStatus(v.id, e.target.value); }} className={inputClass + " self-start md:w-auto"}>
              <option value="">Change status</option>{VISIT_STATUSES.filter(s => s !== v.status).map(s => <option key={s} value={s}>{titleCase(s)}</option>)}
            </select>}
          </article>)}
          {!visits.length && <p className="text-sm text-theme-muted">No visits recorded for this patient.</p>}
        </div>
      </section>
    </div>
  );
}
