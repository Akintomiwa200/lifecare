"use client";

import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import { MODULES } from "@/lib/domain/domains";
import { formatMoney } from "@/lib/utils/format";
import { accessibleDomains, accessibleModules, tablesForRole } from "@/lib/auth/permissions";
import { ROLE_DESCRIPTIONS, ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import { useLifecare } from "../shared/live-provider";
import { ActivityFeed, DomainHealth } from "./activity-feed";
import {
  OccupancyPanel,
  RevenueMixPanel,
  ThroughputChart,
} from "./charts";
import { ActionForms } from "./action-forms";
import { Badge, DataTable, Panel, StatCard } from "../ui";

export function ExecutiveDashboard() {
  const { snapshot, viewer } = useLifecare();
  const { state, kpis } = snapshot;
  const domains = accessibleDomains(viewer.role);
  const modules = accessibleModules(viewer.role);
  const allowedTables = new Set(tablesForRole(viewer.role));
  const canSeeVisits = allowedTables.has("Visit");
  const canSeeBilling = allowedTables.has("Invoice");
  const visibleKpis = kpis.filter((kpi) => {
    const label = kpi.label.toLowerCase();
    if (!canSeeBilling && (label.includes("revenue") || label.includes("billed") || label.includes("collection") || label.includes("claim"))) {
      return false;
    }
    if (!canSeeVisits && (label.includes("visit") || label.includes("patient") || label.includes("occupancy") || label.includes("bed"))) {
      return false;
    }
    return true;
  });

  const recentVisits = state.Visit.slice(0, 8).map((v) => {
    const patient = state.Patient.find((p) => p.id === v.patientId);
    return {
      ...v,
      patientName: patient ? `${patient.firstName} ${patient.lastName}` : "—",
      mrn: patient?.mrn ?? "—",
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50 via-white to-sky-50 px-5 py-4">
        <div>
          <div className="text-xs font-bold text-slate-900">
            Welcome, {viewer.name} · <span className="text-teal-700">{ROLE_SHORT_LABELS[viewer.role]}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">{ROLE_DESCRIPTIONS[viewer.role]}</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-600">
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold">
            {modules.length} of {MODULES.length} modules enabled
          </span>
          <span className="hidden rounded-full border border-teal-200 bg-teal-50 px-3 py-1 font-semibold text-teal-700 sm:inline">
            {viewer.activeOrgCode ?? "Tenant"}
          </span>
        </div>
      </div>

      {/* KPI row */}
      {visibleKpis.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {visibleKpis.map((kpi) => <StatCard key={kpi.label} label={kpi.label} value={kpi.value} trend={kpi.trend} detail={kpi.detail} />)}
        </div>
      )}

      {/* Domain strip */}
      <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${domains.length >= 3 ? "xl:grid-cols-4" : "xl:grid-cols-2"}`}>
        {domains.map((domain) => (
          <div
            key={domain.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: domain.color }}
                />
                <h3 className="text-xs font-bold text-slate-900">
                  {domain.shortName}
                </h3>
              </div>
              <span className="text-[10px] font-semibold text-slate-400">
                {domain.modules.length} modules
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              {domain.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {domain.modules.slice(0, 4).map((m) => (
                <Link
                  key={m.slug}
                  href={`/modules/${m.domain}/${m.slug}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 hover:border-teal-300 hover:text-teal-700"
                >
                  {m.name}
                  <ArrowUpRight size={10} />
                </Link>
              ))}
              {domain.modules.length > 4 && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
                  +{domain.modules.length - 4}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {(canSeeVisits || canSeeBilling) && <ThroughputChart />}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {canSeeVisits && <OccupancyPanel />}
            {canSeeBilling && <RevenueMixPanel />}
          </div>
          {canSeeVisits ? (
            <Panel
              title="Visit Flow"
              subtitle="Active patient encounters across the hospital"
              action={
                <span className="text-[11px] text-slate-500">
                  {state.Visit.length} total visits
                </span>
              }
            >
              <DataTable
                rows={recentVisits as unknown as Record<string, unknown>[]}
                columns={[
                  { key: "visitNumber", label: "Visit" },
                  { key: "patientName", label: "Patient" },
                  { key: "mrn", label: "MRN" },
                  { key: "visitType", label: "Type" },
                  { key: "department", label: "Department" },
                  {
                    key: "status",
                    label: "Status",
                    render: (row) => <Badge value={String(row.status)} />,
                  },
                  { key: "arrivedAt", label: "Arrived", render: (row) => <span className="font-mono text-[11px]">{String(row.arrivedAt).slice(0, 16).replace("T", " ")}</span> },
                ]}
              />
            </Panel>
          ) : (
            <Panel title="My Work Queue" subtitle="Your permitted workspace data is scoped to your role">
              <p className="text-xs text-slate-600">
                {viewer.role === "CASHIER"
                  ? "Use the Cashier & Patient Billing module below to issue invoices and record payments."
                  : "Open a module from your directory to view and manage the records available to your role."}
              </p>
            </Panel>
          )}
        </div>

        <div className="space-y-5">
          {canSeeBilling && (
            <Panel
              title="Cashier Snapshot"
              subtitle="Live billing and receivables"
              action={<Radio size={14} className="text-teal-600" />}
            >
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Billed", state.Invoice.reduce((s, i) => s + i.totalCents, 0)],
                  ["Collected", state.Invoice.reduce((s, i) => s + i.paidCents, 0)],
                  ["Outstanding", state.Invoice.reduce((s, i) => s + i.totalCents - i.paidCents, 0)],
                  ["Claims in flight", state.Claim.filter((c) => c.status === "SUBMITTED").reduce((s, c) => s + c.amountCents, 0)],
                ].map(([label, amount]) => (
                  <div key={String(label)} className="rounded-lg bg-slate-50 p-3">
                    <div className="text-[10px] uppercase tracking-wide text-slate-500">
                      {label}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {formatMoney(Number(amount))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          <ActivityFeed limit={8} />
          <DomainHealth />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ActionForms />
        </div>
        <Panel
          title="Module Directory"
          subtitle={`${modules.length} of ${MODULES.length} modules enabled for ${ROLE_SHORT_LABELS[viewer.role]}`}
        >
          <div className="max-h-[460px] space-y-1 overflow-y-auto pr-1">
            {modules.map((m) => (
              <Link
                key={m.slug}
                href={`/modules/${m.domain}/${m.slug}`}
                className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: m.accent }}
                  />
                  {m.name}
                </span>
                <ArrowUpRight size={12} className="text-slate-400" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
