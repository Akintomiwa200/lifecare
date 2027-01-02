"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { DOMAINS, type ModuleDefinition } from "@/lib/domain/domains";
import { formatDate, formatDateTime, formatMoney, titleCase } from "@/lib/utils/format";
import type { ActionInput } from "@/service";
import type { TableName } from "@/lib/domain/types";
import { canAccessModule, canPerformAction, hasPermission, tablesForRole } from "@/lib/auth/permissions";
import { useLifecare } from "../shared/live-provider";
import { ActionForms } from "../dashboard/action-forms";
import { ActivityFeed } from "../dashboard/activity-feed";
import { OccupancyPanel } from "../dashboard/charts";
import { Badge, Panel, SecondaryButton } from "../ui";
import { RecordBrowser } from "./record-browser";
import { AppointmentsWorkspace } from "./appointments-workspace";
import { PatientRecordWorkspace } from "./patient-record-workspace";

const EXTRA_TABLES: Record<string, TableName[]> = {
  "patient-profile": ["Patient", "Appointment"],
  pharmacy: ["ClinicalOrder", "InventoryItem"],
  catalogue: ["Tariff", "InventoryItem"],
  "bed-management": ["Bed", "Visit"],
  registration: ["Visit", "Patient"],
  "warehouse-inventory": ["InventoryItem", "PurchaseOrder"],
  "online-registration": ["Appointment", "Patient"],
  "healthcare-crm": ["CrmLead"],
  "critical-care": ["Visit", "ClinicalOrder", "ClinicalRecord"],
  "diagnostic-support": ["ClinicalOrder", "Integration"],
  emergency: ["Visit", "ClinicalOrder"],
  "electronic-medical-record": ["ClinicalRecord", "Visit"],
  outpatient: ["Visit", "Appointment"],
  "operating-theatre": ["ClinicalOrder", "Visit"],
  "delivery-room": ["Visit", "ClinicalRecord"],
  inpatient: ["Visit", "Bed"],
  analytics: ["Invoice", "Visit", "RealtimeEvent"],
  configuration: ["ConfigSetting", "Department"],
  security: ["StaffUser", "RealtimeEvent"],
  "data-migration": ["Integration", "RealtimeEvent"],
  "dev-ops": ["Integration", "ConfigSetting"],
  "financial-integration": ["Integration", "Invoice"],
  "lis-integration": ["Integration", "ClinicalOrder"],
  "ris-integration": ["Integration", "ClinicalOrder"],
  purchasing: ["PurchaseOrder", "Supplier"],
  "cashier-patient-billing": ["Invoice", "InvoiceLine"],
  claim: ["Claim", "Invoice"],
  "tariff-management": ["Tariff"],
  dashboard: ["Invoice", "Visit", "RealtimeEvent"],
};

const ACTION_PRESETS: Record<string, ActionInput["type"][]> = {
  "patient-profile": ["register_patient"],
  pharmacy: ["adjust_inventory", "create_order"],
  catalogue: ["create_invoice"],
  "bed-management": ["assign_bed", "release_bed"],
  registration: ["create_visit", "register_patient"],
  "warehouse-inventory": ["adjust_inventory", "create_purchase_order"],
  "online-registration": ["book_appointment", "confirm_appointment"],
  "healthcare-crm": ["register_patient"],
  "critical-care": ["create_order", "result_order", "update_visit_status"],
  "diagnostic-support": ["create_order", "result_order"],
  emergency: ["create_visit", "update_visit_status"],
  "electronic-medical-record": ["add_emr_note"],
  outpatient: ["create_visit", "book_appointment"],
  "operating-theatre": ["create_order", "update_visit_status"],
  "delivery-room": ["create_visit", "add_emr_note"],
  inpatient: ["assign_bed", "update_visit_status", "release_bed"],
  configuration: ["update_setting"],
  security: ["update_setting"],
  "dev-ops": ["sync_integration"],
  "financial-integration": ["sync_integration", "create_invoice"],
  "lis-integration": ["sync_integration", "result_order"],
  "ris-integration": ["sync_integration", "result_order"],
  purchasing: ["create_purchase_order", "adjust_inventory"],
  "cashier-patient-billing": ["create_invoice", "record_payment"],
  claim: ["submit_claim"],
  "tariff-management": ["create_invoice"],
};

function patientName(state: ReturnType<typeof useLifecare>["snapshot"]["state"], id: string | null) {
  const p = state.Patient.find((x) => x.id === id);
  return p ? `${p.firstName} ${p.lastName}` : "—";
}

function patientLink(id: string | null | undefined, label: string) {
  if (!id) return label;
  return (
    <Link href={`/dashboard/patients/${encodeURIComponent(id)}`} className="font-semibold text-teal-700 hover:underline">
      {label}
    </Link>
  );
}

function supplierName(state: ReturnType<typeof useLifecare>["snapshot"]["state"], id: string) {
  return state.Supplier.find((x) => x.id === id)?.name ?? "—";
}

type ColumnDef = {
  key: string;
  label: string;
  render?: (row: Record<string, unknown>) => ReactNode;
};

function columnsFor(
  table: TableName,
  state: ReturnType<typeof useLifecare>["snapshot"]["state"],
): ColumnDef[] {
  const badge = (key: string) => ({
    key,
    label: titleCase(key),
    render: (row: Record<string, unknown>) => <Badge value={String(row[key] ?? "—")} />,
  });
  const money = (key: string) => ({
    key,
    label: titleCase(key),
    render: (row: Record<string, unknown>) => formatMoney(Number(row[key] ?? 0)),
  });
  const dt = (key: string) => ({
    key,
    label: titleCase(key),
    render: (row: Record<string, unknown>) => (
      <span className="font-mono text-[11px]">{formatDateTime(String(row[key] ?? ""))}</span>
    ),
  });

  switch (table) {
    case "Patient":
      return [
        { key: "mrn", label: "MRN" },
        { key: "firstName", label: "First name" },
        { key: "lastName", label: "Last name" },
        { key: "gender", label: "Sex" },
        { key: "phone", label: "Phone" },
        { key: "bloodGroup", label: "Blood" },
        { key: "insuranceProvider", label: "Payer" },
        badge("status"),
      ];
    case "Visit":
      return [
        { key: "visitNumber", label: "Visit" },
        { key: "patientId", label: "Patient", render: (r) => patientLink(r.patientId ? String(r.patientId) : null, patientName(state, String(r.patientId))) },
        { key: "visitType", label: "Type" },
        { key: "department", label: "Department" },
        { key: "triageLevel", label: "Triage" },
        badge("status"),
        dt("arrivedAt"),
      ];
    case "Bed":
      return [
        { key: "ward", label: "Ward" },
        { key: "room", label: "Room" },
        { key: "bedNumber", label: "Bed" },
        badge("status"),
        { key: "patientId", label: "Patient", render: (r) => patientLink(r.patientId ? String(r.patientId) : null, patientName(state, r.patientId ? String(r.patientId) : null)) },
        dt("updatedAt"),
      ];
    case "Appointment":
      return [
        { key: "patientName", label: "Patient", render: (r) => {
          const pid = r.patientId ? String(r.patientId) : (state.Patient.find((p) => p.phone === String(r.phone))?.id ?? null);
          return patientLink(pid, String(r.patientName ?? "—"));
        } },
        { key: "phone", label: "Phone" },
        { key: "department", label: "Department" },
        { key: "channel", label: "Channel" },
        badge("status"),
        dt("scheduledAt"),
      ];
    case "CrmLead":
      return [
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "source", label: "Source" },
        badge("stage"),
        { key: "owner", label: "Owner" },
        { key: "createdAt", label: "Created", render: (r) => formatDate(String(r.createdAt)) },
      ];
    case "ClinicalRecord":
      return [
        { key: "patientId", label: "Patient", render: (r) => patientLink(r.patientId ? String(r.patientId) : null, patientName(state, String(r.patientId))) },
        { key: "recordType", label: "Type" },
        { key: "diagnosis", label: "Diagnosis" },
        { key: "vitals", label: "Vitals" },
        { key: "author", label: "Author" },
        dt("recordedAt"),
      ];
    case "ClinicalOrder":
      return [
        { key: "name", label: "Order" },
        { key: "orderType", label: "Type" },
        { key: "patientId", label: "Patient", render: (r) => patientLink(r.patientId ? String(r.patientId) : null, patientName(state, String(r.patientId))) },
        badge("priority"),
        badge("status"),
        { key: "orderedBy", label: "Ordered by" },
        { key: "result", label: "Result" },
      ];
    case "InventoryItem":
      return [
        { key: "sku", label: "SKU" },
        { key: "name", label: "Item" },
        { key: "category", label: "Category" },
        {
          key: "quantity",
          label: "Stock",
          render: (r) => (
            <span className={Number(r.quantity) <= Number(r.reorderLevel) ? "font-bold text-rose-600" : ""}>
              {String(r.quantity)} {String(r.unit)}
            </span>
          ),
        },
        { key: "reorderLevel", label: "Reorder at" },
        money("unitCostCents"),
        { key: "location", label: "Location" },
        { key: "expiryDate", label: "Expiry", render: (r) => formatDate(String(r.expiryDate)) },
      ];
    case "Tariff":
      return [
        { key: "code", label: "Code" },
        { key: "name", label: "Service" },
        { key: "category", label: "Category" },
        money("priceCents"),
        badge("status"),
      ];
    case "Invoice":
      return [
        { key: "invoiceNumber", label: "Invoice" },
        { key: "patientId", label: "Patient", render: (r) => patientLink(r.patientId ? String(r.patientId) : null, patientName(state, String(r.patientId))) },
        money("totalCents"),
        money("paidCents"),
        { key: "payer", label: "Payer" },
        badge("status"),
        { key: "issuedAt", label: "Issued", render: (r) => formatDate(String(r.issuedAt)) },
      ];
    case "InvoiceLine":
      return [
        { key: "invoiceId", label: "Invoice" },
        { key: "description", label: "Description" },
        { key: "quantity", label: "Qty" },
        money("unitPriceCents"),
        money("totalCents"),
      ];
    case "Claim":
      return [
        { key: "claimNumber", label: "Claim" },
        { key: "invoiceId", label: "Invoice" },
        { key: "insurer", label: "Insurer" },
        money("amountCents"),
        badge("status"),
        { key: "submittedAt", label: "Submitted", render: (r) => formatDate(String(r.submittedAt)) },
      ];
    case "Supplier":
      return [
        { key: "name", label: "Supplier" },
        { key: "contact", label: "Contact" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        badge("status"),
      ];
    case "PurchaseOrder":
      return [
        { key: "poNumber", label: "PO" },
        { key: "supplierId", label: "Supplier", render: (r) => supplierName(state, String(r.supplierId)) },
        money("totalCents"),
        badge("status"),
        { key: "orderedAt", label: "Ordered", render: (r) => formatDate(String(r.orderedAt)) },
      ];
    case "Integration":
      return [
        { key: "name", label: "Integration" },
        { key: "type", label: "Type" },
        { key: "endpoint", label: "Endpoint" },
        badge("status"),
        dt("lastSyncAt"),
      ];
    case "ConfigSetting":
      return [
        { key: "key", label: "Key" },
        { key: "value", label: "Value" },
        { key: "category", label: "Category" },
        dt("updatedAt"),
      ];
    case "StaffUser":
      return [
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "department", label: "Department" },
        { key: "email", label: "Email" },
        badge("status"),
        dt("lastSeenAt"),
      ];
    case "Department":
      return [
        { key: "code", label: "Code" },
        { key: "name", label: "Department" },
        { key: "domain", label: "Domain" },
        { key: "head", label: "Head" },
        badge("status"),
      ];
    case "RealtimeEvent":
      return [
        { key: "summary", label: "Event" },
        { key: "domain", label: "Domain" },
        { key: "module", label: "Module" },
        { key: "actor", label: "Actor" },
        dt("createdAt"),
      ];
    case "Organization":
      return [
        { key: "code", label: "Code" },
        { key: "name", label: "Organization" },
        { key: "type", label: "Type" },
        { key: "city", label: "City" },
        badge("status"),
      ];
  }
}

function useTenantOptions(enabled: boolean): { id: string; name: string; code: string }[] {
  const [options, setOptions] = useState<{ id: string; name: string; code: string }[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void fetch("/api/tenant/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { tenants?: { organization: { id: string; name: string; code: string } }[] } | null) => {
        if (active && data?.tenants) {
          setOptions(data.tenants.map((t) => ({ id: t.organization.id, name: t.organization.name, code: t.organization.code })));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled]);
  return options;
}

export function ModuleWorkspace({ module }: { module: ModuleDefinition }) {
  const { snapshot, viewer, runAction, busy, showToast, switchTenant } = useLifecare();
  const domain = DOMAINS.find((d) => d.id === module.domain)!;
  const allowedTables = new Set(tablesForRole(viewer.role));
  const tables = (Array.from(
    new Set([...module.tables, ...(EXTRA_TABLES[module.slug] ?? [])]),
  ) as TableName[]).filter((t) => allowedTables.has(t));
  const presets = (ACTION_PRESETS[module.slug] ?? []).filter((p) => canPerformAction(viewer.role, p));
  const canSync = hasPermission(viewer.role, "integrations:manage");
  const noTenantContext = viewer.isSuperAdmin && !viewer.activeOrgId;
  const hospitalOptions = useTenantOptions(noTenantContext);

  async function quickSync() {
    if (noTenantContext) {
      showToast({ ok: false, message: "Select a hospital workspace first to sync integrations." });
      return;
    }
    const target = snapshot.state.Integration.find((i) => i.type !== "CONNECTED") ?? snapshot.state.Integration[0];
    if (!target) return;
    const result = await runAction({ type: "sync_integration", integrationId: target.id });
    showToast({ ok: result.ok, message: result.ok ? `✓ ${result.message}` : result.message });
  }

  if (module.slug === "online-registration" && !noTenantContext) {
    return <AppointmentsWorkspace canBook={presets.includes("book_appointment")} canConfirm={presets.includes("confirm_appointment")} />;
  }
  if (["patient-profile", "electronic-medical-record"].includes(module.slug) && !noTenantContext) {
    return <Suspense fallback={<p className="text-sm text-theme-muted">Loading patient record…</p>}>
      <PatientRecordWorkspace canAddNote={canPerformAction(viewer.role, "add_emr_note")} />
    </Suspense>;
  }

  return (
    <div className="space-y-6">
      {noTenantContext && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50 px-5 py-4">
          <div>
            <div className="text-xs font-bold text-violet-900">Platform Overview Mode — Select a Hospital Context</div>
            <p className="mt-0.5 text-xs text-violet-700">
              You are viewing Lifecare as the SaaS owner without a hospital selected. Choose a hospital to load its records and enable live actions.
            </p>
          </div>
          <select
            className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) void switchTenant(e.target.value);
            }}
          >
            <option value="">Choose a hospital…</option>
            {hospitalOptions.map((o) => (
              <option key={o.id} value={o.id}>{o.name} ({o.code})</option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={15} />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: domain.color }}
              />
              {domain.name}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">{module.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canSync && (
            <SecondaryButton onClick={() => void quickSync()} disabled={busy || noTenantContext}>
              Sync Integration
            </SecondaryButton>
          )}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Command Dashboard
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {module.slug === "bed-management" && <OccupancyPanel />}
          {tables.map((table) => {
            const rows = snapshot.state[table] as unknown as Record<string, unknown>[];
            return (
              <Panel
                key={table}
                title={table.replace(/([a-z])([A-Z])/g, "$1 $2")}
                subtitle={`${rows.length} records in this workspace`}
              >
                <RecordBrowser
                  rows={rows}
                  columns={columnsFor(table, snapshot.state)}
                  hrefForRow={
                    table === "Patient"
                      ? (row) => (typeof row.id === "string" && row.id ? `/dashboard/patients/${encodeURIComponent(row.id)}` : null)
                      : undefined
                  }
                />
              </Panel>
            );
          })}
        </div>
        <div className="space-y-5">
          {!noTenantContext && canPerformAction(viewer.role, "book_appointment") && (
            <Link
              href="/modules/patient/online-registration/new"
              className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-5 py-4 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              <span>
                <strong className="block text-sm">New Appointment (full page)</strong>
                <span className="mt-0.5 block font-normal text-teal-700">Select an existing hospital patient and book with full details.</span>
              </span>
              <ArrowUpRight size={18} />
            </Link>
          )}
          <ActionForms
            presets={presets.filter((p) => p !== "book_appointment")}
            title={`${module.name} Actions`}
            subtitle="Persist changes through Prisma and broadcast to every connected screen."
          />
          <ActivityFeed limit={10} />
        </div>
      </div>

      <Panel title="Related Modules" subtitle={`Other capabilities in ${domain.shortName}`}>
        <div className="flex flex-wrap gap-2">
          {domain.modules
            .filter((m) => m.slug !== module.slug && canAccessModule(viewer.role, m.slug))
            .map((m) => (
              <Link
                key={m.slug}
                href={`/modules/${m.domain}/${m.slug}`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:text-teal-700"
              >
                {m.name}
              </Link>
            ))}
        </div>
      </Panel>
    </div>
  );
}
