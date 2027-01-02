"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { FlaskConical, Plus } from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction, canResultOrderType, tablesForRole } from "@/lib/auth/permissions";
import { formatDateTime, titleCase } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn } from "./ui";
import { patientHref } from "./patient-utils";
import { PatientPageHeading } from "./patient-page-heading";

export function PatientOrders({ patientId, initialNew = false }: { patientId: string; initialNew?: boolean }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const patient = snapshot.state.Patient.find(
    (p) => p.id === patientId && (!viewer.activeOrgId || p.orgId === viewer.activeOrgId),
  );

  const typeOptions = viewer.role === "RADIOLOGIST" ? ["RADIOLOGY"] : ["LAB", "RADIOLOGY", "PHARMACY", "PROCEDURE"];
  const visits = patient
    ? snapshot.state.Visit.filter((v) => v.patientId === patient.id).sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
    : [];
  const orders = patient
    ? snapshot.state.ClinicalOrder.filter((o) => o.patientId === patient.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  const [formOpen, setFormOpen] = useState(initialNew || (orders.length === 0 && canPerformAction(viewer.role, "create_order")));
  const [prevInitialNew, setPrevInitialNew] = useState(initialNew);
  if (prevInitialNew !== initialNew) {
    setPrevInitialNew(initialNew);
    if (initialNew) setFormOpen(true);
  }

  const [visitId, setVisitId] = useState("");
  const [orderType, setOrderType] = useState(typeOptions[0]);
  const [name, setName] = useState("");
  const [priority, setPriority] = useState("ROUTINE");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "RESULTED">("all");
  const [results, setResults] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState("");

  if (!patient) return null;

  const canCreate = canPerformAction(viewer.role, "create_order");
  const canResult = canPerformAction(viewer.role, "result_order");
  const hasClinicalRecords = tablesForRole(viewer.role).includes("ClinicalRecord");
  const effectiveVisitId = visitId && visits.some((v) => v.id === visitId) ? visitId : (visits[0]?.id ?? "");
  const selectedOrderType = typeOptions.includes(orderType) ? orderType : typeOptions[0];

  const presentTypes = Array.from(new Set([...typeOptions, ...orders.map((o) => o.orderType)]));
  const filtered = orders.filter((o) =>
    (typeFilter === "all" || o.orderType === typeFilter) &&
    (statusFilter === "all" || (statusFilter === "RESULTED" ? o.status === "RESULTED" : o.status !== "RESULTED")),
  );
  const selected = filtered.find(o => o.id === selectedId) ?? filtered[0];

  async function submitOrder(e: FormEvent) {
    e.preventDefault();
    if (!patient || !effectiveVisitId || !name.trim()) return;
    const result = await runAction({
      type: "create_order",
      patientId: patient.id,
      visitId: effectiveVisitId,
      orderType: selectedOrderType,
      name: name.trim(),
      priority,
      orderedBy: viewer.name,
    });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) setName("");
  }

  async function submitResult(orderId: string) {
    const resultText = (results[orderId] ?? "").trim();
    if (!resultText) return;
    const result = await runAction({ type: "result_order", orderId, result: resultText });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) setResults((prev) => ({ ...prev, [orderId]: "" }));
  }

  return (
    <div className="grid gap-5">
      <PatientPageHeading patient={patient} title="Orders & results" description="Manage laboratory, radiology, pharmacy and procedure orders." icon={<FlaskConical size={24} />}
        action={canCreate && visits.length > 0 && <button type="button" onClick={() => setFormOpen(!formOpen)} className={primaryBtn}><Plus size={15} /> {formOpen ? "Close order form" : "New clinical order"}</button>} />
      <section className={card + " p-4 sm:p-5"}>

        {canCreate && formOpen && (
          visits.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-theme-border-strong bg-theme-surface-muted/60 p-6 text-center">
              <p className="text-sm font-semibold text-theme-ink">A visit is required before placing clinical orders</p>
              <p className="mt-1 text-xs text-theme-muted">Orders are attached to both the patient and an encounter visit.</p>
              <Link href={`${patientHref(patient.id, "visits")}?new=1`} className={`${primaryBtn} mt-4`}>Register a visit first</Link>
            </div>
          ) : (
            <form onSubmit={(e) => void submitOrder(e)} className="mt-5 rounded-2xl border border-theme-border-strong bg-theme-surface-muted/60 p-5">
              <h3 className="text-sm font-bold text-theme-ink">Place an order for {patient.mrn}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className={fieldLabel}>Visit / encounter
                  <select value={effectiveVisitId} onChange={(e) => setVisitId(e.target.value)} className={inputClass}>
                    {visits.map((v) => <option key={v.id} value={v.id}>{v.visitNumber} · {v.department} · {titleCase(v.status)}</option>)}
                  </select>
                </label>
                <label className={fieldLabel}>Order type
                  <select value={selectedOrderType} onChange={(e) => setOrderType(e.target.value)} className={inputClass}>
                    {typeOptions.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
                  </select>
                </label>
                <label className={`${fieldLabel} lg:col-span-2`}>Order / test name
                  <input required maxLength={160} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Complete Blood Count, Chest X-Ray, Amoxicillin 500mg" className={inputClass} />
                </label>
                <label className={fieldLabel}>Priority
                  <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
                    {["ROUTINE", "URGENT", "STAT"].map((p) => <option key={p} value={p}>{titleCase(p)}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="submit" disabled={busy || !name.trim()} className={primaryBtn}>{busy ? "Placing order…" : "Create order"}</button>
                <span className="text-xs text-theme-muted">Ordered by {viewer.name}</span>
              </div>
            </form>
          )
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by order type">
            {["all", ...presentTypes].map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={typeFilter === t}
                onClick={() => setTypeFilter(t)}
                className={typeFilter === t ? "rounded-full bg-theme-primary px-3 py-1.5 text-xs font-semibold text-theme-ink" : "rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-medium text-theme-body hover:text-theme-ink"}
              >
                {t === "all" ? "All types" : titleCase(t)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by order status">
            {([["all", "All statuses"], ["open", "Open"], ["RESULTED", "Resulted / dispensed"]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={statusFilter === key}
                onClick={() => setStatusFilter(key)}
                className={statusFilter === key ? "rounded-full bg-theme-ink px-3 py-1.5 text-xs font-semibold text-theme-surface" : "rounded-full bg-theme-surface-tint px-3 py-1.5 text-xs font-medium text-theme-body"}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(190px,0.85fr)_minmax(0,1.7fr)]">
        <section className={card + " max-h-[620px] overflow-y-auto"}>
          <h2 className="border-b border-theme-border px-4 py-3 font-bold">Order queue ({filtered.length})</h2>
          {filtered.map(o => <button key={o.id} type="button" aria-pressed={selected?.id === o.id} onClick={() => setSelectedId(o.id)}
            className={"block w-full border-b border-theme-border p-4 text-left " + (selected?.id === o.id ? "bg-theme-accent-soft" : "hover:bg-theme-surface-tint")}>
            <span className="text-xs text-theme-muted">{titleCase(o.orderType)}</span>
            <strong className="mt-1 block text-sm">{o.name}</strong>
            <span className="mt-2 flex flex-wrap items-center gap-2"><Badge value={o.status} /><span className="text-xs text-theme-muted">{formatDateTime(o.createdAt)}</span></span>
          </button>)}
          {!filtered.length && <p className="p-4 text-sm text-theme-muted">No matching orders.</p>}
        </section>
        <section className={card + " min-w-0 p-5"}>
          <h2 className="text-lg font-bold">Order details</h2>
          {selected ? <>
            <div className="mt-3 flex flex-wrap gap-2"><Badge value={selected.priority} /><Badge value={selected.status} /></div>
            <h3 className="mt-3 text-xl font-bold">{selected.name}</h3>
            <dl className="mt-4 grid gap-3 rounded-xl bg-theme-surface-tint p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-theme-muted">Type</dt><dd>{titleCase(selected.orderType)}</dd></div>
              <div><dt className="text-xs text-theme-muted">Encounter</dt><dd>{snapshot.state.Visit.find(v => v.id === selected.visitId)?.visitNumber ?? selected.visitId}</dd></div>
              <div><dt className="text-xs text-theme-muted">Ordered by</dt><dd>{selected.orderedBy}</dd></div>
              <div><dt className="text-xs text-theme-muted">Order date</dt><dd>{formatDateTime(selected.createdAt)}</dd></div>
            </dl>
            <h4 className="mt-4 text-sm font-bold">Result / dispense note</h4>
            <p className="mt-2 whitespace-pre-wrap text-sm text-theme-body">{selected.result || "Awaiting result."}</p>
            {canResult && canResultOrderType(viewer.role, selected.orderType) && selected.status !== "RESULTED" && <form
              onSubmit={e => { e.preventDefault(); void submitResult(selected.id); }} className="mt-4 grid gap-2">
              <label className={fieldLabel}>Result<textarea value={results[selected.id] ?? ""} onChange={e => setResults(prev => ({ ...prev, [selected.id]: e.target.value }))} className={inputClass} rows={3} /></label>
              <button type="submit" disabled={busy || !(results[selected.id] ?? "").trim()} className={primaryBtn + " justify-self-start"}>Save result</button>
            </form>}
          </> : <p className="mt-3 text-sm text-theme-muted">Select an order to see its details.</p>}
        </section>
      </div>

      {hasClinicalRecords && (
        <p className="px-1 text-xs text-theme-muted">
          Need clinical notes for this patient? Open the{" "}
          <Link href={patientHref(patient.id, "records")} className="font-semibold text-theme-body underline underline-offset-2">Medical records</Link>{" "}
          subpage.
        </p>
      )}
    </div>
  );
}
