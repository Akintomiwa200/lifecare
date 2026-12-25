import { adapter, getOrganization } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import { formatMoney } from "@/lib/utils/format";
import type { Claim, Invoice, InvoiceLine, PurchaseOrder, RealtimeEvent } from "@/lib/domain/types";

export async function createInvoice(input: {
  patientId: string;
  visitId?: string;
  tariffId: string;
  payer?: string;
}): Promise<{ invoice: Invoice; line: InvoiceLine; event: RealtimeEvent }> {
  const org = await getOrganization();
  const tariffs = await adapter.all("Tariff");
  const tariff = tariffs.find((t) => t.id === input.tariffId);
  if (!tariff) throw new Error("Tariff not found");
  const invoices = await adapter.all("Invoice");
  const invoiceNumber = `INV-${new Date().getUTCFullYear()}-${String(2100 + invoices.length)}`;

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
      actor: "Cashier",
    }),
  };
}

export async function recordPayment(
  invoiceId: string,
  amountCents: number,
): Promise<{ invoice: Invoice; event: RealtimeEvent }> {
  const org = await getOrganization();
  const invoices = await adapter.all("Invoice");
  const current = invoices.find((i) => i.id === invoiceId);
  if (!current) throw new Error("Invoice not found");
  const paidCents = Math.min(current.totalCents, current.paidCents + amountCents);
  const status = paidCents >= current.totalCents ? "PAID" : "PARTIAL";
  const invoice = await adapter.patch("Invoice", invoiceId, { paidCents, status });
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
      actor: "Cashier",
    }),
  };
}

export async function submitClaim(input: {
  invoiceId: string;
  insurer: string;
}): Promise<{ claim: Claim; event: RealtimeEvent }> {
  const org = await getOrganization();
  const invoices = await adapter.all("Invoice");
  const invoice = invoices.find((i) => i.id === input.invoiceId);
  if (!invoice) throw new Error("Invoice not found");
  const claims = await adapter.all("Claim");
  const claimNumber = `CLM-${new Date().getUTCFullYear()}-${String(800 + claims.length)}`;
  const claim = await adapter.insert("Claim", {
    orgId: org.id,
    invoiceId: invoice.id,
    claimNumber,
    insurer: input.insurer,
    amountCents: invoice.totalCents - invoice.paidCents,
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
      actor: "Claims Office",
    }),
  };
}

export async function createPurchaseOrder(input: {
  supplierId: string;
  totalCents: number;
}): Promise<{ purchaseOrder: PurchaseOrder; event: RealtimeEvent }> {
  const org = await getOrganization();
  const orders = await adapter.all("PurchaseOrder");
  const suppliers = await adapter.all("Supplier");
  const supplier = suppliers.find((s) => s.id === input.supplierId);
  if (!supplier) throw new Error("Supplier not found");
  const purchaseOrder = await adapter.insert("PurchaseOrder", {
    orgId: org.id,
    supplierId: supplier.id,
    poNumber: `PO-${new Date().getUTCFullYear()}-${String(3100 + orders.length)}`,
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
      actor: "Procurement",
    }),
  };
}
