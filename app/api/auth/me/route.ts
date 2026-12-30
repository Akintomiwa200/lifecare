import { requireApiViewer } from "@/lib/auth/dal";

export async function GET() {
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  return Response.json({ ok: true, viewer: auth.viewer }, { headers: { "Cache-Control": "no-store" } });
}
