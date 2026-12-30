import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { updateTenantSettingsByAdmin, type UpdateTenantPatch } from "@/service/platform";
import { listTenants } from "@/service/platform";

export async function GET() {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  const orgId = auth.viewer.activeOrgId;
  const orgs = await adapter.all("Organization");
  const raw = orgId ? orgs.find((o) => o.id === orgId) : undefined;
  const organization = raw ? normalizeOrganization(raw) : null;
  const tenants = auth.viewer.isSuperAdmin ? await listTenants() : [];
  return Response.json({ ok: true, organization, tenants }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const auth = await requireApiViewer({ permission: "tenant:manage" });
  if (!auth.ok) return auth.response;
  try {
    const body = (await request.json()) as UpdateTenantPatch & { regenerateCode?: boolean };
    const result = await updateTenantSettingsByAdmin(auth.viewer, body ?? {});
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return authErrorResponse(error);
  }
}
