import { requireApiViewer } from "@/lib/auth/dal";
import { getPlatformOverview } from "@/service/platform";

export async function GET() {
  const auth = await requireApiViewer({ permission: "platform:manage" });
  if (!auth.ok) return auth.response;
  const overview = await getPlatformOverview();
  return Response.json({ ok: true, ...overview }, { headers: { "Cache-Control": "no-store" } });
}
