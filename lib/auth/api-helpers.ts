import "server-only";
import { AuthFlowError } from "@/service/auth";

export async function parseJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function authErrorResponse(error: unknown): Response {
  if (error instanceof AuthFlowError) {
    return Response.json(
      { ok: false, message: error.message, code: error.code },
      { status: error.status },
    );
  }
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  if (
    message.includes("already exists") ||
    message.includes("Unique") ||
    message.includes("unique constraint")
  ) {
    return Response.json({ ok: false, message: "An account with these details already exists." }, { status: 409 });
  }
  console.error("[lifecare-auth] Unhandled auth error:", error);
  return Response.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 500 });
}

export async function runAuthHandler<T>(
  request: Request,
  fn: (body: Record<string, unknown>) => Promise<T>,
  options: { status?: number } = {},
): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return Response.json({ ok: false, message: "Invalid JSON payload." }, { status: 400 });
  }
  try {
    const result = await fn(body);
    return Response.json(result, { status: options.status ?? 200 });
  } catch (error) {
    return authErrorResponse(error);
  }
}
