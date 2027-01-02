"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { canPerformAction, tablesForRole } from "@/lib/auth/permissions";
import type { Patient } from "@/lib/domain/types";
import { useLifecare } from "@/component/shared/live-provider";
import { PatientRecordWorkspace } from "@/component/modules/patient-record-workspace";
import { PatientAnalytics } from "./patient-analytics";
import { dateInputValue, patientHref } from "./patient-utils";
import { fieldLabel, inputClass, primaryBtn, secondaryBtn } from "./ui";

export function PatientOverview({ patientId, initialEdit = false }: { patientId: string; initialEdit?: boolean }) {
  const { snapshot, viewer } = useLifecare();
  const router = useRouter();
  const patient = snapshot.state.Patient.find(p => p.id === patientId);
  const canEdit = canPerformAction(viewer.role, "update_patient");
  const canReadNotes = tablesForRole(viewer.role).includes("ClinicalRecord");
  const [editing, setEditing] = useState(initialEdit);
  const [previousInitialEdit, setPreviousInitialEdit] = useState(initialEdit);
  if (previousInitialEdit !== initialEdit) {
    setPreviousInitialEdit(initialEdit);
    setEditing(initialEdit);
  }
  function closeEdit() {
    setEditing(false);
    if (initialEdit) router.replace(patientHref(patientId), { scroll: false });
  }
  if (!patient) return <p className="text-sm text-theme-muted">Patient record unavailable.</p>;
  return <div className="grid gap-4">
    <Suspense fallback={<p className="text-sm text-theme-muted">Loading patient record…</p>}>
      <PatientRecordWorkspace patientId={patientId} compact canAddNote={false}
        onEdit={canEdit ? () => setEditing(true) : undefined}
        onNotes={canReadNotes ? () => router.push(patientHref(patientId, "records")) : undefined} />
    </Suspense>
    <PatientAnalytics key={patientId} patientId={patientId} />
    {editing && canEdit && <EditPatientDialog patient={patient} onClose={closeEdit} />}
  </div>;
}

function EditPatientDialog({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { runAction, busy, showToast } = useLifecare();
  const ref = useRef<HTMLDialogElement>(null);
  const [firstName, setFirstName] = useState(patient.firstName);
  const [lastName, setLastName] = useState(patient.lastName);
  const [gender, setGender] = useState(patient.gender);
  const [phone, setPhone] = useState(patient.phone);
  const [email, setEmail] = useState(patient.email ?? "");
  const [dob, setDob] = useState(dateInputValue(patient.dateOfBirth));
  const [bloodGroup, setBloodGroup] = useState(patient.bloodGroup ?? "");
  const [insurance, setInsurance] = useState(patient.insuranceProvider ?? "");
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = await runAction({
      type: "update_patient", patientId: patient.id, firstName: firstName.trim(), lastName: lastName.trim(),
      gender, phone: phone.trim(), email: email.trim(), dateOfBirth: dob, bloodGroup, insuranceProvider: insurance.trim(),
    });
    if (!result.ok) { setError(result.message); return; }
    showToast({ ok: true, message: result.message });
    onClose();
  }
  return <dialog ref={ref} onCancel={onClose} aria-labelledby="edit-patient-title" className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[440px] border-0 bg-theme-surface p-6 text-theme-ink shadow-xl backdrop:bg-black/30">
    <div className="flex items-center justify-between"><h2 id="edit-patient-title" className="text-xl font-bold">Edit patient details</h2>
      <button type="button" onClick={onClose} aria-label="Close" className={secondaryBtn}><X size={16} /></button></div>
    <form onSubmit={e => void submit(e)} className="mt-5 grid gap-4">
      <label className={fieldLabel}>First name<input required maxLength={80} value={firstName} onChange={e => setFirstName(e.target.value)} className={inputClass} /></label>
      <label className={fieldLabel}>Last name<input required maxLength={80} value={lastName} onChange={e => setLastName(e.target.value)} className={inputClass} /></label>
      <label className={fieldLabel}>Sex / Gender<select value={gender} onChange={e => setGender(e.target.value)} className={inputClass}>
        {[...new Set([gender, "F", "M"])].map(g => <option key={g} value={g}>{g === "F" ? "Female" : g === "M" ? "Male" : g}</option>)}
      </select></label>
      <label className={fieldLabel}>Phone<input required type="tel" minLength={5} maxLength={40} value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} /></label>
      <label className={fieldLabel}>Email<input type="email" maxLength={120} value={email} onChange={e => setEmail(e.target.value)} className={inputClass} /></label>
      <label className={fieldLabel}>Date of birth<input type="date" value={dob} onChange={e => setDob(e.target.value)} className={inputClass} /></label>
      <label className={fieldLabel}>Blood group<select value={bloodGroup} onChange={e => setBloodGroup(e.target.value)} className={inputClass}>
        {["", "O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(b => <option key={b} value={b}>{b || "Not specified"}</option>)}
      </select></label>
      <label className={fieldLabel}>Insurance / Payer<input maxLength={120} value={insurance} onChange={e => setInsurance(e.target.value)} className={inputClass} /></label>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save patient details"}</button>
    </form>
  </dialog>;
}
