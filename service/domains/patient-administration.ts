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

export async function updatePatient(
  input: {
    patientId: string;
    firstName?: string;
    lastName?: string;
    gender?: string;
    phone?: string;
    email?: string;
    dateOfBirth?: string;
    insuranceProvider?: string;
    bloodGroup?: string;
  },
  ctx: DomainContext,
): Promise<{ patient: Patient; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const existing = await assertOrgEntity("Patient", input.patientId, org.id);
  const patch: Partial<Omit<Patient, "id" | "orgId" | "mrn" | "createdAt">> = {};

  if (input.firstName !== undefined) {
    const firstName = input.firstName.trim();
    if (!firstName || firstName.length > 80) throw new Error("First name must be 1–80 characters.");
    patch.firstName = firstName;
  }
  if (input.lastName !== undefined) {
    const lastName = input.lastName.trim();
    if (!lastName || lastName.length > 80) throw new Error("Last name must be 1–80 characters.");
    patch.lastName = lastName;
  }
  if (input.gender !== undefined) {
    const gender = input.gender.trim();
    if (!gender || gender.length > 10) throw new Error("Gender is required (1–10 characters).");
    patch.gender = gender;
  }
  if (input.phone !== undefined) {
    const phone = input.phone.trim();
    if (phone.length < 5 || phone.length > 40) throw new Error("Phone must be 5–40 characters.");
    patch.phone = phone;
  }
  if (input.email !== undefined) {
    const email = input.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address or leave it blank.");
    patch.email = email || null;
  }
  if (input.dateOfBirth !== undefined) {
    const dob = input.dateOfBirth.trim();
    if (!dob) {
      patch.dateOfBirth = null;
    } else {
      const parsed = new Date(dob.length === 10 ? `${dob}T00:00:00.000Z` : dob);
      if (Number.isNaN(parsed.getTime())) throw new Error("Enter a valid date of birth.");
      patch.dateOfBirth = parsed.toISOString();
    }
  }
  if (input.insuranceProvider !== undefined) {
    patch.insuranceProvider = input.insuranceProvider.trim() || null;
  }
  if (input.bloodGroup !== undefined) {
    patch.bloodGroup = input.bloodGroup.trim() || null;
  }

  const patient = await adapter.patch("Patient", existing.id, patch);
  if (!patient) throw new Error("Patient not found in this hospital.");
  return {
    patient,
    event: makeEvent({
      orgId: org.id,
      domain: "patient",
      module: "patient-profile",
      action: "UPDATE_PATIENT",
      entityType: "Patient",
      entityId: patient.id,
      summary: `Patient profile updated for ${patient.firstName} ${patient.lastName} (${patient.mrn})`,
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
    patientId?: string;
    patientName?: string;
    phone?: string;
    department: string;
    scheduledAt: string;
    channel?: string;
    notes?: string;
  },
  ctx: DomainContext,
): Promise<{ appointment: Appointment; event: RealtimeEvent }> {
  const org = await requireTenantOrg(ctx);
  const department = input.department.trim();
  if (!department || department.length > 120) throw new Error("Department is required (1–120 characters).");

  const scheduledDate = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledDate.getTime())) throw new Error("Choose a valid appointment date and time.");

  let patient: Patient | null = null;
  const requestedPatientId = input.patientId?.trim();
  if (requestedPatientId) {
    // Hard requirement: linked patient must exist inside the active hospital tenant.
    patient = await assertOrgEntity("Patient", requestedPatientId, org.id);
  } else {
    const name = input.patientName?.trim() ?? "";
    const phone = input.phone?.trim() ?? "";
    if (name.length < 1 || name.length > 120) throw new Error("Patient name is required (1–120 characters).");
    if (phone.length < 5 || phone.length > 40) throw new Error("Patient phone must be 5–40 characters.");

    // Legacy name/phone booking: auto-link a unique matching hospital patient by phone.
    const digits = phone.replace(/\D/g, "");
    if (digits.length >= 5) {
      const candidates = (await adapter.all("Patient")).filter(
        (p) => p.orgId === org.id && p.phone.replace(/\D/g, "") === digits,
      );
      if (candidates.length === 1) patient = candidates[0];
    }
  }

  const patientName = patient
    ? `${patient.firstName} ${patient.lastName}`.trim()
    : (input.patientName ?? "").trim();
  const phone = patient ? patient.phone : (input.phone ?? "").trim();
  const channel = input.channel?.trim() || "ONLINE";
  const notes = input.notes?.trim() || null;

  const appointment = await adapter.insert("Appointment", {
    orgId: org.id,
    patientId: patient ? patient.id : null,
    patientName,
    phone,
    department,
    channel,
    status: "BOOKED",
    scheduledAt: scheduledDate.toISOString(),
    notes,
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
      summary: `${appointment.patientName}${patient ? ` (${patient.mrn})` : ""} booked for ${appointment.department}`,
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
