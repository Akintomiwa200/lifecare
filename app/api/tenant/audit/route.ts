import { requireApiViewer } from "@/lib/auth/dal";
import { authErrorResponse } from "@/lib/auth/api-helpers";
import { listAuditEvents } from "@/service/platform";

export async function GET(request: Request) {
  const auth = await requireApiViewer({ permission: "audit:view" });
  if (!auth.ok) return auth.response;
  try {
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get("limit") || "200");
    const events = await listAuditEvents(auth.viewer, Number.isFinite(limit) ? limit : 200);
    return Response.json({ ok: true, events }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authErrorResponse(error);
  }
}
