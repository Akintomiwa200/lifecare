"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, RefreshCw, UserPlus } from "lucide-react";
import { HOSPITAL_ROLES, ROLE_LABELS, ROLE_SHORT_LABELS } from "@/lib/auth/roles";
import type { Organization } from "@/lib/domain/types";
import type { SafeAuthUser } from "@/lib/auth/types";
import { Badge, Panel } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { authInputClass, PrimarySubmit } from "../auth/auth-shared";

export function StaffClient({
  initialUsers,
  organization,
  hospitalOptions,
  currentUserId,
}: {
  initialUsers: SafeAuthUser[];
  organization: Organization | null;
  hospitalOptions: { id: string; name: string; code: string }[];
  currentUserId: string;
}) {
  const router = useRouter();
  const { switchTenant, showToast } = useLifecare();
  const [users, setUsers] = useState(initialUsers);
  const [org, setOrg] = useState(organization);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orgBusy, setOrgBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("NURSE");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");

  const [prevUsersProp, setPrevUsersProp] = useState(initialUsers);
  if (prevUsersProp !== initialUsers) {
    setPrevUsersProp(initialUsers);
    setUsers(initialUsers);
  }
  const [prevOrgProp, setPrevOrgProp] = useState(organization);
  if (prevOrgProp !== organization) {
    setPrevOrgProp(organization);
    setOrg(organization);
  }

  async function reloadUsers() {
    const res = await fetch("/api/platform/users", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { users: SafeAuthUser[] };
      setUsers(data.users.filter((u) => u.orgId === org?.id));
    }
    router.refresh();
  }

  async function patchStaff(id: string, patch: { role?: string; status?: string; department?: string }) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/platform/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Update failed." });
        return;
      }
      showToast({ ok: true, message: "Staff access updated — open sessions sync live." });
      await reloadUsers();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setBusyId(null);
    }
  }

  async function patchOrgSettings(patch: Record<string, unknown>) {
    setOrgBusy(true);
    try {
      const res = await fetch("/api/tenant/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; organization?: Organization };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Could not update hospital settings." });
        return null;
      }
      if (data.organization) setOrg(data.organization);
      showToast({ ok: true, message: "Hospital settings saved." });
      router.refresh();
      return data.organization ?? null;
    } catch {
      showToast({ ok: false, message: "Network error." });
      return null;
    } finally {
      setOrgBusy(false);
    }
  }

  async function inviteStaff(e: FormEvent) {
    e.preventDefault();
    setInviteLoading(true);
    try {
      const res = await fetch("/api/platform/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, role, department, password: password || undefined }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; temporaryPassword?: string };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Could not provision staff." });
        return;
      }
      setCreatedBanner(
        `Account created for ${name} (${email})` +
          (data.temporaryPassword ? ` — Temporary password: ${data.temporaryPassword}` : " — credentials emailed.") +
          " Credentials were sent via email" +
          (phone ? " and SMS." : "."),
      );
      setName(""); setEmail(""); setPhone(""); setDepartment(""); setPassword("");
      setShowInvite(false);
      await reloadUsers();
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setInviteLoading(false);
    }
  }

  function copy(text: string, key: string) {
    void navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  if (!org) {
    return (
      <Panel title="Select a Hospital Workspace" subtitle="As Super Admin, choose which hospital's staff you want to manage">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className={authInputClass}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) void switchTenant(e.target.value).then(() => router.refresh());
            }}
          >
            <option value="">Choose hospital…</option>
            {hospitalOptions.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.code})</option>)}
          </select>
        </div>
      </Panel>
    );
  }

  const pending = users.filter((u) => u.status === "PENDING");
  const others = users.filter(
    (u) =>
      u.status !== "PENDING" &&
      (!search ||
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        u.role.toLowerCase().includes(search.toLowerCase())),
  );
  const joinUrl = typeof window !== "undefined" ? `${window.location.origin}/signup?mode=staff&code=${org.code}` : `/signup?mode=staff&code=${org.code}`;

  return (
    <div className="space-y-6">
      {/* Join code + auto approval */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title={`Staff Join Code · ${org.name}`} subtitle="Staff use this code on the signup page to join your hospital tenant with their chosen role">
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-teal-200 bg-teal-50 px-5 py-3 font-mono text-2xl font-extrabold tracking-widest text-teal-800">
              {org.code}
            </div>
            <button
              type="button"
              onClick={() => copy(org.code, "code")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied === "code" ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />} Copy code
            </button>
            <button
              type="button"
              onClick={() => copy(joinUrl, "url")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied === "url" ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />} Copy invite link
            </button>
            <button
              type="button"
              disabled={orgBusy}
              onClick={() => void patchOrgSettings({ regenerateCode: true })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <RefreshCw size={13} /> Regenerate code
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Staff seats used: <strong>{users.filter((u) => u.status === "ACTIVE").length} / {org.maxStaff}</strong> on the {org.plan} plan.
          </p>
        </Panel>

        <Panel title="Self-Signup Approval Policy" subtitle="Controls staff joining with the hospital code">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-teal-600"
              checked={org.autoApproveStaff}
              disabled={orgBusy}
              onChange={(e) => void patchOrgSettings({ autoApproveStaff: e.target.checked })}
            />
            <span>
              <span className="block text-xs font-bold text-slate-900">Auto-approve verified staff</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-slate-500">
                {org.autoApproveStaff
                  ? "ON: staff who verify their email + SMS code get immediate access."
                  : "OFF: staff verify email + SMS but must be approved by you below before signing in."}
              </span>
            </span>
          </label>
          <button
            type="button"
            onClick={() => setShowInvite((s) => !s)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <UserPlus size={15} /> {showInvite ? "Close invite form" : "Invite / Create Staff Account"}
          </button>
        </Panel>
      </div>

      {createdBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          ✓ {createdBanner}
        </div>
      )}

      {showInvite && (
        <Panel title="Create Staff Account Directly" subtitle="No signup code needed — temporary credentials are emailed and sent via SMS">
          <form onSubmit={(e) => void inviteStaff(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name *" className={authInputClass} />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email *" className={authInputClass} />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone for SMS (+234...)" className={authInputClass} />
            <select value={role} onChange={(e) => setRole(e.target.value)} className={authInputClass}>
              {HOSPITAL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" className={authInputClass} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (auto if blank)" className={authInputClass} />
            <div className="sm:col-span-3">
              <PrimarySubmit loading={inviteLoading}>Create & Send Credentials</PrimarySubmit>
            </div>
          </form>
        </Panel>
      )}

      {pending.length > 0 && (
        <Panel
          title={`Pending Approvals (${pending.length})`}
          subtitle="These users verified email & SMS and are waiting for your approval before they can sign in"
        >
          <div className="space-y-2.5">
            {pending.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">{u.name} · <span className="text-teal-700">{u.roleLabel}</span></div>
                  <div className="text-xs text-slate-600">{u.email} · {u.phone || "No phone"} {u.department ? `· ${u.department}` : ""}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => void patchStaff(u.id, { status: "ACTIVE" })}
                    className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.id}
                    onClick={() => void patchStaff(u.id, { status: "SUSPENDED" })}
                    className="rounded-lg border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel
        title={`Hospital Staff (${others.length})`}
        subtitle="Role changes update sidebar, top bar and permissions live via SSE without requiring re-login"
        action={
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff…"
            className={`${authInputClass} w-56 py-1.5 text-xs`}
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-2.5 pr-3 font-semibold">Staff member</th>
                <th className="pb-2.5 pr-3 font-semibold">Role</th>
                <th className="pb-2.5 pr-3 font-semibold">Department</th>
                <th className="pb-2.5 pr-3 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Quick action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {others.map((u) => (
                <tr key={u.id} className={busyId === u.id ? "opacity-50" : ""}>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-900">
                      {u.name} {u.id === currentUserId && <span className="text-[10px] font-normal text-teal-700">(You)</span>}
                    </div>
                    <div className="text-[11px] text-slate-500">{u.email} · {u.phone || "—"}</div>
                    <div className="mt-1 flex gap-1">
                      <Badge value={u.emailVerifiedAt ? "Email verified" : "Email unverified"} tone={u.emailVerifiedAt ? "emerald" : "slate"} />
                      {u.phone && <Badge value={u.phoneVerifiedAt ? "SMS verified" : "SMS unverified"} tone={u.phoneVerifiedAt ? "emerald" : "slate"} />}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <select
                      value={u.role}
                      disabled={busyId === u.id || u.id === currentUserId}
                      onChange={(e) => void patchStaff(u.id, { role: e.target.value })}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 disabled:bg-slate-100"
                      title={u.id === currentUserId ? "You cannot change your own role" : undefined}
                    >
                      {(HOSPITAL_ROLES.includes(u.role as (typeof HOSPITAL_ROLES)[number]) ? HOSPITAL_ROLES : [u.role, ...HOSPITAL_ROLES]).map((r) => (
                        <option key={r} value={r}>{ROLE_SHORT_LABELS[r as (typeof ROLE_SHORT_LABELS extends infer T ? keyof T : never)] ?? r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-3 text-slate-600">{u.department ?? "—"}</td>
                  <td className="py-3 pr-3"><Badge value={u.status} /></td>
                  <td className="py-3">
                    {u.id !== currentUserId && (
                      u.status === "ACTIVE" ? (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void patchStaff(u.id, { status: "SUSPENDED" })}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void patchStaff(u.id, { status: "ACTIVE" })}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Activate
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {others.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No staff accounts found. Share your hospital join code to onboard staff.</p>}
        </div>
      </Panel>
    </div>
  );
}
