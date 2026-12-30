import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { createManagedUser, listManagedUsers, type CreateManagedUserInput } from "@/service/platform";

export async function GET() {
  const auth = await requireApiViewer({
    anyPermissions: ["users:manage", "platform:manage"],
  });
  if (!auth.ok) return auth.response;
  try {
    const users = await listManagedUsers(auth.viewer);
    return Response.json({ ok: true, users }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiViewer({ permission: "users:manage" });
  if (!auth.ok) return auth.response;
  try {
    const body = (await request.json()) as CreateManagedUserInput;
    const result = await createManagedUser(auth.viewer, body ?? ({} as CreateManagedUserInput));
    return Response.json({ ok: true, ...result }, { status: 201 });
  } catch (error) {
    return authErrorResponse(error);
  }
}
