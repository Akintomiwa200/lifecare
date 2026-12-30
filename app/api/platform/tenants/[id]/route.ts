import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { updateTenantByOwner, type UpdateTenantPatch } from "@/service/platform";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiViewer({ permission: "platform:manage" });
  if (!auth.ok) return auth.response;
  try {
    const { id } = await params;
    const body = (await request.json()) as UpdateTenantPatch;
    const result = await updateTenantByOwner(auth.viewer, id, body ?? {});
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return authErrorResponse(error);
  }
}
