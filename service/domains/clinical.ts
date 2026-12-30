import { adapter } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import { canResultOrderType } from "@/lib/auth/permissions";
import type { ClinicalOrder, ClinicalRecord, RealtimeEvent, Visit } from "@/lib/domain/types";
import { assertOrgEntity, requireTenantOrg, type DomainContext } from "./context";

export async function updateVisitStatus(
  visitId: string,
  status: string,
  ctx: DomainContext,
): Promise<{ visit: Visit; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const existing = await assertOrgEntity("Visit", visitId, org.id);
  const visit = await adapter.patch("Visit", existing.id, {
    status,
    dischargedAt: status === "DISCHARGED" ? new Date().toISOString() : null,
  });
  if (!visit) throw new Error("Visit not found");
  return {
    visit,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: ["EMERGENCY", "CRITICAL"].includes(visit.visitType)
        ? "emergency"
        : "outpatient",
      action: "UPDATE_VISIT_STATUS",
      entityType: "Visit",
      entityId: visit.id,
      summary: `${visit.visitNumber} moved to ${status}`,
      actor: ctx.actor,
    }),
  };
}

export async function createOrder(
  input: {
    patientId: string;
    visitId: string;
    orderType: string;
    name: string;
    priority?: string;
    orderedBy: string;
  },
  ctx: DomainContext,
): Promise<{ order: ClinicalOrder; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const patient = await assertOrgEntity("Patient", input.patientId, org.id);
  await assertOrgEntity("Visit", input.visitId, org.id);
  const orderType = input.orderType.toUpperCase();
  const order = await adapter.insert("ClinicalOrder", {
    orgId: org.id,
    patientId: patient.id,
    visitId: input.visitId,
    orderType,
    name: input.name,
    priority: input.priority ?? "ROUTINE",
    status: "ORDERED",
    orderedBy: ctx.actor || input.orderedBy,
    result: null,
    createdAt: new Date().toISOString(),
  });
  return {
    order,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: order.orderType === "RADIOLOGY" ? "ris-integration" : order.orderType === "PHARMACY" ? "pharmacy" : "diagnostic-support",
      action: "CREATE_ORDER",
      entityType: "ClinicalOrder",
      entityId: order.id,
      summary: `${order.priority} ${order.orderType} order: ${order.name}`,
      actor: ctx.actor,
    }),
  };
}

export async function resultOrder(
  orderId: string,
  result: string,
  ctx: DomainContext,
): Promise<{ order: ClinicalOrder; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const current = await assertOrgEntity("ClinicalOrder", orderId, org.id);
  if (!canResultOrderType(ctx.role, current.orderType)) {
    throw new Error(`${ctx.role} role is not permitted to result ${current.orderType} orders.`);
  }
  const order = await adapter.patch("ClinicalOrder", current.id, {
    status: "RESULTED",
    result,
  });
  if (!order) throw new Error("Order not found");
  const actorLabel =
    ctx.role === "PHARMACIST"
      ? ctx.actor
      : order.orderType === "RADIOLOGY"
        ? `${ctx.actor} (RIS)`
        : `${ctx.actor} (LIS)`;
  return {
    order,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: order.orderType === "RADIOLOGY" ? "ris-integration" : order.orderType === "PHARMACY" ? "pharmacy" : "diagnostic-support",
      action: "RESULT_ORDER",
      entityType: "ClinicalOrder",
      entityId: order.id,
      summary: `${order.name} resulted/dispensed via ${order.orderType} workflow`,
      actor: actorLabel,
    }),
  };
}

export async function addEmrNote(
  input: {
    patientId: string;
    visitId: string;
    author: string;
    recordType: string;
    diagnosis: string;
    treatmentPlan?: string;
    vitals?: string;
  },
  ctx: DomainContext,
): Promise<{ record: ClinicalRecord; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const patient = await assertOrgEntity("Patient", input.patientId, org.id);
  await assertOrgEntity("Visit", input.visitId, org.id);
  const record = await adapter.insert("ClinicalRecord", {
    orgId: org.id,
    patientId: patient.id,
    visitId: input.visitId,
    author: ctx.actor || input.author,
    recordType: input.recordType,
    diagnosis: input.diagnosis,
    treatmentPlan: input.treatmentPlan ?? null,
    vitals: input.vitals ?? null,
    recordedAt: new Date().toISOString(),
  });
  return {
    record,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: "electronic-medical-record",
      action: "ADD_EMR_NOTE",
      entityType: "ClinicalRecord",
      entityId: record.id,
      summary: `${record.recordType} note filed: ${record.diagnosis}`,
      actor: ctx.actor,
    }),
  };
}
