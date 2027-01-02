"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import type { Organization } from "@/lib/domain/types";
import { PLANS } from "@/lib/domain/plans";
import { Panel, Badge } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { ThemeSettingsPanel } from "../shared/theme-panel";
import { authInputClass, PrimarySubmit } from "../auth/auth-shared";

export function SettingsClient({
  organization,
  isSuperAdmin,
}: {
  organization: Organization | null;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const { switchTenant, showToast } = useLifecare();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => ({
    name: organization?.name ?? "",
    city: organization?.city ?? "",
    address: organization?.address ?? "",
    country: organization?.country ?? "Nigeria",
    phone: organization?.phone ?? "",
    contactEmail: organization?.contactEmail ?? "",
    code: organization?.code ?? "",
    autoApproveStaff: organization?.autoApproveStaff ?? true,
    plan: organization?.plan ?? "PROFESSIONAL",
    subscriptionStatus: organization?.subscriptionStatus ?? "TRIAL",
    maxStaff: organization?.maxStaff ?? 100,
  }));

  async function save(patch: Record<string, unknown>, message: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/tenant/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; organization?: Organization };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Could not save settings." });
        return;
      }
      if (data.organization) {
        setForm((f) => ({
          ...f,
          code: data.organization!.code,
          name: data.organization!.name,
          plan: data.organization!.plan,
          maxStaff: data.organization!.maxStaff,
        }));
      }
      showToast({ ok: true, message });
      router.refresh();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setSaving(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {
      name: form.name,
      city: form.city || null,
      address: form.address || null,
      country: form.country,
      phone: form.phone || null,
      contactEmail: form.contactEmail || null,
      autoApproveStaff: form.autoApproveStaff,
    };
    if (isSuperAdmin) {
      payload.code = form.code;
      payload.plan = form.plan;
      payload.subscriptionStatus = form.subscriptionStatus;
      payload.maxStaff = form.maxStaff;
    }
    void save(payload, `${form.name} settings saved and broadcast to all open sessions.`);
  }

  if (!organization) {
    return (
      <div className="space-y-6">
        <ThemeSettingsPanel />
        <Panel title="Select a Hospital Workspace" subtitle="Hospital settings are scoped per tenant">
          <p className="mb-3 text-xs text-slate-600">Use the <strong>Hospital workspace</strong> switcher in the top bar to open a hospital, then return to Hospital Settings.</p>
          <button
            type="button"
            onClick={() => {
              void fetch("/api/tenant/settings", { cache: "no-store" })
                .then((r) => r.json())
                .then(async (data: { tenants?: { organization: { id: string; name: string } }[] }) => {
                  const first = data.tenants?.[0];
                  if (first) {
                    await switchTenant(first.organization.id);
                    router.refresh();
                  }
                });
            }}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Open first available hospital
          </button>
        </Panel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ThemeSettingsPanel />
      <form onSubmit={onSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            {organization.name} <Badge value={organization.subscriptionStatus} />
          </div>
          <p className="text-xs text-slate-500">
            Tenant ID: <code className="font-mono">{organization.id}</code> · Join code: <code className="font-mono font-bold text-teal-700">{organization.code}</code>
          </p>
        </div>
        <PrimarySubmit loading={saving}>Save Hospital Settings</PrimarySubmit>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Hospital Profile" subtitle="Displayed in headers, invoices and staff invitations">
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Hospital name
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${authInputClass} mt-1`} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-700">
                City
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={`${authInputClass} mt-1`} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Country
                <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={`${authInputClass} mt-1`} />
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              Address
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={`${authInputClass} mt-1`} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-slate-700">
                Phone
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${authInputClass} mt-1`} />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Contact email
                <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className={`${authInputClass} mt-1`} />
              </label>
            </div>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Staff Joining & Security" subtitle="Applies to new staff signing up with your hospital code">
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <input
                type="checkbox"
                checked={form.autoApproveStaff}
                onChange={(e) => setForm({ ...form, autoApproveStaff: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-teal-600"
              />
              <span>
                <span className="block text-xs font-bold text-slate-900">Auto-approve verified staff</span>
                <span className="mt-1 block text-[11px] text-slate-500">
                  When enabled, staff signing up with the hospital code get instant access after verifying their email + SMS code. When disabled, they wait in Staff &amp; Approvals.
                </span>
              </span>
            </label>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-600">Regenerate hospital join code (invalidates old code immediately):</span>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save({ regenerateCode: true }, "Hospital join code regenerated.")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <RefreshCw size={13} /> Regenerate code
              </button>
            </div>
          </Panel>

          {isSuperAdmin && (
            <Panel title="Owner-Only Tenant Controls" subtitle="Only Lifecare Super Admin can edit billing & join code directly">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Join code
                  <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={`${authInputClass} mt-1 font-mono uppercase`} />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Plan
                  <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} className={`${authInputClass} mt-1`}>
                    {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Subscription status
                  <select value={form.subscriptionStatus} onChange={(e) => setForm({ ...form, subscriptionStatus: e.target.value })} className={`${authInputClass} mt-1`}>
                    {["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED", "CANCELLED"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Max staff seats
                  <input type="number" min={1} value={form.maxStaff} onChange={(e) => setForm({ ...form, maxStaff: Number(e.target.value) })} className={`${authInputClass} mt-1`} />
                </label>
              </div>
            </Panel>
          )}
        </div>
      </div>
      </form>
    </div>
  );
}
