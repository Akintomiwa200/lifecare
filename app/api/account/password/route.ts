import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse, parseJsonBody, str } from "@/lib/auth/api-helpers";
import { changePassword } from "@/service/auth";

export async function POST(request: Request) {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody(request);
  if (!body) return Response.json({ ok: false, message: "Invalid JSON payload." }, { status: 400 });
  try {
    const result = await changePassword({
      userId: auth.viewer.userId,
      currentPassword: str(body.currentPassword),
      newPassword: str(body.newPassword),
      keepCurrentSessionId: auth.viewer.sessionId,
    });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return authErrorResponse(error);
  }
}
