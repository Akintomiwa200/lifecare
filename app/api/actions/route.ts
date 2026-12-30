import { executeAction } from "@/service";
import { requireApiViewer } from "@/lib/auth/dal";

export async function POST(request: Request) {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  const viewer = auth.viewer;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  if (!viewer.activeOrgId) {
    return Response.json(
      {
        ok: false,
        code: "NO_TENANT_CONTEXT",
        message: "Select a hospital workspace first (use the hospital switcher in the top bar).",
      },
      { status: 400 },
    );
  }

  const result = await executeAction(payload, {
    orgId: viewer.activeOrgId,
    actor: viewer.name,
    role: viewer.role,
  });

  const status =
    result.ok
      ? 200
      : result.code === "FORBIDDEN" || result.code === "UNAUTHORIZED"
        ? 403
        : result.code === "INVALID_INPUT"
          ? 400
          : 400;

  return Response.json(result, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
