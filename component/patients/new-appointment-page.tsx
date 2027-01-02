"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Phone,
  Search,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction } from "@/lib/auth/permissions";
import { formatDate, formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn, secondaryBtn } from "./ui";
import { patientAge, patientFullName, patientHref, patientInitials, patientSectionsForRole } from "./patient-utils";

const CHANNELS = [
  { value: "ONLINE", label: "Online", detail: "Booked via patient portal or digital channel" },
  { value: "WALK_IN", label: "Walk-in", detail: "Patient registered at reception desk" },
  { value: "REFERRAL", label: "Referral", detail: "Referred by another clinician or facility" },
];

const QUICK_SLOTS = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

function shiftDay(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function isSafeReturnTo(value: string | undefined): value is string {
  return Boolean(
    value &&
      value.startsWith("/") &&
      !value.startsWith("//") &&
      (value.startsWith("/dashboard") || value.startsWith("/modules/")),
  );
}

export function NewAppointmentPage({
  initialPatientId = "",
  returnTo,
}: {
  initialPatientId?: string;
  returnTo?: string;
}) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const router = useRouter();

  const activeOrgId = viewer.activeOrgId;
  // Only patients belonging to the active hospital context may ever be selected.
  const hospitalPatients = useMemo(
    () =>
      snapshot.state.Patient
        .filter((p) => !activeOrgId || p.orgId === activeOrgId)
        .sort((a, b) => a.firstName.localeCompare(b.firstName) || a.lastName.localeCompare(b.lastName)),
    [snapshot.state.Patient, activeOrgId],
  );

  const initialValidPatient = hospitalPatients.find((p) => p.id === initialPatientId);
  const [selectedId, setSelectedId] = useState(initialValidPatient?.id ?? "");
  const [prevInitialPatientId, setPrevInitialPatientId] = useState(initialPatientId);
  if (prevInitialPatientId !== initialPatientId) {
    setPrevInitialPatientId(initialPatientId);
    setSelectedId(hospitalPatients.find((p) => p.id === initialPatientId)?.id ?? "");
  }
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(10);

  const departments = useMemo(() => {
    const fromTable = snapshot.state.Department.map((d) => d.name);
    const fromAppts = snapshot.state.Appointment.map((a) => a.department);
    const unique = Array.from(new Set([...fromTable, ...fromAppts].map((d) => d.trim()).filter(Boolean)));
    return unique.sort();
  }, [snapshot.state.Department, snapshot.state.Appointment]);

  const today = snapshot.generatedAt.slice(0, 10);
  const [department, setDepartment] = useState("");
  const [channel, setChannel] = useState("ONLINE");
  const [datePart, setDatePart] = useState(() => shiftDay(today, 1));
  const [timePart, setTimePart] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const canRegister = canPerformAction(viewer.role, "register_patient");
  const [showQuickRegister, setShowQuickRegister] = useState(false);
  const [regFirst, setRegFirst] = useState("");
  const [regLast, setRegLast] = useState("");
  const [regGender, setRegGender] = useState("F");
  const [regPhone, setRegPhone] = useState("");
  const [regDob, setRegDob] = useState("");
  const [regBlood, setRegBlood] = useState("");
  const [regPayer, setRegPayer] = useState("Self-Pay");

  const selectedPatient = hospitalPatients.find((p) => p.id === selectedId) ?? null;
  const selectedBelongsToHospital = Boolean(selectedPatient && (!activeOrgId || selectedPatient.orgId === activeOrgId));
  const hasAppointmentTable = patientSectionsForRole(viewer.role).some((s) => s.key === "appointments");

  const effectiveDepartment = department && departments.includes(department)
    ? department
    : department || (departments[0] ?? "");

  const scheduledIso = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart) || !/^\d{2}:\d{2}$/.test(timePart)) return null;
    const d = new Date(`${datePart}T${timePart}:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }, [datePart, timePart]);

  const q = query.trim().toLowerCase();
  const filtered = hospitalPatients.filter((p) => {
    if (!q) return true;
    return [p.firstName, p.lastName, `${p.firstName} ${p.lastName}`, p.mrn, p.phone, p.email ?? ""]
      .some((f) => f.toLowerCase().includes(q));
  });
  const visiblePatients = filtered.slice(0, limit);

  const patientAppointments = useMemo(() => {
    if (!selectedPatient || !hasAppointmentTable) return [];
    return snapshot.state.Appointment
      .filter((a) => a.patientId === selectedPatient.id || (!a.patientId && a.phone === selectedPatient.phone))
      .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));
  }, [selectedPatient, snapshot.state.Appointment, hasAppointmentTable]);

  const sameDayBookings = useMemo(() => {
    if (!selectedPatient || !hasAppointmentTable || !datePart) return [];
    return snapshot.state.Appointment.filter(
      (a) => a.scheduledAt.slice(0, 10) === datePart && ["BOOKED", "CONFIRMED"].includes(a.status),
    );
  }, [selectedPatient, hasAppointmentTable, snapshot.state.Appointment, datePart]);

  function selectPatient(id: string) {
    setSelectedId(id);
    setError("");
  }

  async function quickRegister(e: FormEvent) {
    e.preventDefault();
    setError("");
    const existingIds = new Set(hospitalPatients.map((p) => p.id));
    const result = await runAction({
      type: "register_patient",
      firstName: regFirst.trim(),
      lastName: regLast.trim(),
      gender: regGender,
      phone: regPhone.trim(),
      ...(regDob ? { dateOfBirth: regDob } : {}),
      ...(regBlood ? { bloodGroup: regBlood } : {}),
      insuranceProvider: regPayer.trim() || "Self-Pay",
    });
    if (!result.ok) {
      setError(result.message);
      showToast({ ok: false, message: result.message });
      return;
    }
    const created = result.snapshot.state.Patient.find(
      (p) => !existingIds.has(p.id) && (!activeOrgId || p.orgId === activeOrgId),
    );
    if (created) {
      setSelectedId(created.id);
      setQuery("");
      setLimit(10);
      setShowQuickRegister(false);
      setRegFirst("");
      setRegLast("");
      setRegPhone("");
      setRegDob("");
      setRegBlood("");
      showToast({ ok: true, message: `${created.firstName} ${created.lastName} (${created.mrn}) registered and selected.` });
    }
  }

  async function submitBooking(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!selectedPatient || !selectedBelongsToHospital) {
      setError("Select an existing patient registered at this hospital before booking.");
      return;
    }
    if (!effectiveDepartment.trim()) {
      setError("Choose an appointment department.");
      return;
    }
    if (!scheduledIso) {
      setError("Choose a valid appointment date and time.");
      return;
    }

    const result = await runAction({
      type: "book_appointment",
      patientId: selectedPatient.id,
      department: effectiveDepartment.trim(),
      scheduledAt: scheduledIso,
      channel,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });

    showToast({ ok: result.ok, message: result.message });
    if (!result.ok) {
      setError(result.message);
      return;
    }

    const fallback = patientSectionsForRole(viewer.role).some((s) => s.key === "appointments")
      ? patientHref(selectedPatient.id, "appointments")
      : "/dashboard";
    router.push(isSafeReturnTo(returnTo) ? returnTo : fallback);
  }

  const fallbackReturn = selectedPatient && hasAppointmentTable
    ? patientHref(selectedPatient.id, "appointments")
    : "/dashboard";
  const backHref = isSafeReturnTo(returnTo) ? returnTo : fallbackReturn;

  return (
    <div className="grid gap-5 text-theme-ink">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className={secondaryBtn}>
          <ArrowLeft size={15} /> Back
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-theme-surface px-3.5 py-1.5 text-xs font-semibold text-theme-body shadow-sm">
          <ShieldCheck size={14} /> Hospital-scoped booking · {viewer.activeOrgName ?? snapshot.organization.name}
        </span>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-theme-border px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-bold text-theme-ink">1. Select an existing hospital patient</h2>
                <p className="mt-0.5 text-xs text-theme-muted">
                  Appointments must be linked to a patient registered at {viewer.activeOrgName ?? snapshot.organization.name}. Typing free-text names is not allowed here.
                </p>
              </div>
              {canRegister && (
                <button type="button" onClick={() => setShowQuickRegister(!showQuickRegister)} className={secondaryBtn}>
                  <UserPlus size={15} /> {showQuickRegister ? "Close registration" : "Register new patient"}
                </button>
              )}
            </div>

            {showQuickRegister && canRegister && (
              <form
                onSubmit={(e) => void quickRegister(e)}
                className="border-b border-theme-border bg-theme-surface-muted/70 px-5 py-5 sm:px-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-theme-ink">Quick-register patient in this hospital</h3>
                  <span className="text-[11px] text-theme-muted">New patient is saved with a hospital MRN and auto-selected above.</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className={fieldLabel}>First name
                    <input required maxLength={80} value={regFirst} onChange={(e) => setRegFirst(e.target.value)} className={inputClass} />
                  </label>
                  <label className={fieldLabel}>Last name
                    <input required maxLength={80} value={regLast} onChange={(e) => setRegLast(e.target.value)} className={inputClass} />
                  </label>
                  <label className={fieldLabel}>Gender
                    <select value={regGender} onChange={(e) => setRegGender(e.target.value)} className={inputClass}>
                      <option value="F">Female (F)</option>
                      <option value="M">Male (M)</option>
                    </select>
                  </label>
                  <label className={fieldLabel}>Phone
                    <input required type="tel" minLength={5} maxLength={40} value={regPhone} onChange={(e) => setRegPhone(e.target.value)} className={inputClass} />
                  </label>
                  <label className={fieldLabel}>Date of birth
                    <input type="date" value={regDob} onChange={(e) => setRegDob(e.target.value)} className={inputClass} />
                  </label>
                  <label className={fieldLabel}>Blood group
                    <select value={regBlood} onChange={(e) => setRegBlood(e.target.value)} className={inputClass}>
                      <option value="">Not specified</option>
                      {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </label>
                  <label className={`${fieldLabel} sm:col-span-2 lg:col-span-3`}>Insurance / Payer
                    <input maxLength={120} value={regPayer} onChange={(e) => setRegPayer(e.target.value)} className={inputClass} />
                  </label>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Registering…" : "Register & select patient"}</button>
                  <button type="button" onClick={() => setShowQuickRegister(false)} disabled={busy} className={secondaryBtn}>Cancel</button>
                </div>
              </form>
            )}

            <div className="p-5 sm:p-6">
              <label className="flex items-center gap-2.5 rounded-xl border border-theme-border-strong bg-theme-surface px-3.5 py-3 text-theme-muted focus-within:border-theme-primary focus-within:ring-2 focus-within:ring-theme-primary/25">
                <Search size={17} />
                <input
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setLimit(10); }}
                  placeholder="Search hospital patients by name, MRN or phone number…"
                  aria-label="Search hospital patients"
                  className="w-full bg-transparent text-sm text-theme-ink outline-none"
                />
                {query && (
                  <button type="button" onClick={() => setQuery("")} className="text-xs font-semibold text-theme-body hover:underline">Clear</button>
                )}
              </label>

              {selectedPatient && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-theme-primary bg-theme-surface-tint/50 p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-2xl bg-theme-primary text-sm font-bold text-theme-ink">
                      {patientInitials(selectedPatient)}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-bold text-theme-ink">{patientFullName(selectedPatient)}</strong>
                        <span className="inline-flex items-center gap-1 rounded-full bg-theme-primary/40 px-2 py-0.5 text-[10px] font-bold text-theme-ink">
                          <Check size={11} /> Selected &amp; verified
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-theme-body">
                        MRN {selectedPatient.mrn} · {selectedPatient.gender} · {patientAge(selectedPatient.dateOfBirth, snapshot.generatedAt) ?? "—"} yrs · {selectedPatient.phone}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={patientHref(selectedPatient.id)} target="_blank" className="text-xs font-semibold text-theme-body underline underline-offset-2">
                      Open record ↗
                    </Link>
                    <button type="button" onClick={() => setSelectedId("")} className="rounded-full bg-theme-surface px-3 py-1.5 text-xs font-semibold text-theme-body hover:text-theme-ink">
                      Change
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-theme-muted">
                <span>{filtered.length} matching hospital patient{filtered.length === 1 ? "" : "s"}</span>
                {q && <span>Filtered by &ldquo;{query}&rdquo;</span>}
              </div>

              {visiblePatients.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-theme-border-strong p-8 text-center">
                  <UserRound size={26} className="mx-auto text-theme-muted" />
                  <p className="mt-2 text-sm font-semibold text-theme-ink">No patient found in this hospital</p>
                  <p className="mt-1 text-xs text-theme-muted">
                    Try searching by MRN or phone number, or {canRegister ? "use “Register new patient” above to enrol them first." : "ask reception to register the patient first."}
                  </p>
                </div>
              ) : (
                <ul className="mt-3 grid max-h-[380px] gap-2 overflow-y-auto pr-1" aria-label="Hospital patient results">
                  {visiblePatients.map((p) => {
                    const active = p.id === selectedId;
                    const age = patientAge(p.dateOfBirth, snapshot.generatedAt);
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => selectPatient(p.id)}
                          aria-pressed={active}
                          className={
                            active
                              ? "flex w-full items-center gap-3 rounded-2xl border-2 border-theme-primary bg-theme-surface-tint px-4 py-3 text-left"
                              : "flex w-full items-center gap-3 rounded-2xl border border-theme-border bg-theme-surface px-4 py-3 text-left transition hover:border-theme-primary hover:bg-theme-surface-muted"
                          }
                        >
                          <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-xs font-bold ${active ? "bg-theme-primary text-theme-ink" : "bg-theme-surface-tint text-theme-body"}`}>
                            {patientInitials(p)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-sm font-semibold text-theme-ink">{patientFullName(p)}</strong>
                            <small className="mt-0.5 block truncate text-[11px] text-theme-muted">
                              {p.mrn} · {p.gender} · {age === null ? "Age —" : `${age} yrs`} · {p.phone}
                            </small>
                          </span>
                          {p.bloodGroup && <span className="hidden rounded-full bg-theme-surface-tint px-2 py-0.5 text-[10px] font-semibold text-theme-body sm:inline">{p.bloodGroup}</span>}
                          <span className={`grid size-6 shrink-0 place-items-center rounded-full border ${active ? "border-theme-primary bg-theme-primary text-theme-ink" : "border-theme-border-strong text-transparent"}`}>
                            <Check size={13} />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {filtered.length > limit && (
                <div className="mt-3 text-center">
                  <button type="button" onClick={() => setLimit(limit + 15)} className={secondaryBtn}>
                    Show more ({filtered.length - limit} remaining)
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className={card}>
            <div className="border-b border-theme-border px-5 py-4 sm:px-6">
              <h2 className="text-base font-bold text-theme-ink">2. Appointment details</h2>
              <p className="mt-0.5 text-xs text-theme-muted">Department, channel, schedule (UTC) and visit notes for the booking.</p>
            </div>
            <form id="appointment-booking-form" onSubmit={(e) => void submitBooking(e)} className="grid gap-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={fieldLabel}>Department / Specialty
                  {departments.length ? (
                    <select value={effectiveDepartment} onChange={(e) => setDepartment(e.target.value)} required className={inputClass}>
                      {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  ) : (
                    <input value={department} onChange={(e) => setDepartment(e.target.value)} required placeholder="Department name" className={inputClass} />
                  )}
                </label>
                <label className={fieldLabel}>Booking channel
                  <select value={channel} onChange={(e) => setChannel(e.target.value)} className={inputClass}>
                    {CHANNELS.map((c) => <option key={c.value} value={c.value}>{c.label} ({c.value})</option>)}
                  </select>
                </label>
              </div>

              <p className="-mt-2 text-xs text-theme-muted">{CHANNELS.find((c) => c.value === channel)?.detail}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className={fieldLabel}>Appointment date (UTC)
                  <input type="date" required value={datePart} onChange={(e) => setDatePart(e.target.value)} className={inputClass} />
                </label>
                <label className={fieldLabel}>Appointment time (UTC)
                  <input type="time" required value={timePart} onChange={(e) => setTimePart(e.target.value)} className={inputClass} />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-theme-muted">Quick date:</span>
                {[[0, "Today"], [1, "Tomorrow"], [7, "+7 days"]].map(([offset, label]) => {
                  const d = shiftDay(today, Number(offset));
                  return (
                    <button
                      key={String(label)}
                      type="button"
                      onClick={() => setDatePart(d)}
                      className={datePart === d ? "rounded-full bg-theme-primary px-3 py-1.5 text-xs font-semibold text-theme-ink" : "rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-medium text-theme-body hover:text-theme-ink"}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-theme-muted">Time slots (UTC):</span>
                {QUICK_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimePart(slot)}
                    className={timePart === slot ? "rounded-full bg-theme-primary px-3 py-1.5 text-xs font-semibold text-theme-ink" : "rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-medium text-theme-body hover:text-theme-ink"}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              <label className={fieldLabel}>Reason for visit / Notes (optional)
                <textarea
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Follow-up consultation, review lab results, referral for cardiac screening…"
                  className={inputClass}
                />
                <span className="font-normal text-[11px] text-theme-muted">{notes.length}/500 characters</span>
              </label>

              {selectedPatient && hasAppointmentTable && (
                <div className="rounded-2xl bg-theme-surface-muted p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-theme-ink">Patient schedule context</strong>
                    <span className="text-theme-muted">
                      {patientAppointments.length} lifetime booking{patientAppointments.length === 1 ? "" : "s"} · {sameDayBookings.length} hospital booking{sameDayBookings.length === 1 ? "" : "s"} on {datePart}
                    </span>
                  </div>
                  {patientAppointments.slice(0, 3).length > 0 && (
                    <ul className="mt-2.5 grid gap-1.5">
                      {patientAppointments.slice(0, 3).map((a) => (
                        <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-theme-surface px-3 py-2">
                          <span className="text-theme-body">{a.department} · {formatDateTime(a.scheduledAt)}</span>
                          <Badge value={a.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </form>
          </section>
        </div>

        <aside className="grid min-w-0 gap-5 xl:sticky xl:top-5">
          <section className={card}>
            <div className="border-b border-theme-border px-5 py-4">
              <h2 className="text-base font-bold text-theme-ink">Booking summary</h2>
              <p className="mt-0.5 text-xs text-theme-muted">Review before confirming the appointment.</p>
            </div>
            <div className="grid gap-4 p-5 text-xs">
              <div className={`rounded-xl p-3.5 ${selectedBelongsToHospital ? "bg-theme-surface-tint" : "bg-theme-surface-muted"}`}>
                <div className="flex items-center gap-2 font-semibold text-theme-body">
                  <ShieldCheck size={15} /> Hospital patient verification
                </div>
                <p className="mt-1.5 font-semibold text-theme-ink">
                  {selectedBelongsToHospital && selectedPatient
                    ? `Verified: ${patientFullName(selectedPatient)} (${selectedPatient.mrn}) belongs to ${viewer.activeOrgName ?? snapshot.organization.name}.`
                    : "No patient selected yet — choose a registered patient from this hospital."}
                </p>
              </div>

              <dl className="grid gap-2.5 rounded-xl border border-theme-border p-4">
                {[
                  ["Patient MRN", selectedPatient?.mrn ?? "—"],
                  ["Patient name", selectedPatient ? patientFullName(selectedPatient) : "—"],
                  ["Phone", selectedPatient?.phone ?? "—"],
                  ["Blood group / Payer", selectedPatient ? `${selectedPatient.bloodGroup || "—"} · ${selectedPatient.insuranceProvider || "Self-Pay"}` : "—"],
                  ["Department", effectiveDepartment || "—"],
                  ["Channel", titleCase(channel)],
                  ["Scheduled (UTC)", scheduledIso ? formatDateTime(scheduledIso) : "—"],
                  ["Date", /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? formatDate(`${datePart}T12:00:00Z`) : "—"],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-3">
                    <dt className="text-theme-muted">{label}</dt>
                    <dd className="text-right font-semibold text-theme-ink [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
                {notes.trim() && (
                  <div className="border-t border-theme-border pt-2.5">
                    <dt className="text-theme-muted">Notes</dt>
                    <dd className="mt-1 text-theme-body">{notes.trim()}</dd>
                  </div>
                )}
              </dl>

              {error && (
                <p role="alert" className="rounded-xl border border-theme-border-strong bg-theme-surface-tint px-3.5 py-2.5 text-xs font-semibold text-theme-ink">
                  {error}
                </p>
              )}

              <button
                type="submit"
                form="appointment-booking-form"
                disabled={busy || !selectedBelongsToHospital || !scheduledIso || !effectiveDepartment.trim()}
                className={primaryBtn + " w-full py-3 text-sm"}
              >
                <CalendarCheck size={17} /> {busy ? "Booking appointment…" : "Confirm appointment"}
              </button>
              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-theme-muted">
                <Clock size={13} className="mt-0.5 shrink-0" />
                Saved as BOOKED with the patient&apos;s MRN record linked. Staff with confirmation rights can confirm it from the patient&apos;s Appointments page.
              </p>
            </div>
          </section>

          <section className={`${card} flex items-start gap-3 p-4 text-xs text-theme-body`}>
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-theme-body" />
            <div>
              <strong className="block text-theme-ink">Live &amp; real-time</strong>
              <p className="mt-1">
                This booking broadcasts immediately to the Appointments overview, department schedules and{" "}
                {selectedPatient ? (
                  <Link href={patientHref(selectedPatient.id, "appointments")} className="font-semibold underline underline-offset-2">the patient&apos;s record</Link>
                ) : (
                  "the patient's record"
                )}
                .
              </p>
            </div>
          </section>

          <section className={`${card} flex items-start gap-3 p-4 text-xs text-theme-body`}>
            <Stethoscope size={18} className="mt-0.5 shrink-0 text-theme-body" />
            <div>
              <strong className="block text-theme-ink">Need a visit instead?</strong>
              <p className="mt-1">
                Appointments reserve a future slot. For an immediate consultation, open the patient&apos;s{" "}
                <Link href={selectedPatient ? `${patientHref(selectedPatient.id, "visits")}?new=1` : "/dashboard/patients"} className="font-semibold underline underline-offset-2">
                  Visits &amp; admissions
                </Link>{" "}
                page to check them in.
              </p>
              {selectedPatient && (
                <p className="mt-1.5 flex items-center gap-1 text-theme-muted"><Phone size={11} /> {selectedPatient.phone}</p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
