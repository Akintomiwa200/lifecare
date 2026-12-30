import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import { requireApiViewer } from "@/lib/auth/dal";
import { authStore } from "@/lib/auth/store";
import { AuthFlowError } from "@/service/auth";
import { runAuthHandler } from "@/lib/auth/api-helpers";

export async function POST(request: Request) {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  const viewer = auth.viewer;

  return runAuthHandler(request, async (body) => {
    const rawOrgId = body.orgId;
    const targetOrgId = rawOrgId === null || rawOrgId === "" ? null : String(rawOrgId);

    if (viewer.isSuperAdmin) {
      if (targetOrgId) {
        const orgs = await adapter.all("Organization");
        const target = orgs.find((o) => o.id === targetOrgId);
        if (!target) {
          throw new AuthFlowError("Hospital not found.", 404);
        }
        const org = normalizeOrganization(target);
        await authStore.updateSession(viewer.sessionId, { activeOrgId: org.id });
        return { ok: true, activeOrgId: org.id, activeOrgName: org.name, message: `Entered ${org.name} workspace.` };
      }
      await authStore.updateSession(viewer.sessionId, { activeOrgId: null });
      return { ok: true, activeOrgId: null, activeOrgName: null, message: "Returned to Lifecare Platform Overview." };
    }

    // Hospital users may only keep their own hospital context.
    if (targetOrgId && targetOrgId !== viewer.orgId) {
      throw new AuthFlowError("You can only access your own hospital workspace.", 403);
    }
    await authStore.updateSession(viewer.sessionId, { activeOrgId: viewer.orgId });
    return { ok: true, activeOrgId: viewer.orgId, message: "Hospital context confirmed." };
  });
}
