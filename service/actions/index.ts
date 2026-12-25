import { z } from "zod";
import { adapter, getOrganization } from "@/lib/data/adapter";
import { emitRealtimeEvent } from "@/lib/realtime/event-bus";
import { getModule } from "@/lib/domain/domains";
import type { ActionResult, ActionType, RealtimeEvent, Snapshot } from "@/lib/domain/types";
import {
  addEmrNote,
  createOrder,
  resultOrder,
  updateVisitStatus,
} from "../domains/clinical";
import {
  createInvoice,
  createPurchaseOrder,
  recordPayment,
  submitClaim,
} from "../domains/commercial";
import { buildSnapshot } from "../snapshot/metrics";
import {
  adjustInventory,
  assignBed,
  bookAppointment,
  confirmAppointment,
  createVisit,
  releaseBed,
  registerPatient,
} from "../domains/patient-administration";
import { syncIntegration, updateSetting } from "../domains/it-core";

export { adapter } from "@/lib/data/adapter";
export { getModule };

export const actionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("register_patient"),
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
    gender: z.string().min(1).max(10),
    phone: z.string().min(5).max(40),
    dateOfBirth: z.string().optional(),
    insuranceProvider: z.string().optional(),
    bloodGroup: z.string().optional(),
  }),
  z.object({
    type: z.literal("create_visit"),
    patientId: z.string().min(1),
    visitType: z.string().min(1),
    department: z.string().min(1),
    chiefComplaint: z.string().max(300).optional(),
    triageLevel: z.string().optional(),
  }),
  z.object({
    type: z.literal("update_visit_status"),
    visitId: z.string().min(1),
    status: z.string().min(1),
  }),
  z.object({
    type: z.literal("assign_bed"),
    bedId: z.string().min(1),
    patientId: z.string().min(1),
    visitId: z.string().optional(),
  }),
  z.object({
    type: z.literal("release_bed"),
    bedId: z.string().min(1),
  }),
  z.object({
    type: z.literal("book_appointment"),
    patientName: z.string().min(1).max(120),
    phone: z.string().min(5).max(40),
    department: z.string().min(1),
    scheduledAt: z.string().min(1),
    channel: z.string().optional(),
  }),
  z.object({
    type: z.literal("confirm_appointment"),
    appointmentId: z.string().min(1),
  }),
  z.object({
    type: z.literal("create_order"),
    patientId: z.string().min(1),
    visitId: z.string().min(1),
    orderType: z.string().min(1),
    name: z.string().min(1),
    priority: z.string().optional(),
    orderedBy: z.string().min(1),
  }),
  z.object({
    type: z.literal("result_order"),
    orderId: z.string().min(1),
    result: z.string().min(1),
  }),
  z.object({
    type: z.literal("add_emr_note"),
    patientId: z.string().min(1),
    visitId: z.string().min(1),
    author: z.string().min(1),
    recordType: z.string().min(1),
    diagnosis: z.string().min(1),
    treatmentPlan: z.string().optional(),
    vitals: z.string().optional(),
  }),
  z.object({
    type: z.literal("adjust_inventory"),
    itemId: z.string().min(1),
    delta: z.coerce.number().int().min(-10000).max(10000),
    reason: z.string().max(120).optional(),
  }),
  z.object({
    type: z.literal("create_invoice"),
    patientId: z.string().min(1),
    visitId: z.string().optional(),
    tariffId: z.string().min(1),
    payer: z.string().optional(),
  }),
  z.object({
    type: z.literal("record_payment"),
    invoiceId: z.string().min(1),
    amountCents: z.coerce.number().int().positive(),
  }),
  z.object({
    type: z.literal("submit_claim"),
    invoiceId: z.string().min(1),
    insurer: z.string().min(1),
  }),
  z.object({
    type: z.literal("create_purchase_order"),
    supplierId: z.string().min(1),
    totalCents: z.coerce.number().int().positive(),
  }),
  z.object({
    type: z.literal("update_setting"),
    key: z.string().min(1),
    value: z.string().max(300),
  }),
  z.object({
    type: z.literal("sync_integration"),
    integrationId: z.string().min(1),
  }),
]);

export type ActionInput = z.infer<typeof actionSchema>;

export async function getSnapshot(): Promise<Snapshot> {
  const [state, organization] = await Promise.all([
    adapter.getState(),
    getOrganization(),
  ]);
  return buildSnapshot(state, adapter.mode, organization);
}

async function recordEvent(event: RealtimeEvent): Promise<RealtimeEvent> {
  const saved = await adapter.insert("RealtimeEvent", {
    orgId: event.orgId,
    domain: event.domain,
    module: event.module,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    summary: event.summary,
    actor: event.actor,
    createdAt: event.createdAt,
  });
  emitRealtimeEvent(saved);
  return saved;
}

export async function executeAction(input: unknown): Promise<ActionResult> {
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid action payload",
      snapshot: await getSnapshot(),
    };
  }

  const action = parsed.data;
  let event: RealtimeEvent;

  try {
    switch (action.type) {
      case "register_patient":
        event = (await registerPatient(action)).event;
        break;
      case "create_visit":
        event = (await createVisit(action)).event;
        break;
      case "update_visit_status":
        event = (await updateVisitStatus(action.visitId, action.status)).event;
        break;
      case "assign_bed":
        event = (await assignBed(action)).event;
        break;
      case "release_bed":
        event = (await releaseBed(action.bedId)).event;
        break;
      case "book_appointment":
        event = (await bookAppointment(action)).event;
        break;
      case "confirm_appointment":
        event = (await confirmAppointment(action.appointmentId)).event;
        break;
      case "create_order":
        event = (await createOrder(action)).event;
        break;
      case "result_order":
        event = (await resultOrder(action.orderId, action.result)).event;
        break;
      case "add_emr_note":
        event = (await addEmrNote(action)).event;
        break;
      case "adjust_inventory":
        event = (await adjustInventory(action)).event;
        break;
      case "create_invoice":
        event = (await createInvoice(action)).event;
        break;
      case "record_payment":
        event = (await recordPayment(action.invoiceId, action.amountCents)).event;
        break;
      case "submit_claim":
        event = (await submitClaim(action)).event;
        break;
      case "create_purchase_order":
        event = (await createPurchaseOrder(action)).event;
        break;
      case "update_setting":
        event = (await updateSetting(action.key, action.value)).event;
        break;
      case "sync_integration":
        event = (await syncIntegration(action.integrationId)).event;
        break;
      default:
        throw new Error("Unsupported action");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Action failed";
    return { ok: false, message, snapshot: await getSnapshot() };
  }

  const savedEvent = await recordEvent(event);
  return {
    ok: true,
    message: savedEvent.summary,
    event: savedEvent,
    snapshot: await getSnapshot(),
  };
}

export function isActionType(value: string): value is ActionType {
  return actionSchema.options.some((option) => option.shape.type.value === value);
}
