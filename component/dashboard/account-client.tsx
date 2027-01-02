"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { PERMISSION_LABELS } from "@/lib/auth/permissions";
import { Badge, Panel } from "../ui";
import { useLifecare } from "../shared/live-provider";
import { ThemeSettingsPanel } from "../shared/theme-panel";
import { PasswordInput, PrimarySubmit } from "../auth/auth-shared";

export function AccountClient() {
  const router = useRouter();
  const { viewer, showToast } = useLifecare();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast({ ok: false, message: "New passwords do not match." });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        showToast({ ok: false, message: data.message ?? "Password change failed." });
        return;
      }
      showToast({ ok: true, message: data.message ?? "Password changed. Other devices were signed out." });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      showToast({ ok: false, message: "Network error." });
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel id="profile" title="My Profile" subtitle="Live session details" className="scroll-mt-20 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Full name</div>
              <div className="mt-1 text-sm font-bold text-slate-900">{viewer.name}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Email</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{viewer.email}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Phone (SMS)</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{viewer.phone || "—"}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Department</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{viewer.department || "—"}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Home Hospital</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {viewer.isSuperAdmin ? "Lifecare SaaS (All Tenants)" : viewer.activeOrgName ?? viewer.orgId}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] uppercase font-semibold text-slate-500">Current Context</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                {viewer.activeOrgId ? viewer.activeOrgName : "Platform Overview"}
                {viewer.isSuperAdmin && <Badge value="SUPER ADMIN" tone="violet" />}
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">Session protected by httpOnly cookie · SHA-256 token hash · 7-day expiry</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut size={14} /> Sign out of this device
            </button>
          </div>
        </Panel>

        <Panel id="settings" title="Change Password" subtitle="Other active sessions will be signed out" className="scroll-mt-20">
          <form onSubmit={(e) => void changePassword(e)} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Current password
              <div className="mt-1">
                <PasswordInput value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
              </div>
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              New password
              <div className="mt-1">
                <PasswordInput value={newPassword} onChange={setNewPassword} minLength={8} autoComplete="new-password" />
              </div>
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Confirm new password
              <div className="mt-1">
                <PasswordInput value={confirmPassword} onChange={setConfirmPassword} minLength={8} autoComplete="new-password" />
              </div>
            </label>
            <p className="text-[10px] text-slate-500">Min 8 characters, including a letter and a number.</p>
            <PrimarySubmit loading={loading}>Update Password</PrimarySubmit>
          </form>
        </Panel>
      </div>

      <ThemeSettingsPanel />

      <Panel
        title={`My Live Permissions · ${ROLE_LABELS[viewer.role]}`}
        subtitle={ROLE_DESCRIPTIONS[viewer.role]}
        action={<ShieldCheck size={18} className="text-teal-600" />}
      >
        <div className="flex flex-wrap gap-2">
          {viewer.permissions.map((p) => (
            <span key={p} className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
              {PERMISSION_LABELS[p] ?? p}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}
