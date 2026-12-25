import { executeAction } from "@/service";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { ok: false, message: "Invalid JSON payload" },
      { status: 400 },
    );
  }
  const result = await executeAction(payload);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
