import type { LifecareState, Organization } from "../domain/types";

import { getPlan } from "../domain/plans";

export const DEFAULT_ORG: Organization = {
  id: "org_ksatria_01",
  code: "KSH-LAGOS",
  name: "Ksatria Lifecare Hospital & Health System",
  type: "HEALTH_SYSTEM",
  status: "ACTIVE",
  city: "Lagos",
  plan: "ENTERPRISE",
  subscriptionStatus: "ACTIVE",
  subscriptionEndsAt: "2027-01-15T08:00:00.000Z",
  contactEmail: "admin@ksatria.health",
  phone: "+234 803 000 1000",
  address: "14 Marina Road, Victoria Island",
  country: "Nigeria",
  maxStaff: 500,
  autoApproveStaff: true,
  createdAt: "2025-01-15T08:00:00.000Z",
};

export function normalizeOrganization(
  row: Partial<Organization> & Pick<Organization, "id" | "code" | "name">,
): Organization {
  const plan = getPlan(row.plan);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    type: row.type ?? "HOSPITAL",
    status: row.status ?? "ACTIVE",
    city: row.city ?? null,
    plan: plan.id,
    subscriptionStatus: row.subscriptionStatus ?? "ACTIVE",
    subscriptionEndsAt: row.subscriptionEndsAt ?? null,
    contactEmail: row.contactEmail ?? null,
    phone: row.phone ?? null,
    address: row.address ?? null,
    country: row.country ?? "Nigeria",
    maxStaff: typeof row.maxStaff === "number" ? row.maxStaff : plan.maxStaff,
    autoApproveStaff: row.autoApproveStaff ?? true,
    createdAt: row.createdAt ?? new Date().toISOString(),
  };
}

const BASE = Date.now();
const ago = (minutes: number) => new Date(BASE - minutes * 60_000).toISOString();
const ahead = (minutes: number) => new Date(BASE + minutes * 60_000).toISOString();
const dayAgo = (days: number) => ago(days * 1440);

const firstNames = [
  "Adaeze", "Tunde", "Fatima", "Chinedu", "Amina", "Emeka", "Zainab", "Oluwaseun",
  "Ngozi", "Ibrahim", "Bisi", "Kemi", "Musa", "Ifeoma", "Segun", "Halima",
  "Chidi", "Yusuf", "Tolu", "Grace", "Obinna", "Sadiya", "Femi", "Amara",
];
const lastNames = [
  "Okafor", "Adeyemi", "Bello", "Nwosu", "Yusuf", "Okonkwo", "Danladi", "Balogun",
  "Eze", "Mohammed", "Adebayo", "Olawale", "Suleiman", "Umeh", "Afolabi", "Garba",
  "Obi", "Abubakar", "Alabi", "Nwachukwu", "Chukwu", "Idris", "Ogunleye", "Kalu",
];
const genders = ["F", "M"];
const bloodGroups = ["O+", "A+", "B+", "AB+", "O-", "A-"];
const insurers = ["NHIA", "AXA Mansard", "Allianz", "Leadway Health", "Self-Pay"];
const departments = ["General Medicine", "Cardiology", "Paediatrics", "Obstetrics", "Orthopaedics", "Emergency", "ICU", "Radiology", "Surgery"];
const complaints = [
  "Chest pain and shortness of breath",
  "Fever and persistent cough",
  "Abdominal pain",
  "Routine antenatal check-up",
  "Post-operative review",
  "Hypertension follow-up",
  "Acute headache and dizziness",
  "Fracture assessment",
];
const diagnoses = [
  "Essential hypertension",
  "Community-acquired pneumonia",
  "Acute appendicitis",
  "Type 2 diabetes mellitus",
  "Normal pregnancy — 3rd trimester",
  "Acute myocardial infarction",
  "Upper respiratory tract infection",
  "Closed tibial fracture",
];

export function buildSeedState(
  organization: Organization = DEFAULT_ORG,
  options: { includeDemoData?: boolean } = {},
): LifecareState {
  const org = normalizeOrganization(organization);
  const orgId = org.id;
  const includeDemo = options.includeDemoData ?? true;
  const prefix =
    orgId === DEFAULT_ORG.id
      ? ""
      : `${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}_`;
  const rowId = (table: string, index: number | string) =>
    `${table}_${prefix}${index}`;

  const staff = [
    { name: "Dr. Amara Okafor", role: "CHIEF_MEDICAL_OFFICER", department: "General Medicine", email: "a.okafor@lifecare.health" },
    { name: "Dr. Tunde Adeyemi", role: "CARDIOLOGIST", department: "Cardiology", email: "t.adeyemi@lifecare.health" },
    { name: "Dr. Fatima Bello", role: "PAEDIATRICIAN", department: "Paediatrics", email: "f.bello@lifecare.health" },
    { name: "Dr. Chinedu Nwosu", role: "EMERGENCY_PHYSICIAN", department: "Emergency", email: "c.nwosu@lifecare.health" },
    { name: "Dr. Zainab Yusuf", role: "OBSTETRICIAN", department: "Obstetrics", email: "z.yusuf@lifecare.health" },
    { name: "Nurse Kemi Balogun", role: "HEAD_NURSE", department: "ICU", email: "k.balogun@lifecare.health" },
    { name: "Adaeze Eze", role: "HOSPITAL_ADMIN", department: "Administration", email: "a.eze@lifecare.health" },
    { name: "Oluwaseun Alabi", role: "BILLING_MANAGER", department: "Finance", email: "o.alabi@lifecare.health" },
  ].map((s, i) => ({
    id: rowId("staff", i + 1),
    orgId,
    email:
      orgId === DEFAULT_ORG.id
        ? s.email
        : `${s.email.split("@")[0]}@${org.code.toLowerCase().replace(/[^a-z0-9]/g, "")}.lifecare.health`,
    name: s.name,
    role: s.role,
    department: s.department,
    status: "ACTIVE",
    lastSeenAt: ago(i * 9 + 1),
  }));

  const deptRows = departments.map((name, i) => ({
    id: rowId("dept", i + 1),
    orgId,
    code: `DEP-${String(i + 1).padStart(2, "0")}`,
    name,
    domain: ["Emergency", "ICU"].includes(name) ? "clinical" : "patient",
    head: staff[i % staff.length].name,
    status: "ACTIVE",
  }));

  const patients = Array.from({ length: includeDemo ? 24 : 0 }, (_, i) => ({
    id: rowId("pat", String(i + 1).padStart(3, "0")),
    orgId,
    mrn: `MRN-${new Date().getUTCFullYear()}-${String(1001 + i)}`,
    firstName: firstNames[i],
    lastName: lastNames[i],
    dateOfBirth: new Date(1965 + (i * 2) % 45, i % 12, (i % 27) + 1).toISOString(),
    gender: genders[i % 2],
    phone: `+234 80${(300 + i * 7).toString().padStart(3, "0")} ${(1000 + i * 37).toString().slice(0, 4)}`,
    email: `${firstNames[i].toLowerCase()}.${lastNames[i].toLowerCase()}@example.com`,
    bloodGroup: bloodGroups[i % bloodGroups.length],
    insuranceProvider: insurers[i % insurers.length],
    status: "ACTIVE",
    createdAt: dayAgo(30 - i),
  }));

  const visitStatuses = [
    "IN_CONSULT", "TRIAGE", "ADMITTED", "REGISTERED", "IN_CONSULT", "DISCHARGED",
    "ADMITTED", "TRIAGE", "IN_CONSULT", "DISCHARGED", "ADMITTED", "REGISTERED",
  ];
  const visits = Array.from({ length: includeDemo ? 28 : 0 }, (_, i) => {
    const patient = patients[i % patients.length];
    const isEmergency = i % 7 === 0;
    const isIcu = i % 11 === 0;
    const status = visitStatuses[i % visitStatuses.length];
    return {
      id: rowId("vis", String(i + 1).padStart(3, "0")),
      orgId,
      patientId: patient.id,
      visitNumber: `VIS-${String(5000 + i)}`,
      visitType: isIcu ? "CRITICAL" : isEmergency ? "EMERGENCY" : status === "ADMITTED" ? "IPD" : i % 9 === 0 ? "DELIVERY" : "OPD",
      department: isIcu ? "ICU" : isEmergency ? "Emergency" : departments[i % 7],
      status,
      triageLevel: isEmergency ? (i % 3 === 0 ? "LEVEL_1" : "LEVEL_2") : null,
      chiefComplaint: complaints[i % complaints.length],
      assignedTo: staff[i % 6].name,
      arrivedAt: ago(i * 38 + 12),
      dischargedAt: status === "DISCHARGED" ? ago(i * 38) : null,
    };
  });

  const bedWards = ["General Ward A", "General Ward B", "ICU", "Maternity"];
  const beds = Array.from({ length: 32 }, (_, i) => {
    const ward = bedWards[Math.floor(i / 8)];
    const room = String(101 + Math.floor((i % 8) / 2));
    const bedNumber = `${room}-${i % 2 === 0 ? "A" : "B"}`;
    const occupied = includeDemo && [true, false, true, true, false, true, false, true][i % 8];
    const visit = occupied ? visits[i % visits.length] : null;
    return {
      id: rowId("bed", String(i + 1).padStart(2, "0")),
      orgId,
      ward,
      room,
      bedNumber,
      status: occupied ? "OCCUPIED" : i % 9 === 0 ? "CLEANING" : "AVAILABLE",
      patientId: occupied ? visit?.patientId ?? null : null,
      visitId: occupied ? visit?.id ?? null : null,
      updatedAt: ago(i * 15),
    };
  });

  const appointments = Array.from({ length: includeDemo ? 14 : 0 }, (_, i) => ({
    id: rowId("apt", String(i + 1).padStart(2, "0")),
    orgId,
    patientId: i < 8 ? patients[i].id : null,
    patientName: i < 8 ? `${patients[i].firstName} ${patients[i].lastName}` : `${firstNames[(12 + i) % firstNames.length]} ${lastNames[(12 + i) % lastNames.length]}`,
    phone: patients[i].phone,
    department: departments[i % 6],
    channel: i % 3 === 0 ? "ONLINE" : i % 3 === 1 ? "WALK_IN" : "REFERRAL",
    status: ["CONFIRMED", "WAITING", "BOOKED", "COMPLETED"][i % 4],
    scheduledAt: i < 6 ? ahead((i + 1) * 45 - 120) : ago(i * 95 + 20),
    notes: i % 4 === 0 ? "First consultation" : null,
    createdAt: dayAgo(2),
  }));

  const crmLeads = Array.from({ length: includeDemo ? 9 : 0 }, (_, i) => ({
    id: rowId("lead", String(i + 1).padStart(2, "0")),
    orgId,
    name: `${firstNames[8 + i]} ${lastNames[8 + i]}`,
    phone: `+234 80${(700 + i * 11)} ${(2000 + i * 91).toString().slice(0, 4)}`,
    source: ["WEBSITE", "REFERRAL", "CORPORATE", "WALK_IN"][i % 4],
    stage: ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED"][i % 4],
    owner: staff[i % 5].name,
    notes: i % 3 === 0 ? "Corporate health plan enquiry" : null,
    createdAt: dayAgo(i + 1),
  }));

  const emrRecords = Array.from({ length: includeDemo ? 12 : 0 }, (_, i) => ({
    id: rowId("emr", String(i + 1).padStart(2, "0")),
    orgId,
    patientId: patients[i].id,
    visitId: visits[i].id,
    author: staff[i % 6].name,
    recordType: ["CONSULTATION", "PROGRESS_NOTE", "DISCHARGE_SUMMARY", "TRIAGE_NOTE"][i % 4],
    diagnosis: diagnoses[i % diagnoses.length],
    treatmentPlan: "Vitals stable. Continue monitoring and review in 48 hours.",
    vitals: `BP ${118 + i}/${76 + (i % 10)} mmHg · HR ${68 + (i % 22)} bpm · Temp ${36.4 + (i % 5) * 0.2}°C`,
    recordedAt: ago(i * 52 + 8),
  }));

  const orderNames = [
    "Complete Blood Count", "Lipid Profile", "Chest X-Ray", "CT Scan — Head",
    "ECG", "Malaria RDT", "Urinalysis", "Ultrasound — Abdomen",
    "HbA1c", "MRI — Lumbar Spine", "Amoxicillin 500mg", "IV Fluids 1L",
  ];
  const clinicalOrders = Array.from({ length: includeDemo ? 16 : 0 }, (_, i) => ({
    id: rowId("ord", String(i + 1).padStart(2, "0")),
    orgId,
    patientId: patients[i % patients.length].id,
    visitId: visits[i % visits.length].id,
    orderType: i < 8 ? "LAB" : i < 12 ? "RADIOLOGY" : "PHARMACY",
    name: orderNames[i % orderNames.length],
    priority: i % 5 === 0 ? "STAT" : i % 3 === 0 ? "URGENT" : "ROUTINE",
    status: ["ORDERED", "IN_PROGRESS", "RESULTED", "ORDERED"][i % 4],
    orderedBy: staff[i % 6].name,
    result: i % 4 === 2 ? "Within reference range" : null,
    createdAt: ago(i * 27 + 5),
  }));

  const inventoryItems = [
    ["PAR-1001", "Paracetamol 500mg", "Pharmacy", "tablet", 1240, 300, 35, "Pharmacy A", 18],
    ["AMX-1002", "Amoxicillin 500mg", "Pharmacy", "capsule", 420, 150, 90, "Pharmacy A", 22],
    ["AZI-1003", "Azithromycin 250mg", "Pharmacy", "tablet", 88, 120, 240, "Pharmacy A", 19],
    ["IVF-2001", "Normal Saline 1L", "Consumables", "bag", 185, 80, 180, "Central Store", 12],
    ["IVF-2002", "Ringer Lactate 1L", "Consumables", "bag", 64, 60, 195, "Central Store", 11],
    ["SYR-2003", "5mL Disposable Syringe", "Consumables", "unit", 3200, 500, 12, "Central Store", 36],
    ["GLV-2004", "Nitrile Gloves (M)", "Consumables", "box", 140, 50, 2200, "Central Store", 40],
    ["MSK-2005", "Surgical Face Mask", "Consumables", "box", 95, 40, 1500, "Central Store", 28],
    ["SUT-3001", "Absorbable Suture 3/0", "Surgical", "pack", 56, 25, 4800, "Theatre Store", 30],
    ["GZE-3002", "Sterile Gauze Swabs", "Surgical", "pack", 240, 60, 750, "Theatre Store", 24],
    ["REA-4001", "Rapid Antigen Test Kit", "Diagnostics", "kit", 32, 50, 1200, "Lab Store", 14],
    ["REA-4002", "Glucose Test Strips", "Diagnostics", "box", 76, 30, 2600, "Lab Store", 16],
    ["VAC-5001", "Hepatitis B Vaccine", "Vaccines", "dose", 42, 20, 3400, "Cold Chain", 9],
    ["VAC-5002", "BCG Vaccine", "Vaccines", "dose", 18, 15, 2100, "Cold Chain", 8],
    ["OXY-6001", "Oxygen Cylinder 10L", "Equipment", "unit", 14, 5, 45000, "ICU Store", 48],
    ["EKG-6002", "ECG Electrode Pack", "Diagnostics", "pack", 38, 15, 1100, "Lab Store", 26],
  ] as const;

  const inventory = inventoryItems.map((row, i) => ({
    id: rowId("itm", String(i + 1).padStart(2, "0")),
    orgId,
    sku: row[0],
    name: row[1],
    category: row[2],
    unit: row[3],
    quantity: row[4],
    reorderLevel: row[5],
    unitCostCents: row[6],
    location: row[7],
    expiryDate: new Date(BASE + row[8] * 30 * 86_400_000).toISOString(),
    status: "ACTIVE",
  }));

  const tariffRows = [
    ["CON-GEN", "General Consultation", "Consultation", 15000],
    ["CON-SPC", "Specialist Consultation", "Consultation", 25000],
    ["CON-EMG", "Emergency Assessment", "Emergency", 18000],
    ["LAB-CBC", "Complete Blood Count", "Laboratory", 8500],
    ["LAB-LIP", "Lipid Profile", "Laboratory", 14000],
    ["LAB-MAL", "Malaria RDT", "Laboratory", 4500],
    ["IMG-CXR", "Chest X-Ray", "Imaging", 16000],
    ["IMG-CTH", "CT Scan — Head", "Imaging", 65000],
    ["IMG-MRI", "MRI — Lumbar Spine", "Imaging", 95000],
    ["PRC-ECG", "Electrocardiogram (ECG)", "Procedure", 12000],
    ["PRC-SUR", "Minor Surgical Procedure", "Procedure", 45000],
    ["BED-GEN", "General Ward Bed / Day", "Inpatient", 30000],
    ["BED-ICU", "ICU Bed / Day", "Inpatient", 120000],
    ["BED-MAT", "Maternity Suite / Day", "Inpatient", 60000],
  ] as const;

  const tariffs = tariffRows.map((row, i) => ({
    id: rowId("tar", String(i + 1).padStart(2, "0")),
    orgId,
    code: row[0],
    name: row[1],
    category: row[2],
    priceCents: row[3],
    status: "ACTIVE",
  }));

  const invoices = Array.from({ length: includeDemo ? 18 : 0 }, (_, i) => {
    const status = ["PAID", "PAID", "ISSUED", "PARTIAL", "PAID", "OVERDUE"][i % 6];
    const totalCents = tariffs[i % tariffs.length].priceCents + (i % 4) * 8500;
    const paidCents = status === "PAID" ? totalCents : status === "PARTIAL" ? Math.round(totalCents * 0.5) : status === "OVERDUE" ? 0 : 0;
    return {
      id: rowId("inv", String(i + 1).padStart(2, "0")),
      orgId,
      invoiceNumber: `INV-${new Date().getUTCFullYear()}-${String(2100 + i)}`,
      patientId: patients[i % patients.length].id,
      visitId: visits[i % visits.length].id,
      status,
      totalCents,
      paidCents,
      payer: insurers[(i + 1) % insurers.length],
      issuedAt: dayAgo(i % 14),
    };
  });

  const invoiceLines = invoices.map((inv, i) => ({
    id: rowId("invl", String(i + 1).padStart(2, "0")),
    orgId,
    invoiceId: inv.id,
    description: tariffs[i % tariffs.length].name,
    quantity: 1,
    unitPriceCents: inv.totalCents,
    totalCents: inv.totalCents,
  }));

  const claims = Array.from({ length: includeDemo ? 8 : 0 }, (_, i) => ({
    id: rowId("clm", String(i + 1).padStart(2, "0")),
    orgId,
    invoiceId: invoices[i + 2].id,
    claimNumber: `CLM-${new Date().getUTCFullYear()}-${String(800 + i)}`,
    insurer: insurers[(i + 1) % 4],
    amountCents: invoices[i + 2].totalCents,
    status: ["SUBMITTED", "APPROVED", "SUBMITTED", "DRAFT"][i % 4],
    submittedAt: dayAgo(i + 1),
  }));

  const suppliers = [
    ["MedPlus Supply Co.", "Ada Nwankwo", "orders@medplus.ng", "+234 803 220 1100"],
    ["West African Medical", "Ibrahim Sani", "sales@wamedical.ng", "+234 805 441 9900"],
    ["Biocare Diagnostics", "Nina Obi", "supply@biocare.ng", "+234 806 771 3300"],
    ["Surgical Edge Ltd", "Emeka Umeh", "procurement@surgicaledge.ng", "+234 807 665 4400"],
    ["ColdChain Pharma", "Hauwa Aliyu", "dispatch@coldchain.ng", "+234 808 332 8800"],
    ["Hospital Essentials", "Tobi Adeleke", "hello@hospessentials.ng", "+234 809 554 2200"],
  ].map((row, i) => ({
    id: rowId("sup", String(i + 1).padStart(2, "0")),
    orgId,
    name: row[0],
    contact: row[1],
    email: row[2],
    phone: row[3],
    status: "ACTIVE",
  }));

  const purchaseOrders = Array.from({ length: includeDemo ? 8 : 0 }, (_, i) => ({
    id: rowId("po", String(i + 1).padStart(2, "0")),
    orgId,
    supplierId: suppliers[i % suppliers.length].id,
    poNumber: `PO-${new Date().getUTCFullYear()}-${String(3100 + i)}`,
    status: ["APPROVED", "DRAFT", "APPROVED", "SUBMITTED"][i % 4],
    totalCents: (12 + i * 7) * 45_000,
    orderedAt: dayAgo(i + 2),
  }));

  const integrations = [
    ["LIS — LabCore", "LIS", "https://lis.ksatria.health/hl7", "CONNECTED"],
    ["RIS — ScanFlow", "RIS", "https://ris.ksatria.health/dicom", "CONNECTED"],
    ["Financial — ERP Ledger", "FINANCIAL", "https://erp.ksatria.health/api", "CONNECTED"],
    ["NHIA Claims Gateway", "CLAIM", "https://gateway.nhia.gov.ng/v1", "SYNCING"],
    ["Payment — PayStack", "PAYMENT", "https://api.paystack.co", "CONNECTED"],
    ["Identity — NIN Verify", "IDENTITY", "https://verify.nimc.gov.ng", "CONNECTED"],
    ["Data Migration — Legacy HIS", "MIGRATION", "sftp://legacy.ksatria.health", "CONNECTED"],
    ["Observability — OpenTelemetry", "DEVOPS", "https://otel.ksatria.health", "CONNECTED"],
  ].map((row, i) => ({
    id: rowId("int", String(i + 1).padStart(2, "0")),
    orgId,
    name: row[0],
    type: row[1],
    endpoint: row[2],
    status: row[3],
    lastSyncAt: ago(i * 4 + 1),
  }));

  const configSettings = [
    ["general.timezone", "Africa/Lagos", "GENERAL"],
    ["general.currency", "USD", "GENERAL"],
    ["registration.auto_mrn", "true", "REGISTRATION"],
    ["clinical.require_triage", "true", "CLINICAL"],
    ["clinical.emr_mandatory_diagnosis", "true", "CLINICAL"],
    ["billing.auto_invoice_on_discharge", "true", "COMMERCIAL"],
    ["inventory.low_stock_alert", "true", "INVENTORY"],
    ["security.session_timeout_minutes", "30", "SECURITY"],
    ["security.audit_retention_days", "365", "SECURITY"],
    ["realtime.heartbeat_seconds", "15", "IT_CORE"],
  ].map((row, i) => ({
    id: rowId("cfg", String(i + 1).padStart(2, "0")),
    orgId,
    key: row[0],
    value: row[1],
    category: row[2],
    updatedAt: dayAgo(i + 1),
  }));

  const rawEvents = [
    includeDemo && emrRecords[0] ? { domain: "clinical", module: "electronic-medical-record", action: "ADD_EMR_NOTE", entityType: "ClinicalRecord", entityId: emrRecords[0].id, summary: "Consultation note recorded for Adaeze Okafor", actor: "Dr. Amara Okafor", at: 2 } : null,
    includeDemo && visits[0] ? { domain: "patient", module: "registration", action: "CREATE_VISIT", entityType: "Visit", entityId: visits[0].id, summary: `New OPD visit ${visits[0].visitNumber} registered`, actor: "Adaeze Eze", at: 5 } : null,
    includeDemo && invoices[0] ? { domain: "commercial", module: "cashier-patient-billing", action: "RECORD_PAYMENT", entityType: "Invoice", entityId: invoices[0].id, summary: `Payment posted to ${invoices[0].invoiceNumber}`, actor: "Oluwaseun Alabi", at: 9 } : null,
    includeDemo && clinicalOrders[2] ? { domain: "clinical", module: "diagnostic-support", action: "RESULT_ORDER", entityType: "ClinicalOrder", entityId: clinicalOrders[2].id, summary: "Chest X-Ray result returned from LIS", actor: "LIS Bridge", at: 14 } : null,
    beds[0] ? { domain: "patient", module: "bed-management", action: "ASSIGN_BED", entityType: "Bed", entityId: beds[0].id, summary: `Bed 101-A ready in General Ward A at ${org.name}`, actor: "Nurse Kemi Balogun", at: 21 } : null,
    integrations[0] ? { domain: "it-core", module: "lis-integration", action: "SYNC_INTEGRATION", entityType: "Integration", entityId: integrations[0].id, summary: `${integrations[0].name} heartbeat healthy`, actor: "lifecare-core", at: 26 } : null,
    includeDemo && appointments[0] ? { domain: "patient", module: "online-registration", action: "BOOK_APPOINTMENT", entityType: "Appointment", entityId: appointments[0].id, summary: "Online appointment confirmed for General Medicine", actor: "Portal", at: 34 } : null,
    includeDemo && claims[0] ? { domain: "commercial", module: "claim", action: "SUBMIT_CLAIM", entityType: "Claim", entityId: claims[0].id, summary: `${claims[0].claimNumber} submitted to ${claims[0].insurer}`, actor: "Oluwaseun Alabi", at: 42 } : null,
  ].filter((e): e is NonNullable<typeof e> => e !== null);
  const events = rawEvents.map((e, i) => ({
    id: rowId("evt", String(i + 1).padStart(2, "0")),
    orgId,
    domain: e.domain as LifecareState["RealtimeEvent"][number]["domain"],
    module: e.module,
    action: e.action,
    entityType: e.entityType,
    entityId: e.entityId,
    summary: e.summary,
    actor: e.actor,
    createdAt: ago(e.at),
  }));

  return {
    Organization: [org],
    Department: deptRows,
    StaffUser: includeDemo ? staff : [],
    Patient: patients,
    Visit: visits,
    Bed: beds,
    Appointment: appointments,
    CrmLead: crmLeads,
    ClinicalRecord: emrRecords,
    ClinicalOrder: clinicalOrders,
    InventoryItem: inventory,
    Tariff: tariffs,
    Invoice: invoices,
    InvoiceLine: invoiceLines,
    Claim: claims,
    Supplier: suppliers,
    PurchaseOrder: purchaseOrders,
    Integration: integrations,
    ConfigSetting: configSettings,
    RealtimeEvent: events,
  };
}
