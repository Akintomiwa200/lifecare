"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useLifecare } from "../shared/live-provider";
import { Field, Panel, PrimaryButton, inputClass } from "../ui";
import type { ActionInput } from "@/service";
import type { ActionType } from "@/lib/domain/types";
import { canPerformAction, canResultOrderType } from "@/lib/auth/permissions";

const selectClass = inputClass;

export function ActionForms({
  presets,
  title = "Operational Actions",
  subtitle = "Every submission persists through the service layer and broadcasts to all connected clients.",
}: {
  presets?: readonly string[];
  title?: string;
  subtitle?: string;
}) {
  const { snapshot, runAction, busy, showToast, viewer } = useLifecare();
  const { state } = snapshot;
  const [form, setForm] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  const candidates =
    presets ??
    ([
      "register_patient",
      "create_visit",
      "assign_bed",
      "book_appointment",
      "create_order",
      "add_emr_note",
      "adjust_inventory",
      "create_invoice",
      "record_payment",
      "sync_integration",
      "update_setting",
    ] as const);

  const visible = candidates.filter((type) => canPerformAction(viewer.role, type as ActionType));

  if (visible.length === 0) {
    return (
      <Panel
        title={title}
        subtitle="Your current role has read-only access in this workspace. Ask your Hospital Administrator to update your permissions if you need to perform actions here."
      >
        <p className="text-xs text-slate-500">
          Signed in as <strong>{viewer.roleLabel}</strong>. Actions outside your permission set are blocked by the server.
        </p>
      </Panel>
    );
  }

  const orderTypeOptions =
    viewer.role === "RADIOLOGIST" ? ["RADIOLOGY"] : ["LAB", "RADIOLOGY", "PHARMACY", "PROCEDURE"];
  const orderTypeDefault = viewer.role === "RADIOLOGIST" ? "RADIOLOGY" : (values.orderType ?? "LAB");

  const set = (key: string, value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  async function submit(event: FormEvent, type: ActionInput["type"]) {
    event.preventDefault();
    const result = await runAction({ ...values, type } as ActionInput);
    showToast({ ok: result.ok, message: result.ok ? `✓ ${result.message}` : result.message });
    if (result.ok) setValues({});
  }

  const forms: Record<string, { label: string; fields: ReactField[] }> = {
    register_patient: {
      label: "Register Patient",
      fields: [
        { key: "firstName", label: "First name", placeholder: "Ada" },
        { key: "lastName", label: "Last name", placeholder: "Okafor" },
        { key: "gender", label: "Gender", type: "select", options: ["F", "M"] },
        { key: "phone", label: "Phone", placeholder: "+234 803 000 0000" },
        { key: "bloodGroup", label: "Blood group", type: "select", options: ["O+", "A+", "B+", "AB+", "O-", "A-"] },
        { key: "insuranceProvider", label: "Payer", type: "select", options: ["NHIA", "AXA Mansard", "Allianz", "Leadway Health", "Self-Pay"] },
      ],
    },
    create_visit: {
      label: "Register Visit",
      fields: [
        { key: "patientId", label: "Patient", type: "select", options: state.Patient.slice(0, 24).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName} · ${p.mrn}` })) },
        { key: "visitType", label: "Visit type", type: "select", options: ["OPD", "IPD", "EMERGENCY", "DELIVERY", "CRITICAL"] },
        { key: "department", label: "Department", type: "select", options: state.Department.map((d) => ({ value: d.name, label: d.name })) },
        { key: "chiefComplaint", label: "Chief complaint", placeholder: "Fever, cough" },
        { key: "triageLevel", label: "Triage", type: "select", options: ["", "LEVEL_1", "LEVEL_2", "LEVEL_3"] },
      ],
    },
    assign_bed: {
      label: "Assign Bed",
      fields: [
        { key: "bedId", label: "Available bed", type: "select", options: state.Bed.filter((b) => b.status !== "OCCUPIED").slice(0, 20).map((b) => ({ value: b.id, label: `${b.ward} · ${b.room}-${b.bedNumber}` })) },
        { key: "patientId", label: "Patient", type: "select", options: state.Patient.slice(0, 24).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })) },
        { key: "visitId", label: "Visit (optional)", type: "select", options: [{ value: "", label: "None" }, ...state.Visit.slice(0, 20).map((v) => ({ value: v.id, label: v.visitNumber }))] },
      ],
    },
    create_order: {
      label: "Create Clinical Order",
      fields: [
        { key: "patientId", label: "Patient", type: "select", options: state.Patient.slice(0, 24).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })) },
        { key: "visitId", label: "Visit", type: "select", options: state.Visit.slice(0, 24).map((v) => ({ value: v.id, label: v.visitNumber })) },
        { key: "orderType", label: "Order type", type: "select", options: orderTypeOptions },
        { key: "name", label: "Order name", placeholder: "Complete Blood Count" },
        { key: "priority", label: "Priority", type: "select", options: ["ROUTINE", "URGENT", "STAT"] },
        { key: "orderedBy", label: "Ordered by", type: "select", options: [{ value: viewer.name, label: `${viewer.name} (You)` }, ...state.StaffUser.filter((s) => s.name !== viewer.name).slice(0, 6).map((s) => ({ value: s.name, label: s.name }))] },
      ],
    },
    add_emr_note: {
      label: "Add EMR Note",
      fields: [
        { key: "patientId", label: "Patient", type: "select", options: state.Patient.slice(0, 24).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })) },
        { key: "visitId", label: "Visit", type: "select", options: state.Visit.slice(0, 24).map((v) => ({ value: v.id, label: v.visitNumber })) },
        { key: "author", label: "Clinician", type: "select", options: state.StaffUser.slice(0, 6).map((s) => ({ value: s.name, label: s.name })) },
        { key: "recordType", label: "Record type", type: "select", options: ["CONSULTATION", "PROGRESS_NOTE", "DISCHARGE_SUMMARY", "TRIAGE_NOTE"] },
        { key: "diagnosis", label: "Diagnosis", placeholder: "Primary diagnosis" },
        { key: "vitals", label: "Vitals", placeholder: "BP 120/80 · HR 72" },
        { key: "treatmentPlan", label: "Treatment plan", placeholder: "Plan and follow-up" },
      ],
    },
    adjust_inventory: {
      label: "Stock Movement",
      fields: [
        { key: "itemId", label: "Item", type: "select", options: state.InventoryItem.map((i) => ({ value: i.id, label: `${i.sku} · ${i.name} (${i.quantity})` })) },
        { key: "delta", label: "Quantity delta (+/-)", placeholder: "-5" },
        { key: "reason", label: "Reason", placeholder: "Dispensed to pharmacy" },
      ],
    },
    create_invoice: {
      label: "Issue Invoice",
      fields: [
        { key: "patientId", label: "Patient", type: "select", options: state.Patient.slice(0, 24).map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` })) },
        { key: "tariffId", label: "Tariff", type: "select", options: state.Tariff.map((t) => ({ value: t.id, label: `${t.code} · ${t.name}` })) },
        { key: "payer", label: "Payer", type: "select", options: ["SELF", "NHIA", "AXA Mansard", "Allianz", "Leadway Health"] },
      ],
    },
    record_payment: {
      label: "Post Payment",
      fields: [
        { key: "invoiceId", label: "Invoice", type: "select", options: state.Invoice.slice(0, 24).map((i) => ({ value: i.id, label: `${i.invoiceNumber} · balance $${((i.totalCents - i.paidCents) / 100).toFixed(0)}` })) },
        { key: "amountCents", label: "Amount (cents)", placeholder: "15000" },
      ],
    },
    submit_claim: {
      label: "Submit Insurance Claim",
      fields: [
        { key: "invoiceId", label: "Invoice", type: "select", options: state.Invoice.slice(0, 20).map((i) => ({ value: i.id, label: i.invoiceNumber })) },
        { key: "insurer", label: "Insurer", type: "select", options: ["NHIA", "AXA Mansard", "Allianz", "Leadway Health"] },
      ],
    },
    create_purchase_order: {
      label: "Raise Purchase Order",
      fields: [
        { key: "supplierId", label: "Supplier", type: "select", options: state.Supplier.map((s) => ({ value: s.id, label: s.name })) },
        { key: "totalCents", label: "Estimated total (cents)", placeholder: "250000" },
      ],
    },
    sync_integration: {
      label: "Sync Integration",
      fields: [
        { key: "integrationId", label: "Integration", type: "select", options: state.Integration.map((i) => ({ value: i.id, label: `${i.name} (${i.status})` })) },
      ],
    },
    update_setting: {
      label: "Update Configuration",
      fields: [
        { key: "key", label: "Setting key", type: "select", options: state.ConfigSetting.map((c) => ({ value: c.key, label: c.key })) },
        { key: "value", label: "Value", placeholder: "New value" },
      ],
    },
    update_visit_status: {
      label: "Update Visit Status",
      fields: [
        { key: "visitId", label: "Visit", type: "select", options: state.Visit.slice(0, 24).map((v) => ({ value: v.id, label: `${v.visitNumber} · ${v.status}` })) },
        { key: "status", label: "Status", type: "select", options: ["REGISTERED", "TRIAGE", "IN_CONSULT", "ADMITTED", "DISCHARGED"] },
      ],
    },
    result_order: {
      label: "Result Clinical Order",
      fields: [
        { key: "orderId", label: "Open order", type: "select", options: state.ClinicalOrder.filter((o) => o.status !== "RESULTED" && canResultOrderType(viewer.role, o.orderType)).map((o) => ({ value: o.id, label: `${o.orderType} · ${o.name} · ${o.priority}` })) },
        { key: "result", label: "Result summary", placeholder: "Within reference range" },
      ],
    },
    release_bed: {
      label: "Release Bed",
      fields: [
        { key: "bedId", label: "Occupied bed", type: "select", options: state.Bed.filter((b) => b.status === "OCCUPIED").map((b) => ({ value: b.id, label: `${b.ward} · ${b.room}-${b.bedNumber}` })) },
      ],
    },
    confirm_appointment: {
      label: "Confirm Appointment",
      fields: [
        { key: "appointmentId", label: "Appointment", type: "select", options: state.Appointment.filter((a) => a.status !== "COMPLETED").map((a) => ({ value: a.id, label: `${a.patientName} · ${a.department}` })) },
      ],
    },
  };

  return (
    <Panel title={title} subtitle={subtitle} padding="none" bodyClassName="divide-y divide-slate-100">
        {visible.map((type) => {
          if (type === "book_appointment") {
            return (
              <Link
                key={type}
                href="/modules/patient/online-registration/new"
                className="flex items-center justify-between px-5 py-3 text-left text-xs font-semibold text-teal-700 hover:bg-slate-50"
              >
                <span>Book Appointment — open full booking page</span>
                <span aria-hidden="true">↗</span>
              </Link>
            );
          }
          const spec = forms[type];
          if (!spec) return null;
          const open = form === type;
          return (
            <div key={type}>
              <button
                type="button"
                onClick={() => setForm(open ? null : type)}
                className="flex w-full items-center justify-between px-5 py-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>{spec.label}</span>
                <span className="text-slate-400">{open ? "−" : "+"}</span>
              </button>
              {open && (
                <form
                  onSubmit={(e) => void submit(e, type as ActionInput["type"])}
                  className="grid grid-cols-1 gap-3 bg-slate-50/60 px-5 py-4 sm:grid-cols-2"
                >
                  {spec.fields.map((field) => (
                    <Field key={field.key} id={`action-${type}-${field.key}`} label={field.label} required={field.type !== "select"}>
                      {field.type === "select" ? (
                        <select
                          value={values[field.key] ?? (field.key === "orderType" ? orderTypeDefault : toOption(field.options?.[0]).value)}
                          id={`action-${type}-${field.key}`}
                          onChange={(e) => set(field.key, e.target.value)}
                          className={selectClass}
                        >
                          {(field.options ?? []).map((opt) => {
                            const option = typeof opt === "string" ? { value: opt, label: opt } : opt;
                            return (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <input
                          value={values[field.key] ?? ""}
                          id={`action-${type}-${field.key}`}
                          onChange={(e) => set(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className={inputClass}
                          required
                        />
                      )}
                    </Field>
                  ))}
                  <div className="flex items-end sm:col-span-2">
                    <PrimaryButton type="submit" disabled={busy}>
                      {busy ? "Submitting…" : `Submit · ${spec.label}`}
                    </PrimaryButton>
                  </div>
                </form>
              )}
            </div>
          );
        })}
    </Panel>
  );
}

type FieldOption = { value: string; label: string };

function toOption(opt: string | FieldOption | undefined): FieldOption {
  if (!opt) return { value: "", label: "" };
  return typeof opt === "string" ? { value: opt, label: opt } : opt;
}

type ReactField = {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "select";
  options?: (string | FieldOption)[];
};
