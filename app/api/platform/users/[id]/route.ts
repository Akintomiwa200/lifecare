import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { updateManagedUser } from "@/service/platform";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiViewer({ permission: "users:manage" });
  if (!auth.ok) return auth.response;
  try {
    const { id } = await params;
    const body = (await request.json()) as { role?: string; status?: string; department?: string | null; name?: string };
    const user = await updateManagedUser(auth.viewer, id, body ?? {});
    return Response.json({ ok: true, user });
  } catch (error) {
    return authErrorResponse(error);
  }
}
