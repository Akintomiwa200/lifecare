"use client";

import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { APP_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, ROLE_SHORT_LABELS, type AppRole } from "@/lib/auth/roles";
import { PERMISSIONS, PERMISSION_LABELS, ROLE_MODULES, ROLE_PERMISSIONS, accessibleModules } from "@/lib/auth/permissions";
import { Panel } from "../ui";
import { useLifecare } from "../shared/live-provider";

export function RolesMatrix() {
  const { viewer } = useLifecare();
  const [selectedRole, setSelectedRole] = useState<AppRole>(viewer.role);

  return (
    <div className="space-y-6">
      {viewer.permissions && (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-teal-700">Your Live Access Profile</div>
              <div className="mt-1 text-lg font-bold text-slate-900">{ROLE_LABELS[viewer.role]}</div>
              <p className="mt-1 max-w-3xl text-xs text-slate-600">{ROLE_DESCRIPTIONS[viewer.role]}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-teal-700 shadow-xs">
              {viewer.permissions.length} permissions · {viewer.moduleSlugs.length} modules
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {viewer.permissions.map((p) => (
              <span key={p} className="rounded-md border border-teal-200 bg-white px-2 py-1 font-mono text-[10px] font-semibold text-teal-800">
                {p}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            This panel is bound to your live session — if an administrator changes your role in another browser window, this badge and your sidebar update immediately without refreshing.
          </p>
        </div>
      )}

      <Panel title="Role Directory" subtitle="Click a role to highlight its column in the permission matrix below">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {APP_ROLES.map((role) => {
            const isSelected = selectedRole === role;
            const isViewer = viewer.role === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500"
                    : "border-slate-200 bg-white hover:border-teal-200"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-900">{ROLE_SHORT_LABELS[role]}</span>
                  {isViewer && <span className="rounded bg-teal-600 px-1.5 py-0.5 text-[9px] font-bold text-white">YOU</span>}
                </div>
                <p className="mt-1.5 line-clamp-3 text-[10px] leading-relaxed text-slate-500">{ROLE_DESCRIPTIONS[role]}</p>
                <div className="mt-2 text-[10px] font-semibold text-teal-700">
                  {ROLE_PERMISSIONS[role].length} permissions · {ROLE_MODULES[role] === "*" ? "All" : ROLE_MODULES[role].length} modules
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Permission Matrix" subtitle="Enforced on sidebar visibility, page guards, API endpoints and domain actions">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="sticky left-0 z-10 bg-white py-2.5 pr-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">Permission</th>
                {APP_ROLES.map((r) => (
                  <th
                    key={r}
                    onClick={() => setSelectedRole(r)}
                    className={`cursor-pointer px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wide ${
                      selectedRole === r ? "bg-teal-50 text-teal-800" : "text-slate-500"
                    }`}
                  >
                    {ROLE_SHORT_LABELS[r]}
                    {viewer.role === r && <span className="block text-[8px] text-teal-600">(you)</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSIONS.map((p) => (
                <tr key={p} className="hover:bg-slate-50">
                  <td className="sticky left-0 z-10 bg-white py-2.5 pr-4 font-medium text-slate-800">
                    <div>{PERMISSION_LABELS[p]}</div>
                    <div className="font-mono text-[10px] text-slate-400">{p}</div>
                  </td>
                  {APP_ROLES.map((r) => {
                    const granted = ROLE_PERMISSIONS[r].includes(p);
                    return (
                      <td key={r} className={`px-2 py-2.5 text-center ${selectedRole === r ? "bg-teal-50/50" : ""}`}>
                        {granted ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <Check size={13} />
                          </span>
                        ) : (
                          <Minus size={13} className="mx-auto text-slate-300" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title={`Module Access · ${ROLE_LABELS[selectedRole]}`}
        subtitle="Modules visible in the sidebar and allowed by route guards for this role"
      >
        <div className="flex flex-wrap gap-2">
          {accessibleModules(selectedRole).map((m) => (
            <span key={m.slug} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
              {m.name}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}
