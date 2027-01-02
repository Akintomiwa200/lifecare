import { z } from "zod";
import { adapter, TABLES } from "@/lib/data/adapter";
import { DEFAULT_ORG, normalizeOrganization } from "@/lib/data/seed-data";
import { ensurePlatformBootstrap } from "@/lib/data/provisioning";
import { emitRealtimeEvent } from "@/lib/realtime/event-bus";
import { getModule } from "@/lib/domain/domains";
import type {
  ActionResult,
  ActionType,
  LifecareState,
  RealtimeEvent,
  Snapshot,
  TableName,
} from "@/lib/domain/types";
import { ACTION_PERMISSION, canPerformAction, tablesForRole } from "@/lib/auth/permissions";
import { PERMISSION_LABELS } from "@/lib/auth/permissions";
import { ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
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
  updatePatient,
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
    type: z.literal("update_patient"),
    patientId: z.string().min(1),
    firstName: z.string().max(80).optional(),
    lastName: z.string().max(80).optional(),
    gender: z.string().max(10).optional(),
    phone: z.string().max(40).optional(),
    email: z.string().max(120).optional(),
    dateOfBirth: z.string().max(40).optional(),
    insuranceProvider: z.string().max(120).optional(),
    bloodGroup: z.string().max(20).optional(),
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
    patientId: z.string().optional(),
    patientName: z.string().max(120).optional(),
    phone: z.string().max(40).optional(),
    department: z.string().min(1).max(120),
    scheduledAt: z.string().min(1),
    channel: z.string().max(30).optional(),
    notes: z.string().max(500).optional(),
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

export type ActionContext = {
  orgId: string;
  actor: string;
  role: AppRole;
};

/**
 * Tenant-scoped snapshot. Every table is filtered by orgId; when role is given,
 * tables not granted to that role are stripped before leaving the server.
 */
export async function getSnapshot(
  orgId?: string | null,
  role?: AppRole | null,
): Promise<Snapshot> {
  await ensurePlatformBootstrap();
  const raw = await adapter.getState();
  const orgs = raw.Organization.map((o) => normalizeOrganization(o));
  const organization =
    (orgId ? orgs.find((o) => o.id === orgId) : undefined) ??
    orgs.find((o) => o.id === DEFAULT_ORG.id) ??
    orgs[0] ??
    DEFAULT_ORG;

  const tenantState: LifecareState = { ...raw };
  for (const table of TABLES) {
    if (table === "Organization") {
      tenantState.Organization = [organization];
    } else {
      const rows = raw[table] as { orgId: string }[];
      (tenantState[table] as unknown) = rows.filter((r) => r.orgId === organization.id);
    }
  }

  if (role) {
    const allowed = new Set<TableName>(tablesForRole(role));
    for (const table of TABLES) {
      if (!allowed.has(table)) {
        (tenantState[table] as unknown) = [];
      }
    }
  }

  return buildSnapshot(tenantState, adapter.mode, organization);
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

export async function executeAction(input: unknown, context: ActionContext): Promise<ActionResult> {
  const scopedSnapshot = () => getSnapshot(context.orgId, context.role);

  if (!context?.orgId || !context?.role) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      message: "Authentication and hospital context are required.",
      snapshot: await getSnapshot(DEFAULT_ORG.id, "CASHIER"),
    };
  }

  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: parsed.error.issues[0]?.message ?? "Invalid action payload",
      snapshot: await scopedSnapshot(),
    };
  }

  const action = parsed.data;
  if (!canPerformAction(context.role, action.type)) {
    const needed = ACTION_PERMISSION[action.type];
    return {
      ok: false,
      code: "FORBIDDEN",
      message: `Your role (${ROLE_LABELS[context.role]}) is not permitted to perform "${PERMISSION_LABELS[needed]}".`,
      snapshot: await scopedSnapshot(),
    };
  }

  if (
    action.type === "create_order" &&
    context.role === "RADIOLOGIST" &&
    action.orderType.toUpperCase() !== "RADIOLOGY"
  ) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Radiologists may only create RADIOLOGY orders.",
      snapshot: await scopedSnapshot(),
    };
  }

  const ctx = { orgId: context.orgId, actor: context.actor, role: context.role };
  let event: RealtimeEvent;

  try {
    switch (action.type) {
      case "register_patient":
        event = (await registerPatient(action, ctx)).event;
        break;
      case "update_patient":
        event = (await updatePatient(action, ctx)).event;
        break;
      case "create_visit":
        event = (await createVisit(action, ctx)).event;
        break;
      case "update_visit_status":
        event = (await updateVisitStatus(action.visitId, action.status, ctx)).event;
        break;
      case "assign_bed":
        event = (await assignBed(action, ctx)).event;
        break;
      case "release_bed":
        event = (await releaseBed(action.bedId, ctx)).event;
        break;
      case "book_appointment":
        event = (await bookAppointment(action, ctx)).event;
        break;
      case "confirm_appointment":
        event = (await confirmAppointment(action.appointmentId, ctx)).event;
        break;
      case "create_order":
        event = (await createOrder({ ...action, orderType: action.orderType.toUpperCase() }, ctx)).event;
        break;
      case "result_order":
        event = (await resultOrder(action.orderId, action.result, ctx)).event;
        break;
      case "add_emr_note":
        event = (await addEmrNote(action, ctx)).event;
        break;
      case "adjust_inventory":
        event = (await adjustInventory(action, ctx)).event;
        break;
      case "create_invoice":
        event = (await createInvoice(action, ctx)).event;
        break;
      case "record_payment":
        event = (await recordPayment(action.invoiceId, action.amountCents, ctx)).event;
        break;
      case "submit_claim":
        event = (await submitClaim(action, ctx)).event;
        break;
      case "create_purchase_order":
        event = (await createPurchaseOrder(action, ctx)).event;
        break;
      case "update_setting":
        event = (await updateSetting(action.key, action.value, ctx)).event;
        break;
      case "sync_integration":
        event = (await syncIntegration(action.integrationId, ctx)).event;
        break;
      default:
        throw new Error("Unsupported action");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Action failed";
    return { ok: false, code: "ACTION_FAILED", message, snapshot: await scopedSnapshot() };
  }

  const savedEvent = await recordEvent(event);
  return {
    ok: true,
    message: savedEvent.summary,
    event: savedEvent,
    snapshot: await scopedSnapshot(),
  };
}

export function isActionType(value: string): value is ActionType {
  return actionSchema.options.some((option) => option.shape.type.value === value);
}
