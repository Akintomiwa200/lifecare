"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { APP_ROLES, ROLE_LABELS, ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import type { SafeAuthUser, TenantSummary } from "@/lib/auth/types";
import { Badge, Panel } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { authInputClass, PrimarySubmit } from "../auth/auth-shared";

export function UsersClient({
  initialUsers,
  tenants,
}: {
  initialUsers: SafeAuthUser[];
  tenants: TenantSummary[];
}) {
  const router = useRouter();
  const { showToast } = useLifecare();
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("HOSPITAL_ADMIN");
  const [orgId, setOrgId] = useState(tenants[0]?.organization.id ?? "");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");

  const [prevInitial, setPrevInitial] = useState(initialUsers);
  if (prevInitial !== initialUsers) {
    setPrevInitial(initialUsers);
    setUsers(initialUsers);
  }

  async function reload() {
    const res = await fetch("/api/platform/users", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { users: SafeAuthUser[] };
      setUsers(data.users);
    }
    router.refresh();
  }

  async function patchUser(id: string, patch: { role?: string; status?: string; department?: string }) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/platform/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; user?: SafeAuthUser };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Update failed." });
        return;
      }
      showToast({ ok: true, message: `Account updated. ${data.user?.roleLabel ?? ""} changes apply live via SSE.` });
      await reload();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setBusyId(null);
    }
  }

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/platform/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, email, phone, role, orgId: orgId || null, department, password: password || undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; temporaryPassword?: string };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Could not create user." });
        return;
      }
      showToast({
        ok: true,
        message: `Created ${email}${data.temporaryPassword ? ` · Password: ${data.temporaryPassword}` : ""}`,
      });
      setName(""); setEmail(""); setPhone(""); setPassword(""); setDepartment("");
      setShowCreate(false);
      await reload();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setLoading(false);
    }
  }

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesQ =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.orgName ?? "").toLowerCase().includes(q) ||
      (u.orgCode ?? "").toLowerCase().includes(q);
    return matchesQ && (roleFilter === "ALL" || u.role === roleFilter) && (statusFilter === "ALL" || u.status === statusFilter);
  });

  return (
    <div className="space-y-6">
      <Panel
        title="Global User Accounts"
        subtitle="Role and status changes take effect immediately — open sessions receive live SSE updates"
        action={
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            {showCreate ? "Close" : "+ Provision Account"}
          </button>
        }
      >
        {showCreate && (
          <form onSubmit={(e) => void createUser(e)} className="mb-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name *" className={authInputClass} />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email *" className={authInputClass} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (+234...)" className={authInputClass} />
              <select value={role} onChange={(e) => setRole(e.target.value)} className={authInputClass}>
                {APP_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
              {role !== "SUPER_ADMIN" ? (
                <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className={authInputClass} required>
                  {tenants.map((t) => <option key={t.organization.id} value={t.organization.id}>{t.organization.name} ({t.organization.code})</option>)}
                </select>
              ) : (
                <div className="flex items-center rounded-xl bg-violet-50 px-3 text-xs font-semibold text-violet-700">Platform-wide Super Admin (all tenants)</div>
              )}
              <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" className={authInputClass} />
              <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (auto-generated if blank)" className={authInputClass} />
            </div>
            <PrimarySubmit loading={loading}>Create Account & Send Credentials</PrimarySubmit>
          </form>
        )}

        <div className="mb-4 flex flex-wrap gap-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, hospital…" className={`${authInputClass} max-w-sm`} />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={`${authInputClass} w-auto`}>
            <option value="ALL">All roles</option>
            {APP_ROLES.map((r) => <option key={r} value={r}>{ROLE_SHORT_LABELS[r]}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${authInputClass} w-auto`}>
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-3 font-semibold">User</th>
                <th className="pb-2.5 pr-3 font-semibold">Hospital</th>
                <th className="pb-2.5 pr-3 font-semibold">Role</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 pr-3 font-semibold">Verified</th>
                <th className="pb-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className={busyId === u.id ? "opacity-50" : ""}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                    <div className="text-[10px] text-slate-400">{u.phone || "No phone"}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-700">{u.orgName ?? "Platform-wide"}</div>
                    <div className="font-mono text-[10px] text-slate-400">{u.orgCode ?? "SaaS"}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      value={u.role}
                      disabled={busyId === u.id}
                      onChange={(e) => void patchUser(u.id, { role: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {APP_ROLES.map((r) => <option key={r} value={r}>{ROLE_SHORT_LABELS[r]}</option>)}
                    </select>
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      value={u.status}
                      disabled={busyId === u.id}
                      onChange={(e) => void patchUser(u.id, { status: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      {["ACTIVE", "PENDING", "SUSPENDED"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge value={u.emailVerifiedAt ? "EMAIL OK" : "UNVERIFIED"} tone={u.emailVerifiedAt ? "emerald" : "amber"} />
                      {u.phone && <Badge value={u.phoneVerifiedAt ? "SMS OK" : "SMS —"} tone={u.phoneVerifiedAt ? "emerald" : "slate"} />}
                    </div>
                  </td>
                  <td className="py-3">
                    {u.status === "ACTIVE" ? (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void patchUser(u.id, { status: "SUSPENDED" })}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Suspend & sign out
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void patchUser(u.id, { status: "ACTIVE" })}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No users match this filter.</p>}
        </div>
      </Panel>
    </div>
  );
}
