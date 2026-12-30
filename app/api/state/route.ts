import { connection } from "next/server";
import { getSnapshot } from "@/service";
import { requireApiViewer } from "@/lib/auth/dal";

export async function GET() {
  await connection();
  const auth = await requireApiViewer();
  if (!auth.ok) return auth.response;
  const viewer = auth.viewer;
  const snapshot = await getSnapshot(viewer.activeOrgId, viewer.role);
  return Response.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}
