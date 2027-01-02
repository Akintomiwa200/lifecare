"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowUpRight, Phone, Plus, Search, UserPlus, Users } from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction, tablesForRole } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn, secondaryBtn } from "./ui";
import { patientAge, patientFullName, patientHref, patientInitials, patientSectionsForRole } from "./patient-utils";

const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"];

export function PatientDirectory({ initialNew = false }: { initialNew?: boolean }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");
  const [showRegister, setShowRegister] = useState(initialNew);
  const [prevInitialNew, setPrevInitialNew] = useState(initialNew);
  if (prevInitialNew !== initialNew) {
    setPrevInitialNew(initialNew);
    if (initialNew) setShowRegister(true);
  }

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [gender, setGender] = useState("F");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [payer, setPayer] = useState("Self-Pay");

  const canRegister = canPerformAction(viewer.role, "register_patient");
  const hasAppointmentTable = tablesForRole(viewer.role).includes("Appointment");
  const sections = patientSectionsForRole(viewer.role);

  const q = query.trim().toLowerCase();
  const patients = snapshot.state.Patient.filter((p) => {
    if (genderFilter !== "all" && p.gender !== genderFilter) return false;
    if (!q) return true;
    return [p.firstName, p.lastName, `${p.firstName} ${p.lastName}`, p.mrn, p.phone, p.email ?? "", p.insuranceProvider ?? ""]
      .some((field) => field.toLowerCase().includes(q));
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  async function submitRegister(e: FormEvent) {
    e.preventDefault();
    const existingIds = new Set(snapshot.state.Patient.map((p) => p.id));
    const result = await runAction({
      type: "register_patient",
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      phone: phone.trim(),
      ...(dob ? { dateOfBirth: dob } : {}),
      ...(bloodGroup ? { bloodGroup } : {}),
      insuranceProvider: payer.trim() || "Self-Pay",
    });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) {
      const created = result.snapshot.state.Patient.find((p) => !existingIds.has(p.id));
      setFirstName("");
      setLastName("");
      setPhone("");
      setDob("");
      setBloodGroup("");
      setShowRegister(false);
      if (created) router.push(patientHref(created.id));
    }
  }

  return (
    <div className="grid gap-5 text-theme-ink">
      <section className={`${card} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-theme-ink"><Users size={20} /> Hospital patient directory</h2>
            <p className="mt-1 text-xs text-theme-muted">
              {snapshot.state.Patient.length} patients registered at {viewer.activeOrgName ?? snapshot.organization.name}. Click any patient to open their exclusive record.
            </p>
          </div>
          {canRegister && (
            <button type="button" onClick={() => setShowRegister(!showRegister)} className={primaryBtn}>
              <Plus size={15} /> {showRegister ? "Close registration" : "Register new patient"}
            </button>
          )}
        </div>

        {showRegister && canRegister && (
          <form onSubmit={(e) => void submitRegister(e)} className="mt-5 rounded-2xl border border-theme-border-strong bg-theme-surface-muted/60 p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-theme-ink"><UserPlus size={16} /> New hospital patient registration</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className={fieldLabel}>First name
                <input required maxLength={80} value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
              </label>
              <label className={fieldLabel}>Last name
                <input required maxLength={80} value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} />
              </label>
              <label className={fieldLabel}>Gender
                <select value={gender} onChange={(e) => setGender(e.target.value)} className={inputClass}>
                  <option value="F">Female (F)</option>
                  <option value="M">Male (M)</option>
                </select>
              </label>
              <label className={fieldLabel}>Phone number
                <input required type="tel" minLength={5} maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
              </label>
              <label className={fieldLabel}>Date of birth (optional)
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputClass} />
              </label>
              <label className={fieldLabel}>Blood group (optional)
                <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className={inputClass}>
                  <option value="">Not specified</option>
                  {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className={`${fieldLabel} sm:col-span-2`}>Insurance / Payer
                <input maxLength={120} value={payer} onChange={(e) => setPayer(e.target.value)} className={inputClass} />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Registering…" : "Register & open patient record"}</button>
              <button type="button" onClick={() => setShowRegister(false)} disabled={busy} className={secondaryBtn}>Cancel</button>
            </div>
          </form>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-theme-border-strong bg-theme-surface px-3.5 py-2.5 text-theme-muted focus-within:border-theme-primary">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, MRN, phone, email or insurer…"
              aria-label="Search patients"
              className="w-full bg-transparent text-xs text-theme-ink outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by gender">
            {[["all", "All"], ["F", "Female"], ["M", "Male"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={genderFilter === key}
                onClick={() => setGenderFilter(key)}
                className={genderFilter === key ? "rounded-full bg-theme-primary px-3 py-2 text-xs font-semibold text-theme-ink" : "rounded-full bg-theme-surface-tint px-3 py-2 text-xs font-medium text-theme-body"}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {patients.length === 0 ? (
        <section className={`${card} p-12 text-center text-sm text-theme-muted`}>
          No patients match your search in this hospital.
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {patients.map((p) => {
            const age = patientAge(p.dateOfBirth, snapshot.generatedAt);
            const appts = hasAppointmentTable ? snapshot.state.Appointment.filter((a) => a.patientId === p.id || (!a.patientId && a.phone === p.phone)).length : null;
            const subLinks = sections.filter((s) => s.subpage).slice(0, 4);
            return (
              <article key={p.id} className={`${card} flex flex-col justify-between p-5 transition hover:border-theme-primary`}>
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Link href={patientHref(p.id)} className="flex min-w-0 items-center gap-3 group">
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-theme-surface-tint text-sm font-bold text-theme-ink group-hover:bg-theme-primary">
                        {patientInitials(p)}
                      </span>
                      <span className="min-w-0">
                        <strong className="block truncate text-sm font-bold text-theme-ink group-hover:underline">{patientFullName(p)}</strong>
                        <span className="mt-0.5 block font-mono text-[11px] font-semibold text-theme-muted">{p.mrn}</span>
                      </span>
                    </Link>
                    <Badge value={p.status} />
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg bg-theme-surface-muted px-3 py-2"><dt className="text-[10px] text-theme-muted">Gender / Age</dt><dd className="font-semibold text-theme-ink">{p.gender} · {age === null ? "—" : `${age} yrs`}</dd></div>
                    <div className="rounded-lg bg-theme-surface-muted px-3 py-2"><dt className="text-[10px] text-theme-muted">Blood group</dt><dd className="font-semibold text-theme-ink">{p.bloodGroup || "—"}</dd></div>
                    <div className="rounded-lg bg-theme-surface-muted px-3 py-2"><dt className="text-[10px] text-theme-muted">Payer</dt><dd className="truncate font-semibold text-theme-ink" title={p.insuranceProvider ?? "Self-Pay"}>{p.insuranceProvider || "Self-Pay"}</dd></div>
                    <div className="rounded-lg bg-theme-surface-muted px-3 py-2"><dt className="text-[10px] text-theme-muted">Registered</dt><dd className="font-semibold text-theme-ink">{formatDate(p.createdAt)}</dd></div>
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-theme-muted">
                    <span className="inline-flex items-center gap-1"><Phone size={11} /> {p.phone}</span>
                    {appts !== null && <span>{appts} appointment{appts === 1 ? "" : "s"}</span>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-theme-border pt-3">
                  <div className="flex flex-wrap gap-2">
                    {subLinks.map((s) => (
                      <Link key={s.key} href={patientHref(p.id, s.subpage)} className="text-[11px] font-semibold text-theme-body hover:text-theme-ink hover:underline">
                        {s.key === "visits" ? "Visits" : s.key === "records" ? "EMR" : s.key === "orders" ? "Orders" : s.label}
                      </Link>
                    ))}
                  </div>
                  <Link href={patientHref(p.id)} className="inline-flex items-center gap-1 text-xs font-bold text-theme-ink hover:underline">
                    Open record <ArrowUpRight size={14} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
