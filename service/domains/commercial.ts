import { adapter } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import { formatMoney } from "@/lib/utils/format";
import type { Claim, Invoice, InvoiceLine, PurchaseOrder, RealtimeEvent } from "@/lib/domain/types";
import { assertOrgEntity, nextSequence, requireTenantOrg, type DomainContext } from "./context";

export async function createInvoice(
  input: {
    patientId: string;
    visitId?: string;
    tariffId: string;
    payer?: string;
  },
  ctx: DomainContext,
): Promise<{ invoice: Invoice; line: InvoiceLine; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const tariff = await assertOrgEntity("Tariff", input.tariffId, org.id);
  await assertOrgEntity("Patient", input.patientId, org.id);
  if (input.visitId) await assertOrgEntity("Visit", input.visitId, org.id);
  const invoices = await adapter.all("Invoice");
  const invoiceNumber = nextSequence(invoices, "invoiceNumber", org.id, `INV-${new Date().getUTCFullYear()}-`, 2100);

  const invoice = await adapter.insert("Invoice", {
    orgId: org.id,
    invoiceNumber,
    patientId: input.patientId,
    visitId: input.visitId ?? null,
    status: "ISSUED",
    totalCents: tariff.priceCents,
    paidCents: 0,
    payer: input.payer ?? "SELF",
    issuedAt: new Date().toISOString(),
  });
  const line = await adapter.insert("InvoiceLine", {
    orgId: org.id,
    invoiceId: invoice.id,
    description: tariff.name,
    quantity: 1,
    unitPriceCents: tariff.priceCents,
    totalCents: tariff.priceCents,
  });
  return {
    invoice,
    line,
    event: makeEvent({
      orgId: org.id,
      domain: "commercial",
      module: "cashier-patient-billing",
      action: "CREATE_INVOICE",
      entityType: "Invoice",
      entityId: invoice.id,
      summary: `${invoice.invoiceNumber} issued for ${tariff.name} (${formatMoney(tariff.priceCents)})`,
      actor: ctx.actor,
    }),
  };
}

export async function recordPayment(
  invoiceId: string,
  amountCents: number,
  ctx: DomainContext,
): Promise<{ invoice: Invoice; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const current = await assertOrgEntity("Invoice", invoiceId, org.id);
  const paidCents = Math.min(current.totalCents, current.paidCents + amountCents);
  const status = paidCents >= current.totalCents ? "PAID" : "PARTIAL";
  const invoice = await adapter.patch("Invoice", current.id, { paidCents, status });
  if (!invoice) throw new Error("Failed to record payment");
  return {
    invoice,
    event: makeEvent({
      orgId: org.id,
      domain: "commercial",
      module: "cashier-patient-billing",
      action: "RECORD_PAYMENT",
      entityType: "Invoice",
      entityId: invoice.id,
      summary: `${formatMoney(amountCents)} posted to ${invoice.invoiceNumber} (${status})`,
      actor: ctx.actor,
    }),
  };
}

export async function submitClaim(
  input: {
    invoiceId: string;
    insurer: string;
  },
  ctx: DomainContext,
): Promise<{ claim: Claim; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const invoice = await assertOrgEntity("Invoice", input.invoiceId, org.id);
  const claims = await adapter.all("Claim");
  const claimNumber = nextSequence(claims, "claimNumber", org.id, `CLM-${new Date().getUTCFullYear()}-`, 800);
  const claim = await adapter.insert("Claim", {
    orgId: org.id,
    invoiceId: invoice.id,
    claimNumber,
    insurer: input.insurer,
    amountCents: Math.max(0, invoice.totalCents - invoice.paidCents),
    status: "SUBMITTED",
    submittedAt: new Date().toISOString(),
  });
  return {
    claim,
    event: makeEvent({
      orgId: org.id,
      domain: "commercial",
      module: "claim",
      action: "SUBMIT_CLAIM",
      entityType: "Claim",
      entityId: claim.id,
      summary: `${claim.claimNumber} submitted to ${claim.insurer} for ${formatMoney(claim.amountCents)}`,
      actor: ctx.actor,
    }),
  };
}

export async function createPurchaseOrder(
  input: {
    supplierId: string;
    totalCents: number;
  },
  ctx: DomainContext,
): Promise<{ purchaseOrder: PurchaseOrder; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const supplier = await assertOrgEntity("Supplier", input.supplierId, org.id);
  const orders = await adapter.all("PurchaseOrder");
  const poNumber = nextSequence(orders, "poNumber", org.id, `PO-${new Date().getUTCFullYear()}-`, 3100);
  const purchaseOrder = await adapter.insert("PurchaseOrder", {
    orgId: org.id,
    supplierId: supplier.id,
    poNumber,
    status: "DRAFT",
    totalCents: input.totalCents,
    orderedAt: new Date().toISOString(),
  });
  return {
    purchaseOrder,
    event: makeEvent({
      orgId: org.id,
      domain: "commercial",
      module: "purchasing",
      action: "CREATE_PURCHASE_ORDER",
      entityType: "PurchaseOrder",
      entityId: purchaseOrder.id,
      summary: `${purchaseOrder.poNumber} raised for ${supplier.name} (${formatMoney(input.totalCents)})`,
      actor: ctx.actor,
    }),
  };
}
