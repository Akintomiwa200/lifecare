import type { DomainId } from "./domains";

export type OrgId = string;

export type BaseRow = {
  id: string;
  orgId: string;
};

export type Organization = {
  id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  city: string | null;
  plan: string;
  subscriptionStatus: string;
  subscriptionEndsAt: string | null;
  contactEmail: string | null;
  phone: string | null;
  address: string | null;
  country: string;
  maxStaff: number;
  autoApproveStaff: boolean;
  createdAt: string;
};

export type Department = BaseRow & {
  code: string;
  name: string;
  domain: string;
  head: string | null;
  status: string;
};

export type StaffUser = BaseRow & {
  email: string;
  name: string;
  role: string;
  department: string | null;
  status: string;
  lastSeenAt: string | null;
};

export type Patient = BaseRow & {
  mrn: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  gender: string;
  phone: string;
  email: string | null;
  bloodGroup: string | null;
  insuranceProvider: string | null;
  status: string;
  createdAt: string;
};

export type Visit = BaseRow & {
  patientId: string;
  visitNumber: string;
  visitType: string;
  department: string;
  status: string;
  triageLevel: string | null;
  chiefComplaint: string | null;
  assignedTo: string | null;
  arrivedAt: string;
  dischargedAt: string | null;
};

export type Bed = BaseRow & {
  ward: string;
  room: string;
  bedNumber: string;
  status: string;
  patientId: string | null;
  visitId: string | null;
  updatedAt: string;
};

export type Appointment = BaseRow & {
  patientId: string | null;
  patientName: string;
  phone: string;
  department: string;
  channel: string;
  status: string;
  scheduledAt: string;
  notes: string | null;
  createdAt: string;
};

export type CrmLead = BaseRow & {
  name: string;
  phone: string;
  source: string;
  stage: string;
  owner: string | null;
  notes: string | null;
  createdAt: string;
};

export type ClinicalRecord = BaseRow & {
  patientId: string;
  visitId: string;
  author: string;
  recordType: string;
  diagnosis: string;
  treatmentPlan: string | null;
  vitals: string | null;
  recordedAt: string;
};

export type ClinicalOrder = BaseRow & {
  patientId: string;
  visitId: string;
  orderType: string;
  name: string;
  priority: string;
  status: string;
  orderedBy: string;
  result: string | null;
  createdAt: string;
};

export type InventoryItem = BaseRow & {
  sku: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCostCents: number;
  location: string;
  expiryDate: string | null;
  status: string;
};

export type Tariff = BaseRow & {
  code: string;
  name: string;
  category: string;
  priceCents: number;
  status: string;
};

export type Invoice = BaseRow & {
  invoiceNumber: string;
  patientId: string;
  visitId: string | null;
  status: string;
  totalCents: number;
  paidCents: number;
  payer: string;
  issuedAt: string;
};

export type InvoiceLine = BaseRow & {
  invoiceId: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
};

export type Claim = BaseRow & {
  invoiceId: string;
  claimNumber: string;
  insurer: string;
  amountCents: number;
  status: string;
  submittedAt: string;
};

export type Supplier = BaseRow & {
  name: string;
  contact: string;
  email: string | null;
  phone: string | null;
  status: string;
};

export type PurchaseOrder = BaseRow & {
  supplierId: string;
  poNumber: string;
  status: string;
  totalCents: number;
  orderedAt: string;
};

export type Integration = BaseRow & {
  name: string;
  type: string;
  endpoint: string | null;
  status: string;
  lastSyncAt: string | null;
};

export type ConfigSetting = BaseRow & {
  key: string;
  value: string;
  category: string;
  updatedAt: string;
};

export type RealtimeEvent = BaseRow & {
  domain: DomainId | "system";
  module: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  actor: string;
  createdAt: string;
};

export type TableName =
  | "Organization"
  | "Department"
  | "StaffUser"
  | "Patient"
  | "Visit"
  | "Bed"
  | "Appointment"
  | "CrmLead"
  | "ClinicalRecord"
  | "ClinicalOrder"
  | "InventoryItem"
  | "Tariff"
  | "Invoice"
  | "InvoiceLine"
  | "Claim"
  | "Supplier"
  | "PurchaseOrder"
  | "Integration"
  | "ConfigSetting"
  | "RealtimeEvent";

export type TableRowMap = {
  Organization: Organization;
  Department: Department;
  StaffUser: StaffUser;
  Patient: Patient;
  Visit: Visit;
  Bed: Bed;
  Appointment: Appointment;
  CrmLead: CrmLead;
  ClinicalRecord: ClinicalRecord;
  ClinicalOrder: ClinicalOrder;
  InventoryItem: InventoryItem;
  Tariff: Tariff;
  Invoice: Invoice;
  InvoiceLine: InvoiceLine;
  Claim: Claim;
  Supplier: Supplier;
  PurchaseOrder: PurchaseOrder;
  Integration: Integration;
  ConfigSetting: ConfigSetting;
  RealtimeEvent: RealtimeEvent;
};

export type AnyRow = TableRowMap[TableName];

export type LifecareState = {
  [K in TableName]: TableRowMap[K][];
};

export type Kpi = {
  label: string;
  value: string;
  detail: string;
  trend: string;
  tone: "teal" | "blue" | "amber" | "violet" | "rose" | "emerald";
};

export type Snapshot = {
  mode: "postgres" | "demo";
  organization: Organization;
  generatedAt: string;
  kpis: Kpi[];
  state: LifecareState;
  events: RealtimeEvent[];
  throughput: { label: string; visits: number; revenueCents: number }[];
  occupancy: { ward: string; occupied: number; total: number }[];
  revenueByCategory: { category: string; amountCents: number }[];
};

export type ActionType =
  | "register_patient"
  | "update_patient"
  | "create_visit"
  | "update_visit_status"
  | "assign_bed"
  | "release_bed"
  | "book_appointment"
  | "confirm_appointment"
  | "create_order"
  | "result_order"
  | "add_emr_note"
  | "adjust_inventory"
  | "create_invoice"
  | "record_payment"
  | "submit_claim"
  | "create_purchase_order"
  | "update_setting"
  | "sync_integration";

export type ActionResult = {
  ok: boolean;
  message: string;
  code?: string;
  event?: RealtimeEvent;
  snapshot: Snapshot;
};
