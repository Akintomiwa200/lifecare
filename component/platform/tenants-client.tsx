"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Plus, RefreshCw } from "lucide-react";
import { PLANS, getPlan } from "@/lib/domain/plans";
import type { TenantSummary } from "@/lib/auth/types";
import { Badge, Panel, StatCard } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { authInputClass, PrimarySubmit } from "../auth/auth-shared";

export function TenantsClient({ initialTenants }: { initialTenants: TenantSummary[] }) {
  const router = useRouter();
  const { switchTenant, showToast } = useLifecare();
  const [tenants, setTenants] = useState(initialTenants);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<string | null>(null);

  // Create form
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState("PROFESSIONAL");
  const [subscriptionStatus, setSubscriptionStatus] = useState("ACTIVE");
  const [autoApproveStaff, setAutoApproveStaff] = useState(true);
  const [includeDemoData, setIncludeDemoData] = useState(true);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [prevInitial, setPrevInitial] = useState(initialTenants);
  if (prevInitial !== initialTenants) {
    setPrevInitial(initialTenants);
    setTenants(initialTenants);
  }

  async function reload() {
    const res = await fetch("/api/platform/tenants", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { tenants: TenantSummary[] };
      setTenants(data.tenants);
    }
    router.refresh();
  }

  function setDraft(id: string, key: string, value: unknown) {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  }

  async function saveTenant(t: TenantSummary) {
    setSavingId(t.organization.id);
    try {
      const patch = drafts[t.organization.id] ?? {};
      const res = await fetch(`/api/platform/tenants/${t.organization.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      showToast({ ok: res.ok && Boolean(data.ok), message: data.message ?? (res.ok ? `${t.organization.name} updated live across all open sessions.` : "Update failed") });
      if (res.ok && data.ok) {
        setDrafts((prev) => {
          const copy = { ...prev };
          delete copy[t.organization.id];
          return copy;
        });
        await reload();
      }
    } catch {
      showToast({ ok: false, message: "Network error while saving tenant." });
    } finally {
      setSavingId(null);
    }
  }

  async function createTenant(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setCreatedInfo(null);
    try {
      const res = await fetch("/api/platform/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, code: code || undefined, city, phone, plan, subscriptionStatus,
          autoApproveStaff, includeDemoData,
          adminName: adminName || undefined,
          adminEmail: adminEmail || undefined,
          adminPhone: adminPhone || undefined,
          adminPassword: adminPassword || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        organization?: { name: string; code: string };
        temporaryPassword?: string;
        adminEmail?: string | null;
      };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Could not create tenant." });
        return;
      }
      setCreatedInfo(
        `${data.organization?.name} is live! Join code: ${data.organization?.code}` +
          (data.adminEmail ? ` · Admin: ${data.adminEmail}` : "") +
          (data.temporaryPassword ? ` · Temp password: ${data.temporaryPassword}` : ""),
      );
      showToast({ ok: true, message: `Hospital tenant ${data.organization?.name} created.` });
      setName(""); setCode(""); setCity(""); setAdminName(""); setAdminEmail(""); setAdminPhone(""); setAdminPassword("");
      await reload();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setLoading(false);
    }
  }

  function copyText(text: string, key: string) {
    void navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  const filtered = tenants.filter((t) => {
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      t.organization.name.toLowerCase().includes(q) ||
      t.organization.code.toLowerCase().includes(q) ||
      (t.organization.city ?? "").toLowerCase().includes(q) ||
      (t.adminEmail ?? "").toLowerCase().includes(q);
    const matchesStatus =
      filter === "ALL" ||
      (filter === "SUSPENDED"
        ? t.organization.status !== "ACTIVE" || t.organization.subscriptionStatus === "SUSPENDED"
        : t.organization.subscriptionStatus === filter);
    return matchesQ && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Hospitals" value={String(tenants.length)} detail="Tenant organizations on Lifecare" />
        <StatCard
          label="Active / Live"
          value={String(tenants.filter((t) => t.organization.status === "ACTIVE" && t.organization.subscriptionStatus !== "SUSPENDED").length)}
          detail="Can sign in & transact"
        />
        <StatCard label="On Trial" value={String(tenants.filter((t) => t.organization.subscriptionStatus === "TRIAL").length)} detail="14-day trial workspaces" />
        <StatCard
          label="Suspended"
          value={String(tenants.filter((t) => t.organization.subscriptionStatus === "SUSPENDED" || t.organization.status !== "ACTIVE").length)}
          detail="Blocked immediately"
        />
      </div>

      {createdInfo && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          ✓ {createdInfo}
        </div>
      )}

      <Panel
        title="Hospital Tenants"
        subtitle="Changes to plans, join codes, staff limits, or suspension propagate to open sessions in real time"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Plus size={14} /> {showCreate ? "Close form" : "New Hospital"}
            </button>
          </div>
        }
      >
        {showCreate && (
          <form onSubmit={(e) => void createTenant(e)} className="mb-6 space-y-4 rounded-xl border border-teal-100 bg-teal-50/40 p-4">
            <div className="text-xs font-bold text-teal-900">Provision a new hospital tenant</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hospital name *" className={authInputClass} />
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Join code (auto if blank)" className={`${authInputClass} font-mono`} />
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className={authInputClass} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Hospital phone" className={authInputClass} />
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className={authInputClass}>
                {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} (${p.monthlyPriceCents / 100}/mo · {p.maxStaff} seats)</option>)}
              </select>
              <select value={subscriptionStatus} onChange={(e) => setSubscriptionStatus(e.target.value)} className={authInputClass}>
                <option value="ACTIVE">Subscription: ACTIVE</option>
                <option value="TRIAL">Subscription: TRIAL (14 days)</option>
              </select>
              <input value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Admin full name" className={authInputClass} />
              <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Admin email (optional)" className={authInputClass} />
              <input value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} placeholder="Admin phone for SMS" className={authInputClass} />
              <input value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Admin password (auto if blank)" className={authInputClass} />
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={autoApproveStaff} onChange={(e) => setAutoApproveStaff(e.target.checked)} />
                Auto-approve staff joining by code
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={includeDemoData} onChange={(e) => setIncludeDemoData(e.target.checked)} />
                Seed demo patients, visits &amp; invoices
              </label>
            </div>
            <PrimarySubmit loading={loading}>Create Hospital Tenant</PrimarySubmit>
          </form>
        )}

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hospital name, join code, city, admin…"
            className={`${authInputClass} max-w-sm`}
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${authInputClass} w-auto`}>
            <option value="ALL">All subscriptions</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIAL">Trial</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="PAST_DUE">Past due</option>
          </select>
        </div>

        <div className="space-y-4">
          {filtered.map((t) => {
            const o = t.organization;
            const d = drafts[o.id] ?? {};
            const dirty = Object.keys(d).length > 0;
            const val = <K extends keyof typeof o>(key: K) => (key in d ? d[key] : o[key]) as string | number | boolean | null;

            return (
              <div key={o.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{o.name}</h3>
                      <Badge value={o.subscriptionStatus} />
                      <Badge value={o.status} tone={o.status === "ACTIVE" ? "teal" : "rose"} />
                      <span className="rounded bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                        {getPlan(val("plan") as string).name} · {val("maxStaff")} seats
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {o.city ?? "—"} · Admin: {t.adminEmail ?? "—"} · Staff: {t.authUserCount} auth / {t.staffCount} staff records · Pending: {t.pendingStaffCount} · Patients: {t.patientCount}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(o.code, `code-${o.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 font-mono text-xs font-bold text-teal-800 hover:bg-teal-100"
                      title="Copy join code"
                    >
                      {copied === `code-${o.id}` ? <Check size={13} /> : <Copy size={13} />} {o.code}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await switchTenant(o.id);
                        if (ok) {
                          router.push("/dashboard");
                          router.refresh();
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0c1b2a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <ExternalLink size={12} /> Open Hospital
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  <label className="text-[10px] font-semibold uppercase text-slate-500">
                    Join code
                    <input
                      value={String(val("code") ?? "")}
                      onChange={(e) => setDraft(o.id, "code", e.target.value.toUpperCase())}
                      className={`${authInputClass} mt-1 py-1.5 font-mono text-xs`}
                    />
                  </label>
                  <label className="text-[10px] font-semibold uppercase text-slate-500">
                    Plan
                    <select
                      value={String(val("plan"))}
                      onChange={(e) => {
                        setDraft(o.id, "plan", e.target.value);
                        setDraft(o.id, "maxStaff", getPlan(e.target.value).maxStaff);
                      }}
                      className={`${authInputClass} mt-1 py-1.5 text-xs`}
                    >
                      {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </label>
                  <label className="text-[10px] font-semibold uppercase text-slate-500">
                    Subscription
                    <select
                      value={String(val("subscriptionStatus"))}
                      onChange={(e) => setDraft(o.id, "subscriptionStatus", e.target.value)}
                      className={`${authInputClass} mt-1 py-1.5 text-xs`}
                    >
                      {["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED", "CANCELLED"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="text-[10px] font-semibold uppercase text-slate-500">
                    Tenant status
                    <select
                      value={String(val("status"))}
                      onChange={(e) => setDraft(o.id, "status", e.target.value)}
                      className={`${authInputClass} mt-1 py-1.5 text-xs`}
                    >
                      {["ACTIVE", "SUSPENDED", "INACTIVE"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="text-[10px] font-semibold uppercase text-slate-500">
                    Max staff
                    <input
                      type="number"
                      min={1}
                      value={Number(val("maxStaff"))}
                      onChange={(e) => setDraft(o.id, "maxStaff", Number(e.target.value))}
                      className={`${authInputClass} mt-1 py-1.5 text-xs`}
                    />
                  </label>
                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(val("autoApproveStaff"))}
                        onChange={(e) => setDraft(o.id, "autoApproveStaff", e.target.checked)}
                      />
                      Auto-approve staff
                    </label>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">
                    Renews/ends: {o.subscriptionEndsAt ? String(o.subscriptionEndsAt).slice(0, 10) : "—"}
                    {dirty && <strong className="ml-3 text-amber-700">Unsaved changes</strong>}
                  </span>
                  <button
                    type="button"
                    disabled={!dirty || savingId === o.id}
                    onClick={() => void saveTenant(t)}
                    className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-40"
                  >
                    {savingId === o.id ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No hospital tenants match your filter.</p>}
        </div>
      </Panel>
    </div>
  );
}
