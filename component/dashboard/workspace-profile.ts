import type { AppRole } from "@/lib/auth/roles";
import type { Snapshot, TableName } from "@/lib/domain/types";

type WorkItem = { id: string; title: string; detail: string; status: string; table: TableName };
type Metric = { label: string; value: number; tone: "blue" | "violet" | "green" | "orange" };
type Profile = {
  title: string;
  queueTitle: string;
  description: string;
  tables: TableName[];
  metrics: (s: Snapshot, day: string) => Metric[];
  items: (s: Snapshot) => WorkItem[];
};

const metric = (label: string, value: number, tone: Metric["tone"]): Metric => ({ label, value, tone });
const items = (table: TableName, rows: { id: string; title: string; detail: string; status: string }[]): WorkItem[] =>
  rows.map((row) => ({ ...row, table }));
const visits = ({ state }: Snapshot) => items("Visit", [...state.Visit].sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt)).map((v) => {
  const patient = state.Patient.find((p) => p.id === v.patientId);
  return { id: v.id, title: patient ? `${patient.firstName} ${patient.lastName}` : v.visitNumber, detail: `${v.visitType} · ${v.department}`, status: v.status };
}));
const orders = (s: Snapshot, pattern?: RegExp) => items("ClinicalOrder", s.state.ClinicalOrder.filter((o) => !pattern || pattern.test(o.orderType)).map((o) => ({
  id: o.id, title: o.name, detail: `${o.orderType} · ${o.priority}`, status: o.status,
})));
const stock = (s: Snapshot) => items("InventoryItem", s.state.InventoryItem.map((i) => ({
  id: i.id, title: i.name, detail: `${i.quantity} ${i.unit} · ${i.location}`, status: i.status,
})));
const invoices = (s: Snapshot) => items("Invoice", s.state.Invoice.map((i) => ({
  id: i.id, title: i.invoiceNumber, detail: i.payer, status: i.status,
})));
const appointments = (s: Snapshot) => items("Appointment", s.state.Appointment.map((a) => ({
  id: a.id, title: a.patientName, detail: `${a.department} · ${a.scheduledAt.slice(0, 10)}`, status: a.status,
})));
const beds = (s: Snapshot) => items("Bed", s.state.Bed.map((b) => ({
  id: b.id, title: `Bed ${b.bedNumber}`, detail: `${b.ward} · Room ${b.room}`, status: b.status,
})));
const todayAppointments = (s: Snapshot, day: string) => s.state.Appointment.filter((a) => a.scheduledAt.slice(0, 10) === day).length;
const careMetrics = (s: Snapshot, day: string) => [
  metric("Appointments today", todayAppointments(s, day), "violet"),
  metric("Patient visits", s.state.Visit.length, "blue"),
  metric("Clinical orders", s.state.ClinicalOrder.length, "green"),
];

export const WORKSPACE_PROFILES: Record<AppRole, Profile> = {
  DOCTOR: { title: "Clinical workspace", queueTitle: "Recent patient visits", description: "Your appointments, patient visits, and clinical work in one place.", tables: ["Appointment", "Visit", "ClinicalOrder", "ClinicalRecord", "Patient"], metrics: careMetrics, items: visits },
  NURSE: { title: "Nursing workspace", queueTitle: "Ward beds", description: "Track bedside care, ward capacity, and patient intake.", tables: ["Bed", "Visit", "ClinicalRecord"], metrics: (s) => [metric("Ward beds", s.state.Bed.length, "blue"), metric("Occupied beds", s.state.Bed.filter((b) => b.patientId).length, "violet"), metric("Patient visits", s.state.Visit.length, "green")], items: beds },
  PHARMACIST: { title: "Pharmacy workspace", queueTitle: "Inventory worklist", description: "Monitor medication stock and dispensing activity.", tables: ["InventoryItem", "ClinicalOrder", "PurchaseOrder"], metrics: (s) => [metric("Stock items", s.state.InventoryItem.length, "blue"), metric("Below reorder level", s.state.InventoryItem.filter((i) => i.quantity <= i.reorderLevel).length, "orange"), metric("Clinical orders", s.state.ClinicalOrder.length, "violet")], items: stock },
  LAB_TECHNICIAN: { title: "Laboratory workspace", queueTitle: "Laboratory orders", description: "Follow laboratory requests and result progress.", tables: ["ClinicalOrder"], metrics: (s) => [metric("Lab orders", orders(s, /lab/i).length, "blue"), metric("Results recorded", s.state.ClinicalOrder.filter((o) => /lab/i.test(o.orderType) && o.result).length, "green"), metric("Orders awaiting result", s.state.ClinicalOrder.filter((o) => /lab/i.test(o.orderType) && !o.result).length, "orange")], items: (s) => orders(s, /lab/i) },
  RADIOLOGIST: { title: "Imaging workspace", queueTitle: "Imaging orders", description: "Review imaging requests and reporting progress.", tables: ["ClinicalOrder"], metrics: (s) => [metric("Imaging orders", orders(s, /imag|radi/i).length, "blue"), metric("Reports recorded", s.state.ClinicalOrder.filter((o) => /imag|radi/i.test(o.orderType) && o.result).length, "green"), metric("Awaiting report", s.state.ClinicalOrder.filter((o) => /imag|radi/i.test(o.orderType) && !o.result).length, "orange")], items: (s) => orders(s, /imag|radi/i) },
  RECEPTIONIST: { title: "Front desk workspace", queueTitle: "Appointment queue", description: "Coordinate arrivals, bookings, and patient intake.", tables: ["Appointment", "Patient", "Visit", "Bed"], metrics: (s, day) => [metric("Appointments today", todayAppointments(s, day), "violet"), metric("Registered patients", s.state.Patient.length, "blue"), metric("Patient visits", s.state.Visit.length, "green")], items: appointments },
  CASHIER: { title: "Cashier workspace", queueTitle: "Invoice queue", description: "Track patient invoices and payment progress.", tables: ["Invoice", "InvoiceLine"], metrics: (s) => [metric("Invoices", s.state.Invoice.length, "blue"), metric("Fully paid", s.state.Invoice.filter((i) => i.paidCents >= i.totalCents).length, "green"), metric("Outstanding", s.state.Invoice.filter((i) => i.paidCents < i.totalCents).length, "orange")], items: invoices },
  ACCOUNTANT: { title: "Finance workspace", queueTitle: "Invoice ledger", description: "Monitor billing, collections, and financial activity.", tables: ["Invoice", "Claim", "Tariff", "PurchaseOrder"], metrics: (s) => [metric("Invoices", s.state.Invoice.length, "blue"), metric("Claims", s.state.Claim.length, "violet"), metric("Purchase orders", s.state.PurchaseOrder.length, "green")], items: invoices },
  HOSPITAL_ADMIN: { title: "Hospital operations", queueTitle: "Recent patient visits", description: "Monitor hospital activity, capacity, and service delivery.", tables: ["Visit", "Bed", "Appointment", "Invoice"], metrics: careMetrics, items: visits },
  SUPER_ADMIN: { title: "Hospital operations", queueTitle: "Recent patient visits", description: "Review activity in the selected hospital workspace.", tables: ["Visit", "Bed", "Appointment", "Invoice"], metrics: careMetrics, items: visits },
};
