import { adapter, getOrganization } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import type { ClinicalOrder, ClinicalRecord, RealtimeEvent, Visit } from "@/lib/domain/types";

export async function updateVisitStatus(
  visitId: string,
  status: string,
): Promise<{ visit: Visit; event: RealtimeEvent }> {
  const org = await getOrganization();
  const visit = await adapter.patch("Visit", visitId, {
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
      actor: "Care Team",
    }),
  };
}

export async function createOrder(input: {
  patientId: string;
  visitId: string;
  orderType: string;
  name: string;
  priority?: string;
  orderedBy: string;
}): Promise<{ order: ClinicalOrder; event: RealtimeEvent }> {
  const org = await getOrganization();
  const order = await adapter.insert("ClinicalOrder", {
    orgId: org.id,
    patientId: input.patientId,
    visitId: input.visitId,
    orderType: input.orderType,
    name: input.name,
    priority: input.priority ?? "ROUTINE",
    status: "ORDERED",
    orderedBy: input.orderedBy,
    result: null,
    createdAt: new Date().toISOString(),
  });
  return {
    order,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: order.orderType === "RADIOLOGY" ? "ris-integration" : "diagnostic-support",
      action: "CREATE_ORDER",
      entityType: "ClinicalOrder",
      entityId: order.id,
      summary: `${order.priority} ${order.orderType} order: ${order.name}`,
      actor: input.orderedBy,
    }),
  };
}

export async function resultOrder(
  orderId: string,
  result: string,
): Promise<{ order: ClinicalOrder; event: RealtimeEvent }> {
  const org = await getOrganization();
  const order = await adapter.patch("ClinicalOrder", orderId, {
    status: "RESULTED",
    result,
  });
  if (!order) throw new Error("Order not found");
  return {
    order,
    event: makeEvent({
      orgId: org.id,
      domain: "clinical",
      module: "diagnostic-support",
      action: "RESULT_ORDER",
      entityType: "ClinicalOrder",
      entityId: order.id,
      summary: `${order.name} resulted via ${order.orderType} bridge`,
      actor: order.orderType === "RADIOLOGY" ? "RIS Bridge" : "LIS Bridge",
    }),
  };
}

export async function addEmrNote(input: {
  patientId: string;
  visitId: string;
  author: string;
  recordType: string;
  diagnosis: string;
  treatmentPlan?: string;
  vitals?: string;
}): Promise<{ record: ClinicalRecord; event: RealtimeEvent }> {
  const org = await getOrganization();
  const record = await adapter.insert("ClinicalRecord", {
    orgId: org.id,
    patientId: input.patientId,
    visitId: input.visitId,
    author: input.author,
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
      actor: input.author,
    }),
  };
}
