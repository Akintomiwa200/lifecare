import { adapter } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import type {
  Appointment,
  Bed,
  CrmLead,
  InventoryItem,
  Patient,
  RealtimeEvent,
  Visit,
} from "@/lib/domain/types";
import { assertOrgEntity, nextSequence, requireTenantOrg, type DomainContext } from "./context";

export async function registerPatient(
  input: {
    firstName: string;
    lastName: string;
    gender: string;
    phone: string;
    dateOfBirth?: string;
    insuranceProvider?: string;
    bloodGroup?: string;
  },
  ctx: DomainContext,
): Promise<{ patient: Patient; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const patients = await adapter.all("Patient");
  const nextMrn = nextSequence(patients, "mrn", org.id, `MRN-${new Date().getUTCFullYear()}-`, 1001);
  const patient = await adapter.insert("Patient", {
    orgId: org.id,
    mrn: nextMrn,
    firstName: input.firstName,
    lastName: input.lastName,
    dateOfBirth: input.dateOfBirth ?? null,
    gender: input.gender,
    phone: input.phone,
    email: null,
    bloodGroup: input.bloodGroup ?? null,
    insuranceProvider: input.insuranceProvider ?? "Self-Pay",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  });
  return {
    patient,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "patient-profile",
      action: "REGISTER_PATIENT",
      entityType: "Patient",
      entityId: patient.id,
      summary: `${patient.firstName} ${patient.lastName} registered as ${patient.mrn}`,
      actor: ctx.actor,
    }),
  };
}

export async function createVisit(
  input: {
    patientId: string;
    visitType: string;
    department: string;
    chiefComplaint?: string;
    triageLevel?: string;
  },
  ctx: DomainContext,
): Promise<{ visit: Visit; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const patient = await assertOrgEntity("Patient", input.patientId, org.id);
  const visits = await adapter.all("Visit");
  const visitNumber = nextSequence(visits, "visitNumber", org.id, "VIS-", 5000);
  const visit = await adapter.insert("Visit", {
    orgId: org.id,
    patientId: patient.id,
    visitNumber,
    visitType: input.visitType,
    department: input.department,
    status: input.triageLevel ? "TRIAGE" : "REGISTERED",
    triageLevel: input.triageLevel ?? null,
    chiefComplaint: input.chiefComplaint ?? null,
    assignedTo: null,
    arrivedAt: new Date().toISOString(),
    dischargedAt: null,
  });
  return {
    visit,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "registration",
      action: "CREATE_VISIT",
      entityType: "Visit",
      entityId: visit.id,
      summary: `${visit.visitNumber} (${visit.visitType}) registered for ${patient.firstName} ${patient.lastName} in ${visit.department}`,
      actor: ctx.actor,
    }),
  };
}

export async function assignBed(
  input: {
    bedId: string;
    patientId: string;
    visitId?: string;
  },
  ctx: DomainContext,
): Promise<{ bed: Bed; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const existing = await assertOrgEntity("Bed", input.bedId, org.id);
  await assertOrgEntity("Patient", input.patientId, org.id);
  if (input.visitId) await assertOrgEntity("Visit", input.visitId, org.id);
  const bed = await adapter.patch("Bed", existing.id, {
    status: "OCCUPIED",
    patientId: input.patientId,
    visitId: input.visitId ?? null,
    updatedAt: new Date().toISOString(),
  });
  if (!bed) throw new Error("Bed not found");
  return {
    bed,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "bed-management",
      action: "ASSIGN_BED",
      entityType: "Bed",
      entityId: bed.id,
      summary: `Bed ${bed.bedNumber} assigned in ${bed.ward}`,
      actor: ctx.actor,
    }),
  };
}

export async function releaseBed(bedId: string, ctx: DomainContext): Promise<{ bed: Bed; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const existing = await assertOrgEntity("Bed", bedId, org.id);
  const bed = await adapter.patch("Bed", existing.id, {
    status: "AVAILABLE",
    patientId: null,
    visitId: null,
    updatedAt: new Date().toISOString(),
  });
  if (!bed) throw new Error("Bed not found");
  return {
    bed,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "bed-management",
      action: "RELEASE_BED",
      entityType: "Bed",
      entityId: bed.id,
      summary: `Bed ${bed.bedNumber} released for turnover`,
      actor: ctx.actor,
    }),
  };
}

export async function bookAppointment(
  input: {
    patientName: string;
    phone: string;
    department: string;
    scheduledAt: string;
    channel?: string;
  },
  ctx: DomainContext,
): Promise<{ appointment: Appointment; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const appointment = await adapter.insert("Appointment", {
    orgId: org.id,
    patientId: null,
    patientName: input.patientName,
    phone: input.phone,
    department: input.department,
    channel: input.channel ?? "ONLINE",
    status: "BOOKED",
    scheduledAt: input.scheduledAt,
    notes: null,
    createdAt: new Date().toISOString(),
  });
  return {
    appointment,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "online-registration",
      action: "BOOK_APPOINTMENT",
      entityType: "Appointment",
      entityId: appointment.id,
      summary: `${appointment.patientName} booked for ${appointment.department}`,
      actor: ctx.actor,
    }),
  };
}

export async function confirmAppointment(id: string, ctx: DomainContext): Promise<{ event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const existing = await assertOrgEntity("Appointment", id, org.id);
  const appointment = await adapter.patch("Appointment", existing.id, { status: "CONFIRMED" });
  if (!appointment) throw new Error("Appointment not found");
  return {
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "online-registration",
      action: "CONFIRM_APPOINTMENT",
      entityType: "Appointment",
      entityId: appointment.id,
      summary: `Appointment for ${appointment.patientName} confirmed`,
      actor: ctx.actor,
    }),
  };
}

export async function adjustInventory(
  input: {
    itemId: string;
    delta: number;
    reason?: string;
  },
  ctx: DomainContext,
): Promise<{ item: InventoryItem; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const current = await assertOrgEntity("InventoryItem", input.itemId, org.id);
  const quantity = Math.max(0, current.quantity + input.delta);
  const item = await adapter.patch("InventoryItem", current.id, { quantity });
  if (!item) throw new Error("Failed to adjust inventory");
  return {
    item,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: input.delta > 0 ? "warehouse-inventory" : "pharmacy",
      action: "ADJUST_INVENTORY",
      entityType: "InventoryItem",
      entityId: item.id,
      summary: `${item.name}: ${input.delta > 0 ? "+" : ""}${input.delta} ${item.unit} -> ${quantity} (${input.reason ?? "stock movement"})`,
      actor: ctx.actor,
    }),
  };
}

export async function createCrmLead(
  input: {
    name: string;
    phone: string;
    source: string;
  },
  ctx: DomainContext,
): Promise<{ lead: CrmLead; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const lead = await adapter.insert("CrmLead", {
    orgId: org.id,
    name: input.name,
    phone: input.phone,
    source: input.source,
    stage: "NEW",
    owner: ctx.actor,
    notes: null,
    createdAt: new Date().toISOString(),
  });
  return {
    lead,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "healthcare-crm",
      action: "CREATE_LEAD",
      entityType: "CrmLead",
      entityId: lead.id,
      summary: `New ${lead.source} lead: ${lead.name}`,
      actor: ctx.actor,
    }),
  };
}
