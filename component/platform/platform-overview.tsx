"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Building2, CreditCard, ShieldAlert, Users } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";
import type { Organization, RealtimeEvent } from "@/lib/domain/types";
import { getPlan } from "@/lib/domain/plans";
import { Badge, Panel, StatCard } from "../ui";
import { useLifecare } from "../shared/live-provider";

export type TenantSummaryLocal = {
  organization: Organization;
  staffCount: number;
  authUserCount: number;
  pendingStaffCount: number;
  patientCount: number;
  adminEmail: string | null;
};

export type PlatformOverviewData = {
  tenants: TenantSummaryLocal[];
  totals: {
    hospitals: number;
    activeHospitals: number;
    trialHospitals: number;
    suspendedHospitals: number;
    users: number;
    superAdmins: number;
    hospitalAdmins: number;
    pendingApprovals: number;
    activeSessions: number;
    mrrCents: number;
    patients: number;
  };
  planBreakdown: { plan: string; label: string; count: number; revenueCents: number }[];
  recentEvents: RealtimeEvent[];
};

export function PlatformOverview({ initialOverview }: { initialOverview: PlatformOverviewData }) {
  const router = useRouter();
  const { switchTenant } = useLifecare();
  const { totals, tenants, planBreakdown, recentEvents } = initialOverview;

  async function enterHospital(orgId: string) {
    const ok = await switchTenant(orgId);
    if (ok) {
      router.push("/dashboard");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-theme-ink px-6 py-6 text-white shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-1 text-[11px] font-bold text-violet-300">
            <ShieldAlert size={12} /> SUPER ADMIN · SOFTWARE OWNER
          </div>
          <h2 className="mt-2.5 text-xl font-bold">Lifecare Multi-Tenant SaaS Command Center</h2>
          <p className="mt-1 text-xs text-slate-300">
            You own the platform. Hospitals are isolated tenants — manage plans, suspend tenants, grant roles and enter any hospital workspace live.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/hospitals"
            className="rounded-xl bg-teal-500 px-4 py-2.5 text-xs font-bold text-theme-ink hover:bg-teal-400"
          >
            + New Hospital Tenant
          </Link>
          <Link
            href="/dashboard/users"
            className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
          >
            Manage Global Users
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Hospital Tenants" value={String(totals.hospitals)} detail={`${totals.patients} total patient records`} />
        <StatCard label="Active Subscriptions" value={String(totals.activeHospitals)} detail="Paying / active tenants" trend="healthy" />
        <StatCard label="Trial Tenants" value={String(totals.trialHospitals)} detail="14-day onboarding trials" />
        <StatCard
          label="Suspended Tenants"
          value={String(totals.suspendedHospitals)}
          detail="Sessions revoked & access blocked"
        />
        <StatCard label="Monthly Recurring Revenue" value={formatMoney(totals.mrrCents)} detail="From ACTIVE subscriptions" />
        <StatCard
          label="Accounts / Approvals"
          value={String(totals.users)}
          detail={`${totals.pendingApprovals} pending approval · ${totals.activeSessions} live sessions`}
        />
      </div>

      {/* Plan breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {planBreakdown.map((p) => (
          <div key={p.plan} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <CreditCard size={16} className="text-teal-600" />
                {p.label} Plan
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                {p.count} tenant{p.count === 1 ? "" : "s"}
              </span>
            </div>
            <div className="mt-3 text-xl font-extrabold text-slate-900">{formatMoney(p.revenueCents)}<span className="text-xs font-normal text-slate-500"> /mo MRR</span></div>
            <div className="mt-1 text-[11px] text-slate-500">
              ${getPlan(p.plan).monthlyPriceCents / 100}/mo · up to {getPlan(p.plan).maxStaff} staff seats per hospital
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Hospital Tenants"
          subtitle="Select a hospital to enter its live workspace and operate it in context"
          action={
            <Link href="/dashboard/hospitals" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
              Manage all <ArrowUpRight size={13} />
            </Link>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2.5 font-semibold">Hospital</th>
                  <th className="pb-2.5 font-semibold">Join Code</th>
                  <th className="pb-2.5 font-semibold">Plan</th>
                  <th className="pb-2.5 font-semibold">Subscription</th>
                  <th className="pb-2.5 font-semibold">Staff</th>
                  <th className="pb-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tenants.map((t) => (
                  <tr key={t.organization.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">{t.organization.name}</div>
                      <div className="text-[11px] text-slate-500">{t.organization.city ?? "—"} · {t.adminEmail ?? "No admin"}</div>
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs font-semibold text-teal-700">{t.organization.code}</td>
                    <td className="py-3 pr-3">{getPlan(t.organization.plan).name}</td>
                    <td className="py-3 pr-3"><Badge value={t.organization.subscriptionStatus} /></td>
                    <td className="py-3 pr-3">{t.authUserCount}/{t.organization.maxStaff}</td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => void enterHospital(t.organization.id)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Platform Activity" subtitle="Cross-tenant operational & security events">
          <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {recentEvents.slice(0, 20).map((ev) => (
              <div key={ev.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <p className="text-xs font-medium leading-snug text-slate-800">{ev.summary}</p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><Users size={10} /> {ev.actor}</span>
                  <span>{String(ev.createdAt).slice(11, 19)}</span>
                </div>
              </div>
            ))}
            {recentEvents.length === 0 && <p className="text-xs text-slate-500">No events yet.</p>}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-[11px] text-teal-800">
            <Building2 size={13} /> Real-time updates arrive automatically via SSE across every open browser tab.
          </div>
        </Panel>
      </div>
    </div>
  );
}
