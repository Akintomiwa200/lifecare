"use client";

import { useState, type FormEvent } from "react";
import { CreditCard, Plus, Receipt, ShieldCheck, Wallet } from "lucide-react";
import { Badge } from "@/component/ui";
import { canPerformAction, tablesForRole } from "@/lib/auth/permissions";
import { formatDateTime, formatMoney } from "@/lib/utils/format";
import { useLifecare } from "@/component/shared/live-provider";
import { card, fieldLabel, inputClass, primaryBtn } from "./ui";
import { patientFullName } from "./patient-utils";

export function PatientBilling({ patientId, initialNew = false }: { patientId: string; initialNew?: boolean }) {
  const { snapshot, viewer, runAction, busy, showToast } = useLifecare();
  const patient = snapshot.state.Patient.find(
    (p) => p.id === patientId && (!viewer.activeOrgId || p.orgId === viewer.activeOrgId),
  );

  const allowed = tablesForRole(viewer.role);
  const hasLines = allowed.includes("InvoiceLine");
  const hasClaims = allowed.includes("Claim");
  const hasTariffs = allowed.includes("Tariff");

  const invoices = patient
    ? snapshot.state.Invoice.filter((i) => i.patientId === patient.id).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    : [];
  const visits = patient ? snapshot.state.Visit.filter((v) => v.patientId === patient.id) : [];
  const tariffs = hasTariffs ? snapshot.state.Tariff.filter((t) => t.status === "ACTIVE") : [];

  const payerOptions = Array.from(new Set([
    patient?.insuranceProvider || "SELF",
    "SELF",
    "NHIA",
    "AXA Mansard",
    "Allianz",
    "Leadway Health",
  ].filter((x): x is string => Boolean(x))));

  const [formOpen, setFormOpen] = useState(initialNew || (invoices.length === 0 && canPerformAction(viewer.role, "create_invoice")));
  const [prevInitialNew, setPrevInitialNew] = useState(initialNew);
  if (prevInitialNew !== initialNew) {
    setPrevInitialNew(initialNew);
    if (initialNew) setFormOpen(true);
  }

  const [tariffId, setTariffId] = useState("");
  const [visitId, setVisitId] = useState("");
  const [payer, setPayer] = useState(payerOptions[0] ?? "SELF");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [insurers, setInsurers] = useState<Record<string, string>>({});

  if (!patient) return null;

  const canInvoice = canPerformAction(viewer.role, "create_invoice") && hasTariffs;
  const canPay = canPerformAction(viewer.role, "record_payment");
  const canClaim = canPerformAction(viewer.role, "submit_claim") && hasClaims;

  const effectiveTariffId = tariffId && tariffs.some((t) => t.id === tariffId) ? tariffId : (tariffs[0]?.id ?? "");
  const selectedTariff = tariffs.find((t) => t.id === effectiveTariffId);
  const selectedPayer = payerOptions.includes(payer) ? payer : payerOptions[0];

  const totalBilled = invoices.reduce((n, i) => n + i.totalCents, 0);
  const totalPaid = invoices.reduce((n, i) => n + i.paidCents, 0);
  const totalBalance = invoices.reduce((n, i) => n + Math.max(0, i.totalCents - i.paidCents), 0);

  async function submitInvoice(e: FormEvent) {
    e.preventDefault();
    if (!patient || !effectiveTariffId) return;
    const result = await runAction({
      type: "create_invoice",
      patientId: patient.id,
      tariffId: effectiveTariffId,
      payer: selectedPayer || "SELF",
      ...(visitId && visits.some((v) => v.id === visitId) ? { visitId } : {}),
    });
    showToast({ ok: result.ok, message: result.message });
  }

  async function submitPayment(invoiceId: string, balanceCents: number) {
    const raw = amounts[invoiceId];
    const dollars = raw !== undefined ? Number(raw) : balanceCents / 100;
    const amountCents = Math.round(dollars * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      showToast({ ok: false, message: "Enter a payment amount greater than zero." });
      return;
    }
    const result = await runAction({ type: "record_payment", invoiceId, amountCents });
    showToast({ ok: result.ok, message: result.message });
    if (result.ok) setAmounts((prev) => ({ ...prev, [invoiceId]: "" }));
  }

  async function submitClaim(invoiceId: string, fallbackInsurer: string) {
    const insurer = (insurers[invoiceId] ?? fallbackInsurer).trim();
    if (!insurer) {
      showToast({ ok: false, message: "Enter an insurer name to submit a claim." });
      return;
    }
    const result = await runAction({ type: "submit_claim", invoiceId, insurer });
    showToast({ ok: result.ok, message: result.message });
  }

  return (
    <div className="grid gap-5">
      <section className={`${card} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-theme-ink"><Receipt size={18} /> Billing & payments</h2>
            <p className="mt-0.5 text-xs text-theme-muted">Invoices, line items, payments and insurance claims for {patientFullName(patient)} ({patient.mrn}).</p>
          </div>
          {canInvoice && tariffs.length > 0 && (
            <button type="button" onClick={() => setFormOpen(!formOpen)} className={primaryBtn}>
              <Plus size={15} /> {formOpen ? "Close invoice form" : "Issue invoice"}
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total billed", value: formatMoney(totalBilled), sub: `${invoices.length} invoices`, icon: Receipt },
            { label: "Total collected", value: formatMoney(totalPaid), sub: "Payments posted", icon: Wallet },
            { label: "Outstanding balance", value: formatMoney(totalBalance), sub: `${invoices.filter((i) => i.totalCents > i.paidCents).length} unpaid / partial`, icon: CreditCard },
            { label: "Payer on file", value: patient.insuranceProvider || "Self-Pay", sub: "Insurance provider", icon: ShieldCheck },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="rounded-xl bg-theme-surface-muted p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-theme-muted">{s.label} <Icon size={14} className="text-theme-body" /></div>
                <strong className="mt-1.5 block text-lg font-bold text-theme-ink [overflow-wrap:anywhere]">{s.value}</strong>
                <p className="mt-1 text-[11px] text-theme-muted">{s.sub}</p>
              </div>
            );
          })}
        </div>

        {canInvoice && (
          tariffs.length === 0 ? (
            <p className="mt-4 text-xs text-theme-muted">No active tariffs are configured in this hospital, so new invoices cannot be issued right now.</p>
          ) : formOpen ? (
            <form onSubmit={(e) => void submitInvoice(e)} className="mt-5 rounded-2xl border border-theme-border-strong bg-theme-surface-muted/60 p-5">
              <h3 className="text-sm font-bold text-theme-ink">Issue a new invoice</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className={`${fieldLabel} lg:col-span-2`}>Service / Tariff
                  <select value={effectiveTariffId} onChange={(e) => setTariffId(e.target.value)} className={inputClass}>
                    {tariffs.map((t) => <option key={t.id} value={t.id}>{t.code} · {t.name} — {formatMoney(t.priceCents)}</option>)}
                  </select>
                </label>
                <label className={fieldLabel}>Linked visit (optional)
                  <select value={visitId} onChange={(e) => setVisitId(e.target.value)} className={inputClass}>
                    <option value="">No specific visit</option>
                    {visits.map((v) => <option key={v.id} value={v.id}>{v.visitNumber} · {v.department} ({formatDateTime(v.arrivedAt)})</option>)}
                  </select>
                </label>
                <label className={fieldLabel}>Payer
                  <select value={selectedPayer} onChange={(e) => setPayer(e.target.value)} className={inputClass}>
                    {payerOptions.map((p) => <option key={p} value={p}>{p === "SELF" ? "Self-Pay (patient)" : p}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="submit" disabled={busy || !effectiveTariffId} className={primaryBtn}>{busy ? "Issuing…" : `Issue invoice ${selectedTariff ? `(${formatMoney(selectedTariff.priceCents)})` : ""}`}</button>
                <span className="text-xs text-theme-muted">Billed to {patient.mrn} and broadcast to cashier queues.</span>
              </div>
            </form>
          ) : null
        )}
      </section>

      {invoices.length === 0 ? (
        <section className={`${card} p-10 text-center text-sm text-theme-muted`}>No invoices issued for this patient yet.</section>
      ) : (
        <div className="grid gap-4">
          {invoices.map((inv) => {
            const balance = Math.max(0, inv.totalCents - inv.paidCents);
            const lines = hasLines ? snapshot.state.InvoiceLine.filter((l) => l.invoiceId === inv.id) : [];
            const claims = hasClaims ? snapshot.state.Claim.filter((c) => c.invoiceId === inv.id) : [];
            const visit = inv.visitId ? snapshot.state.Visit.find((v) => v.id === inv.visitId) : undefined;
            const defaultInsurer = inv.payer !== "SELF" ? inv.payer : (patient.insuranceProvider || "NHIA");
            return (
              <article key={inv.id} className={`${card} p-5 sm:p-6`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-mono text-sm font-bold text-theme-ink">{inv.invoiceNumber}</h3>
                      <Badge value={inv.status} />
                    </div>
                    <p className="mt-1 text-xs text-theme-muted">
                      Issued {formatDateTime(inv.issuedAt)} · Payer: <strong className="text-theme-body">{inv.payer}</strong>
                      {visit ? ` · Visit ${visit.visitNumber} (${visit.department})` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-right text-xs">
                    <div><div className="text-theme-muted">Total</div><strong className="text-theme-ink">{formatMoney(inv.totalCents)}</strong></div>
                    <div><div className="text-theme-muted">Paid</div><strong className="text-theme-ink">{formatMoney(inv.paidCents)}</strong></div>
                    <div><div className="text-theme-muted">Balance</div><strong className={balance > 0 ? "text-theme-ink" : "text-theme-muted"}>{formatMoney(balance)}</strong></div>
                  </div>
                </div>

                {lines.length > 0 && (
                  <div className="mt-4 overflow-x-auto rounded-xl border border-theme-border">
                    <table className="w-full min-w-[420px] text-left text-xs">
                      <thead className="bg-theme-surface-muted text-theme-muted">
                        <tr><th className="px-3 py-2 font-semibold">Description</th><th className="px-3 py-2 font-semibold">Qty</th><th className="px-3 py-2 font-semibold">Unit price</th><th className="px-3 py-2 font-semibold">Total</th></tr>
                      </thead>
                      <tbody>
                        {lines.map((l) => (
                          <tr key={l.id} className="border-t border-theme-border">
                            <td className="px-3 py-2 text-theme-ink">{l.description}</td>
                            <td className="px-3 py-2">{l.quantity}</td>
                            <td className="px-3 py-2">{formatMoney(l.unitPriceCents)}</td>
                            <td className="px-3 py-2 font-semibold text-theme-ink">{formatMoney(l.totalCents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {(canPay && balance > 0 || canClaim) && (
                  <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-theme-border pt-4">
                    {canPay && balance > 0 && (
                      <form
                        onSubmit={(e) => { e.preventDefault(); void submitPayment(inv.id, balance); }}
                        className="flex flex-wrap items-end gap-2"
                      >
                        <label className="grid gap-1 text-[11px] font-semibold text-theme-body">
                          Record payment ($)
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            aria-label={`Payment amount for ${inv.invoiceNumber}`}
                            value={amounts[inv.id] ?? (balance / 100).toFixed(2)}
                            onChange={(e) => setAmounts((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                            className={`${inputClass} w-32`}
                          />
                        </label>
                        <button type="submit" disabled={busy} className={primaryBtn}>Post payment</button>
                      </form>
                    )}
                    {canClaim && (
                      <form
                        onSubmit={(e) => { e.preventDefault(); void submitClaim(inv.id, defaultInsurer); }}
                        className="flex flex-wrap items-end gap-2"
                      >
                        <label className="grid gap-1 text-[11px] font-semibold text-theme-body">
                          Insurance claim insurer
                          <input
                            aria-label={`Insurer for ${inv.invoiceNumber}`}
                            value={insurers[inv.id] ?? defaultInsurer}
                            onChange={(e) => setInsurers((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                            className={`${inputClass} w-44`}
                          />
                        </label>
                        <button type="submit" disabled={busy} className={primaryBtn}>Submit claim</button>
                      </form>
                    )}
                  </div>
                )}

                {claims.length > 0 && (
                  <div className="mt-4">
                    <div className="text-[11px] font-semibold text-theme-muted">Submitted claims</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {claims.map((c) => (
                        <span key={c.id} className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-theme-surface-muted px-3 py-1.5 text-xs">
                          <strong className="font-mono text-theme-ink">{c.claimNumber}</strong>
                          <span className="text-theme-muted">{c.insurer} · {formatMoney(c.amountCents)}</span>
                          <Badge value={c.status} />
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
