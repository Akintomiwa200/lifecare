import { adapter, getOrganization } from "@/lib/data/adapter";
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

export async function registerPatient(input: {
  firstName: string;
  lastName: string;
  gender: string;
  phone: string;
  dateOfBirth?: string;
  insuranceProvider?: string;
  bloodGroup?: string;
}): Promise<{ patient: Patient; event: RealtimeEvent }> {
  const org = await getOrganization();
  const patients = await adapter.all("Patient");
  const nextMrn = `MRN-${new Date().getUTCFullYear()}-${String(1001 + patients.length)}`;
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
      actor: "Registration Desk",
    }),
  };
}

export async function createVisit(input: {
  patientId: string;
  visitType: string;
  department: string;
  chiefComplaint?: string;
  triageLevel?: string;
}): Promise<{ visit: Visit; event: RealtimeEvent }> {
  const org = await getOrganization();
  const visits = await adapter.all("Visit");
  const visitNumber = `VIS-${String(5000 + visits.length)}`;
  const visit = await adapter.insert("Visit", {
    orgId: org.id,
    patientId: input.patientId,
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
      summary: `${visit.visitNumber} (${visit.visitType}) registered in ${visit.department}`,
      actor: "Registration Desk",
    }),
  };
}

export async function assignBed(input: {
  bedId: string;
  patientId: string;
  visitId?: string;
}): Promise<{ bed: Bed; event: RealtimeEvent }> {
  const org = await getOrganization();
  const bed = await adapter.patch("Bed", input.bedId, {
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
      summary: `Bed ${bed.room}-${bed.bedNumber} assigned in ${bed.ward}`,
      actor: "Bed Management",
    }),
  };
}

export async function releaseBed(bedId: string): Promise<{ bed: Bed; event: RealtimeEvent }> {
  const org = await getOrganization();
  const bed = await adapter.patch("Bed", bedId, {
    status: "CLEANING",
    patientId: null,
    visitId: null,
    updatedAt: new Date().toISOString(),
  });
  if (!bed) throw new Error("Bed not found");
  await adapter.patch("Bed", bedId, { status: "AVAILABLE" });
  return {
    bed: { ...bed, status: "AVAILABLE" },
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "bed-management",
      action: "RELEASE_BED",
      entityType: "Bed",
      entityId: bed.id,
      summary: `Bed ${bed.room}-${bed.bedNumber} released for turnover`,
      actor: "Bed Management",
    }),
  };
}

export async function bookAppointment(input: {
  patientName: string;
  phone: string;
  department: string;
  scheduledAt: string;
  channel?: string;
}): Promise<{ appointment: Appointment; event: RealtimeEvent }> {
  const org = await getOrganization();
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
      actor: "Online Portal",
    }),
  };
}

export async function confirmAppointment(id: string): Promise<{ event: RealtimeEvent }> {
  const org = await getOrganization();
  const appointment = await adapter.patch("Appointment", id, { status: "CONFIRMED" });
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
      actor: "Front Desk",
    }),
  };
}

export async function adjustInventory(input: {
  itemId: string;
  delta: number;
  reason?: string;
}): Promise<{ item: InventoryItem; event: RealtimeEvent }> {
  const org = await getOrganization();
  const items = await adapter.all("InventoryItem");
  const current = items.find((i) => i.id === input.itemId);
  if (!current) throw new Error("Inventory item not found");
  const quantity = Math.max(0, current.quantity + input.delta);
  const item = await adapter.patch("InventoryItem", input.itemId, { quantity });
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
      summary: `${item.name}: ${input.delta > 0 ? "+" : ""}${input.delta} ${item.unit} → ${quantity} (${input.reason ?? "stock movement"})`,
      actor: "Warehouse",
    }),
  };
}

export async function createCrmLead(input: {
  name: string;
  phone: string;
  source: string;
}): Promise<{ lead: CrmLead; event: RealtimeEvent }> {
  const org = await getOrganization();
  const lead = await adapter.insert("CrmLead", {
    orgId: org.id,
    name: input.name,
    phone: input.phone,
    source: input.source,
    stage: "NEW",
    owner: null,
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
      actor: "CRM",
    }),
  };
}
