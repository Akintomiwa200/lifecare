import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, resolveViewerByToken } from "./session";
import type { Viewer } from "./types";

export async function getCurrentViewerFromCookies(): Promise<Viewer | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return resolveViewerByToken(token);
}
