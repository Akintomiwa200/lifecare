import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { createTenantByOwner, listTenants, type CreateTenantByOwnerInput } from "@/service/platform";

export async function GET() {
  const auth = await requireApiViewer({ permission: "platform:manage" });
  if (!auth.ok) return auth.response;
  const tenants = await listTenants();
  return Response.json({ ok: true, tenants }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await requireApiViewer({ permission: "platform:manage" });
  if (!auth.ok) return auth.response;
  try {
    const body = (await request.json()) as CreateTenantByOwnerInput;
    const result = await createTenantByOwner(auth.viewer, body ?? {});
    return Response.json({ ok: true, ...result }, { status: 201 });
  } catch (error) {
    return authErrorResponse(error);
  }
}
