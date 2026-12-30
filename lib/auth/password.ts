import "server-only";
import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const SCRYPT_N = 16_384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

function scryptAsync(password: string, salt: string, keyLen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      keyLen,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 64 * 1024 * 1024 },
      (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey as Buffer);
      },
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, KEY_LEN);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, , , , salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, "hex");
    const derived = await scryptAsync(password, salt, expected.length);
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

let dummyHashPromise: Promise<string> | null = null;
/** Runs an equivalent scrypt derivation for nonexistent accounts to reduce timing side-channels. */
export async function verifyDummyPassword(password: string): Promise<void> {
  dummyHashPromise ??= hashPassword("timing-equalizer-password");
  const dummy = await dummyHashPromise;
  await verifyPassword(password, dummy);
}

export function generateVerificationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production" && !globalThis.__lifecareWarnedSecret) {
    globalThis.__lifecareWarnedSecret = true;
    console.warn("[lifecare-auth] AUTH_SECRET is missing or weak; using ephemeral fallback. Set AUTH_SECRET in production!");
  }
  return secret || "lifecare-local-dev-secret-change-in-production";
}

declare global {
  var __lifecareWarnedSecret: boolean | undefined;
}

export function hashVerificationCode(code: string): string {
  return createHmac("sha256", authSecret()).update(code.trim()).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return timingSafeEqual(bufA, bufB);
}

export function generateTemporaryPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
  let alpha = "Lc";
  for (let i = 0; i < 4; i++) alpha += letters[randomInt(0, letters.length)];
  return `${alpha}${randomInt(1000, 9999)}#${randomInt(10, 99)}`;
}
