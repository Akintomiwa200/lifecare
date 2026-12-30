"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Sparkles } from "lucide-react";
import { PLANS, getPlan } from "@/lib/domain/plans";
import type { Organization } from "@/lib/domain/types";
import type { TenantSummary } from "@/lib/auth/types";
import { formatMoney } from "@/lib/utils/format";
import { Badge, Panel, StatCard } from "../ui";
import { useLifecare } from "../shared/live-provider";

export function SubscriptionsClient({
  mode,
  tenants,
  organization,
  activeStaffCount,
}: {
  mode: "platform" | "tenant";
  tenants: TenantSummary[];
  organization: Organization | null;
  activeStaffCount: number;
}) {
  const router = useRouter();
  const { showToast, switchTenant, viewer } = useLifecare();
  const [busyOrg, setBusyOrg] = useState<string | null>(null);

  async function changeTenantSubscription(orgId: string, patch: Record<string, unknown>, label: string) {
    setBusyOrg(orgId);
    try {
      const res = await fetch(`/api/platform/tenants/${orgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Subscription update failed." });
        return;
      }
      showToast({ ok: true, message: `${label} — updated live.` });
      router.refresh();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setBusyOrg(null);
    }
  }

  if (mode === "tenant") {
    if (!organization) {
      return (
        <Panel title="Select a Hospital Tenant" subtitle="Choose a hospital workspace to inspect its subscription">
          <p className="text-xs text-slate-600">Use the tenant switcher in the top bar to open a hospital.</p>
        </Panel>
      );
    }
    const currentPlan = getPlan(organization.plan);
    const usagePct = Math.min(100, Math.round((activeStaffCount / Math.max(1, organization.maxStaff)) * 100));
    const canEditBilling = viewer.isSuperAdmin;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Panel title="Current Plan" subtitle={organization.name}>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-extrabold text-slate-900">{currentPlan.name}</div>
              <Badge value={organization.subscriptionStatus} />
            </div>
            <div className="mt-2 text-sm font-semibold text-teal-700">
              {formatMoney(currentPlan.monthlyPriceCents)} <span className="font-normal text-slate-500">/ month</span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Subscription ends:{" "}
              {organization.subscriptionEndsAt ? String(organization.subscriptionEndsAt).slice(0, 10) : "No expiry set"}
            </p>
          </Panel>

          <Panel title="Staff Seat Usage" subtitle={`Join code ${organization.code}`}>
            <div className="text-2xl font-extrabold text-slate-900">
              {activeStaffCount} <span className="text-sm font-normal text-slate-500">/ {organization.maxStaff} active seats</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${usagePct}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Staff cannot self-join beyond this seat cap.{" "}
              <Link href="/dashboard/staff" className="font-semibold text-teal-700 hover:underline">
                Manage staff →
              </Link>
            </p>
          </Panel>

          <Panel title="Billing Control" subtitle="Who can change plan & billing status">
            {canEditBilling ? (
              <div className="space-y-2 text-xs text-slate-600">
                <p>You are acting as the Lifecare platform owner. Change plan below — updates broadcast to this tenant immediately.</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {PLANS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={busyOrg === organization.id || organization.plan === p.id}
                      onClick={() => void changeTenantSubscription(organization.id, { plan: p.id }, `Plan changed to ${p.name}`)}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {organization.plan === p.id ? `${p.name} (Current)` : `Switch to ${p.name}`}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-slate-600">
                Hospital Admins manage hospital profile and staff inside their plan limits. Plan upgrades, downgrades and renewals are handled by the{" "}
                <strong>Lifecare SaaS Owner (Super Admin)</strong> to keep platform billing consistent.
              </p>
            )}
          </Panel>
        </div>

        <PlanCards currentPlanId={organization.plan} />
      </div>
    );
  }

  // Platform-wide subscriptions mode (Super Admin)
  const mrrCents = tenants
    .filter((t) => t.organization.subscriptionStatus === "ACTIVE")
    .reduce((s, t) => s + getPlan(t.organization.plan).monthlyPriceCents, 0);
  const trialCount = tenants.filter((t) => t.organization.subscriptionStatus === "TRIAL").length;
  const activeCount = tenants.filter((t) => t.organization.subscriptionStatus === "ACTIVE").length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="MRR (Active Subscriptions)" value={formatMoney(mrrCents)} detail="Recurring monthly platform revenue" />
        <StatCard label="Paying Tenants (ACTIVE)" value={String(activeCount)} detail="Full-price active subscriptions" />
        <StatCard label="Trialing Hospitals" value={String(trialCount)} detail="14-day free trials" />
        <StatCard
          label="ARR Run-Rate"
          value={formatMoney(mrrCents * 12)}
          detail="Annualized recurring revenue"
        />
      </div>

      <PlanCards currentPlanId={null} />

      <Panel title="Tenant Subscriptions & Billing" subtitle="Change plan or activate/extend trials across all hospitals in real time">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-3 font-semibold">Hospital</th>
                <th className="pb-2.5 pr-3 font-semibold">Plan</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 pr-3 font-semibold">Monthly value</th>
                <th className="pb-2.5 pr-3 font-semibold">Ends</th>
                <th className="pb-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenants.map((t) => {
                const o = t.organization;
                const plan = getPlan(o.plan);
                return (
                  <tr key={o.id} className={busyOrg === o.id ? "opacity-50" : ""}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">{o.name}</div>
                      <div className="font-mono text-[10px] text-teal-700">{o.code}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        value={o.plan}
                        onChange={(e) => void changeTenantSubscription(o.id, { plan: e.target.value }, `${o.name} moved to ${e.target.value}`)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        {PLANS.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} (${p.monthlyPriceCents / 100})</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3"><Badge value={o.subscriptionStatus} /></td>
                    <td className="py-3 pr-3 font-semibold text-slate-800">
                      {o.subscriptionStatus === "ACTIVE" ? formatMoney(plan.monthlyPriceCents) : formatMoney(0)}
                    </td>
                    <td className="py-3 pr-3 text-slate-600">
                      {o.subscriptionEndsAt ? String(o.subscriptionEndsAt).slice(0, 10) : "—"}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {o.subscriptionStatus !== "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => {
                              const end = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
                              void changeTenantSubscription(o.id, { subscriptionStatus: "ACTIVE", status: "ACTIVE", subscriptionEndsAt: end }, "Activated annual subscription");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            <CreditCard size={11} /> Activate paid
                          </button>
                        )}
                        {o.subscriptionStatus === "TRIAL" && (
                          <button
                            type="button"
                            onClick={() => {
                              const end = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
                              void changeTenantSubscription(o.id, { subscriptionEndsAt: end }, "Extended trial by 14 days");
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            +14d trial
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await switchTenant(o.id);
                            if (ok) router.push("/dashboard/settings");
                          }}
                          className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 hover:bg-teal-100"
                        >
                          Open workspace
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function PlanCards({ currentPlanId }: { currentPlanId: string | null }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {PLANS.map((plan, idx) => {
        const isCurrent = currentPlanId === plan.id;
        return (
          <div
            key={plan.id}
            className={`relative rounded-2xl border p-6 ${
              isCurrent
                ? "border-teal-500 bg-teal-50/40 ring-2 ring-teal-500/20"
                : idx === 1
                  ? "border-teal-300 bg-white shadow-md"
                  : "border-slate-200 bg-white"
            }`}
          >
            {idx === 1 && (
              <span className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                <Sparkles size={10} /> POPULAR
              </span>
            )}
            <div className="text-sm font-bold text-slate-900">{plan.name}</div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">
              ${plan.monthlyPriceCents / 100}
              <span className="text-xs font-normal text-slate-500"> / hospital / month</span>
            </div>
            <p className="mt-2 text-xs text-slate-600">{plan.description}</p>
            <ul className="mt-4 space-y-2 text-xs text-slate-700">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check size={14} className="mt-0.5 shrink-0 text-teal-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {isCurrent && (
              <div className="mt-5 rounded-lg bg-teal-600 py-1.5 text-center text-xs font-bold text-white">Current Plan</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
