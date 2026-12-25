import { connection } from "next/server";
import { getSnapshot } from "@/service";

export async function GET() {
  await connection();
  const snapshot = await getSnapshot();
  return Response.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}
