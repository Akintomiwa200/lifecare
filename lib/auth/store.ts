import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/prisma/db";
import type { AppRole } from "./roles";
import { normalizeEmail, normalizePhone, phoneSearchKey } from "./format";
import { safeEqualHex } from "./password";

export type AuthUserRecord = {
  id: string;
  email: string;
  phone: string;
  name: string;
  passwordHash: string;
  role: AppRole;
  orgId: string | null;
  department: string | null;
  status: string; // ACTIVE | PENDING | SUSPENDED
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  lastLoginAt: string | null;
  staffUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthSessionRecord = {
  id: string;
  tokenHash: string;
  userId: string;
  activeOrgId: string | null;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string | null;
  revokedAt: string | null;
};

export type CodePurpose = "SIGNUP" | "PASSWORD_RESET" | "LOGIN_OTP";

export type VerificationCodeRecord = {
  id: string;
  subject: string;
  userId: string | null;
  purpose: CodePurpose;
  targetEmail: string | null;
  targetPhone: string | null;
  codeHash: string;
  payload: string | null;
  attempts: number;
  maxAttempts: number;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};

export type ConsumeCodeResult =
  | { status: "OK"; code: VerificationCodeRecord }
  | { status: "NOT_FOUND" }
  | { status: "CONSUMED" }
  | { status: "EXPIRED" }
  | { status: "LOCKED" }
  | { status: "INVALID"; attemptsRemaining: number };

export interface AuthStore {
  readonly mode: "postgres" | "demo";
  getUserById(id: string): Promise<AuthUserRecord | null>;
  getUserByEmail(email: string): Promise<AuthUserRecord | null>;
  getUserByPhone(phone: string): Promise<AuthUserRecord | null>;
  getUserByLogin(identifier: string): Promise<AuthUserRecord | null>;
  listUsers(filter?: { orgId?: string }): Promise<AuthUserRecord[]>;
  createUser(input: Omit<AuthUserRecord, "id" | "createdAt" | "updatedAt">): Promise<AuthUserRecord>;
  updateUser(
    id: string,
    patch: Partial<Omit<AuthUserRecord, "id" | "createdAt">>,
  ): Promise<AuthUserRecord | null>;

  createSession(input: Omit<AuthSessionRecord, "id" | "createdAt" | "lastSeenAt" | "revokedAt">): Promise<AuthSessionRecord>;
  getSessionById(id: string): Promise<AuthSessionRecord | null>;
  getSessionByTokenHash(tokenHash: string): Promise<AuthSessionRecord | null>;
  updateSession(
    id: string,
    patch: Partial<Omit<AuthSessionRecord, "id" | "createdAt">>,
  ): Promise<AuthSessionRecord | null>;
  revokeSession(id: string): Promise<void>;
  revokeUserSessions(userId: string, exceptSessionId?: string): Promise<number>;
  revokeOrgSessions(orgId: string): Promise<number>;
  countActiveSessions(): Promise<number>;

  createCode(
    input: Omit<VerificationCodeRecord, "id" | "createdAt" | "attempts" | "consumedAt" | "maxAttempts"> & { maxAttempts?: number },
  ): Promise<VerificationCodeRecord>;
  getCodeById(id: string): Promise<VerificationCodeRecord | null>;
  getLatestCode(subject: string, purpose: CodePurpose): Promise<VerificationCodeRecord | null>;
  consumeCode(id: string, codeHash: string): Promise<ConsumeCodeResult>;
  invalidateActiveCodes(subject: string, purpose: CodePurpose): Promise<void>;
}

class Mutex {
  private tail: Promise<unknown> = Promise.resolve();
  run<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.tail.then(fn, fn);
    this.tail = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }
}

// ── Prisma implementation ─────────────────────────────────────────────────────

type ModelAccessor = {
  all: () => Promise<unknown[]>;
  create: (values: Record<string, unknown>) => Promise<unknown>;
  where: (filter: Record<string, unknown>) => {
    updateFirst: (values: Record<string, unknown>) => Promise<unknown>;
  };
};

const DATE_FIELDS = new Set([
  "createdAt",
  "updatedAt",
  "emailVerifiedAt",
  "phoneVerifiedAt",
  "lastLoginAt",
  "expiresAt",
  "lastSeenAt",
  "revokedAt",
  "consumedAt",
]);

function toPrismaValues(values: Record<string, unknown>, isCreate: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) continue;
    if (key === "id" || (!isCreate && key === "createdAt")) continue;
    if (DATE_FIELDS.has(key) && typeof value === "string") {
      out[key] = new Date(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

function fromPrismaRow<T>(row: unknown): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    out[key] = value instanceof Date ? value.toISOString() : value;
  }
  return out as T;
}

class PrismaAuthStore implements AuthStore {
  readonly mode = "postgres" as const;
  private mutex = new Mutex();

  private model(name: "AuthUser" | "AuthSession" | "VerificationCode"): ModelAccessor {
    return (db.orm.public as unknown as Record<string, ModelAccessor>)[name];
  }

  private async all<T>(name: "AuthUser" | "AuthSession" | "VerificationCode"): Promise<T[]> {
    const rows = await this.model(name).all();
    return rows.map((r) => fromPrismaRow<T>(r));
  }

  private async create<T>(name: "AuthUser" | "AuthSession" | "VerificationCode", values: Record<string, unknown>): Promise<T> {
    const row = await this.model(name).create(toPrismaValues(values, true));
    return fromPrismaRow<T>(row);
  }

  private async patch<T>(
    name: "AuthUser" | "AuthSession" | "VerificationCode",
    id: string,
    values: Record<string, unknown>,
  ): Promise<T | null> {
    const row = await this.model(name).where({ id }).updateFirst(toPrismaValues(values, false));
    return row ? fromPrismaRow<T>(row) : null;
  }

  async getUserById(id: string) {
    return (await this.all<AuthUserRecord>("AuthUser")).find((u) => u.id === id) ?? null;
  }
  async getUserByEmail(email: string) {
    const norm = normalizeEmail(email);
    return (await this.all<AuthUserRecord>("AuthUser")).find((u) => normalizeEmail(u.email) === norm) ?? null;
  }
  async getUserByPhone(phone: string) {
    const key = phoneSearchKey(phone);
    if (!key) return null;
    return (await this.all<AuthUserRecord>("AuthUser")).find((u) => phoneSearchKey(u.phone) === key) ?? null;
  }
  async getUserByLogin(identifier: string) {
    const trimmed = identifier.trim();
    if (trimmed.includes("@")) return this.getUserByEmail(trimmed);
    const byPhone = await this.getUserByPhone(trimmed);
    if (byPhone) return byPhone;
    return this.getUserByEmail(trimmed);
  }
  async listUsers(filter?: { orgId?: string }) {
    const all = await this.all<AuthUserRecord>("AuthUser");
    return filter?.orgId ? all.filter((u) => u.orgId === filter.orgId) : all;
  }

  async createUser(input: Omit<AuthUserRecord, "id" | "createdAt" | "updatedAt">): Promise<AuthUserRecord> {
    const now = new Date().toISOString();
    return this.mutex.run(() =>
      this.create<AuthUserRecord>("AuthUser", {
        ...input,
        email: normalizeEmail(input.email),
        phone: normalizePhone(input.phone),
        createdAt: now,
        updatedAt: now,
      }),
    );
  }

  async updateUser(id: string, patch: Partial<Omit<AuthUserRecord, "id" | "createdAt">>): Promise<AuthUserRecord | null> {
    return this.mutex.run(async () => {
      const values: Record<string, unknown> = { ...patch, updatedAt: new Date().toISOString() };
      if (patch.email) values.email = normalizeEmail(patch.email);
      if (patch.phone) values.phone = normalizePhone(patch.phone);
      return this.patch<AuthUserRecord>("AuthUser", id, values);
    });
  }

  async createSession(input: Omit<AuthSessionRecord, "id" | "createdAt" | "lastSeenAt" | "revokedAt">): Promise<AuthSessionRecord> {
    return this.mutex.run(() =>
      this.create<AuthSessionRecord>("AuthSession", {
        ...input,
        createdAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
        revokedAt: null,
      }),
    );
  }
  async getSessionById(id: string) {
    return (await this.all<AuthSessionRecord>("AuthSession")).find((s) => s.id === id) ?? null;
  }
  async getSessionByTokenHash(tokenHash: string) {
    return (await this.all<AuthSessionRecord>("AuthSession")).find((s) => s.tokenHash === tokenHash) ?? null;
  }
  async updateSession(id: string, patch: Partial<Omit<AuthSessionRecord, "id" | "createdAt">>) {
    return this.mutex.run(() => this.patch<AuthSessionRecord>("AuthSession", id, patch));
  }
  async revokeSession(id: string) {
    await this.updateSession(id, { revokedAt: new Date().toISOString() });
  }
  async revokeUserSessions(userId: string, exceptSessionId?: string): Promise<number> {
    return this.mutex.run(async () => {
      const now = new Date().toISOString();
      const all = await this.all<AuthSessionRecord>("AuthSession");
      let count = 0;
      for (const s of all) {
        if (s.userId !== userId || s.revokedAt || s.id === exceptSessionId) continue;
        await this.patch("AuthSession", s.id, { revokedAt: now });
        count++;
      }
      return count;
    });
  }
  async revokeOrgSessions(orgId: string): Promise<number> {
    return this.mutex.run(async () => {
      const users = (await this.all<AuthUserRecord>("AuthUser")).filter((u) => u.orgId === orgId);
      const ids = new Set(users.map((u) => u.id));
      const now = new Date().toISOString();
      const sessions = await this.all<AuthSessionRecord>("AuthSession");
      let count = 0;
      for (const s of sessions) {
        if (!ids.has(s.userId) || s.revokedAt) continue;
        await this.patch("AuthSession", s.id, { revokedAt: now });
        count++;
      }
      return count;
    });
  }
  async countActiveSessions(): Promise<number> {
    const now = Date.now();
    return (await this.all<AuthSessionRecord>("AuthSession")).filter(
      (s) => !s.revokedAt && new Date(s.expiresAt).getTime() > now,
    ).length;
  }

  async createCode(
    input: Omit<VerificationCodeRecord, "id" | "createdAt" | "attempts" | "consumedAt" | "maxAttempts"> & { maxAttempts?: number },
  ): Promise<VerificationCodeRecord> {
    return this.mutex.run(async () => {
      const now = new Date().toISOString();
      // Invalidate earlier unconsumed codes for this subject + purpose.
      const existing = await this.all<VerificationCodeRecord>("VerificationCode");
      for (const c of existing) {
        if (c.subject === input.subject && c.purpose === input.purpose && !c.consumedAt) {
          await this.patch("VerificationCode", c.id, { consumedAt: now });
        }
      }
      return this.create<VerificationCodeRecord>("VerificationCode", {
        ...input,
        maxAttempts: input.maxAttempts ?? 5,
        attempts: 0,
        consumedAt: null,
        createdAt: now,
      });
    });
  }
  async getCodeById(id: string) {
    return (await this.all<VerificationCodeRecord>("VerificationCode")).find((c) => c.id === id) ?? null;
  }
  async getLatestCode(subject: string, purpose: CodePurpose) {
    const all = (await this.all<VerificationCodeRecord>("VerificationCode")).filter(
      (c) => c.subject === subject && c.purpose === purpose,
    );
    all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all[0] ?? null;
  }
  async consumeCode(id: string, codeHash: string): Promise<ConsumeCodeResult> {
    return this.mutex.run(async () => {
      const code = (await this.all<VerificationCodeRecord>("VerificationCode")).find((c) => c.id === id);
      if (!code) return { status: "NOT_FOUND" };
      if (code.attempts >= code.maxAttempts) return { status: "LOCKED" };
      if (code.consumedAt) return { status: "CONSUMED" };
      if (new Date(code.expiresAt).getTime() <= Date.now()) return { status: "EXPIRED" };

      if (!safeEqualHex(code.codeHash, codeHash)) {
        const attempts = code.attempts + 1;
        await this.patch("VerificationCode", id, { attempts });
        return { status: "INVALID", attemptsRemaining: Math.max(0, code.maxAttempts - attempts) };
      }

      const updated = await this.patch<VerificationCodeRecord>("VerificationCode", id, {
        consumedAt: new Date().toISOString(),
        attempts: code.attempts + 1,
      });
      return { status: "OK", code: updated ?? { ...code, consumedAt: new Date().toISOString() } };
    });
  }
  async invalidateActiveCodes(subject: string, purpose: CodePurpose): Promise<void> {
    await this.mutex.run(async () => {
      const now = new Date().toISOString();
      const all = await this.all<VerificationCodeRecord>("VerificationCode");
      for (const c of all) {
        if (c.subject === subject && c.purpose === purpose && !c.consumedAt) {
          await this.patch("VerificationCode", c.id, { consumedAt: now });
        }
      }
    });
  }
}

// ── Demo JSON-file implementation ─────────────────────────────────────────────

type AuthStateFile = {
  users: AuthUserRecord[];
  sessions: AuthSessionRecord[];
  codes: VerificationCodeRecord[];
};

const AUTH_FILE = path.join(process.cwd(), ".lifecare", "auth-store.json");

class MemoryAuthStore implements AuthStore {
  readonly mode = "demo" as const;
  private state: AuthStateFile = { users: [], sessions: [], codes: [] };
  private mutex = new Mutex();
  private readyPromise: Promise<void>;

  constructor() {
    this.readyPromise = this.load();
  }

  private async load() {
    try {
      const raw = await readFile(AUTH_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<AuthStateFile>;
      this.state = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        codes: Array.isArray(parsed.codes) ? parsed.codes : [],
      };
    } catch {
      // First run.
    }
  }

  private async persist() {
    await mkdir(path.dirname(AUTH_FILE), { recursive: true });
    await writeFile(AUTH_FILE, JSON.stringify(this.state, null, 2), "utf8");
  }

  private async ready() {
    await this.readyPromise;
  }

  async getUserById(id: string) {
    await this.ready();
    return this.state.users.find((u) => u.id === id) ?? null;
  }
  async getUserByEmail(email: string) {
    await this.ready();
    const norm = normalizeEmail(email);
    return this.state.users.find((u) => normalizeEmail(u.email) === norm) ?? null;
  }
  async getUserByPhone(phone: string) {
    await this.ready();
    const key = phoneSearchKey(phone);
    if (!key) return null;
    return this.state.users.find((u) => phoneSearchKey(u.phone) === key) ?? null;
  }
  async getUserByLogin(identifier: string) {
    await this.ready();
    const trimmed = identifier.trim();
    if (trimmed.includes("@")) return this.getUserByEmail(trimmed);
    return (await this.getUserByPhone(trimmed)) ?? this.getUserByEmail(trimmed);
  }
  async listUsers(filter?: { orgId?: string }) {
    await this.ready();
    const all = this.state.users.slice();
    return filter?.orgId ? all.filter((u) => u.orgId === filter.orgId) : all;
  }

  async createUser(input: Omit<AuthUserRecord, "id" | "createdAt" | "updatedAt">): Promise<AuthUserRecord> {
    return this.mutex.run(async () => {
      await this.ready();
      const email = normalizeEmail(input.email);
      if (this.state.users.some((u) => normalizeEmail(u.email) === email)) {
        throw new Error("An account with this email already exists.");
      }
      const now = new Date().toISOString();
      const record: AuthUserRecord = {
        ...input,
        email,
        phone: normalizePhone(input.phone),
        id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
        createdAt: now,
        updatedAt: now,
      };
      this.state.users.unshift(record);
      await this.persist();
      return record;
    });
  }

  async updateUser(id: string, patch: Partial<Omit<AuthUserRecord, "id" | "createdAt">>): Promise<AuthUserRecord | null> {
    return this.mutex.run(async () => {
      await this.ready();
      const idx = this.state.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const prev = this.state.users[idx];
      const next: AuthUserRecord = {
        ...prev,
        ...patch,
        id: prev.id,
        email: patch.email ? normalizeEmail(patch.email) : prev.email,
        phone: patch.phone ? normalizePhone(patch.phone) : prev.phone,
        updatedAt: new Date().toISOString(),
      };
      this.state.users[idx] = next;
      await this.persist();
      return next;
    });
  }

  async createSession(input: Omit<AuthSessionRecord, "id" | "createdAt" | "lastSeenAt" | "revokedAt">): Promise<AuthSessionRecord> {
    return this.mutex.run(async () => {
      await this.ready();
      const now = new Date();
      const record: AuthSessionRecord = {
        ...input,
        id: `ses_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
        createdAt: now.toISOString(),
        lastSeenAt: now.toISOString(),
        revokedAt: null,
      };
      this.state.sessions.unshift(record);
      // Prune sessions expired more than a day ago to keep the demo file compact.
      const cutoff = Date.now() - 86_400_000;
      this.state.sessions = this.state.sessions.filter(
        (s) => new Date(s.expiresAt).getTime() > cutoff || (!s.revokedAt && s.id === record.id),
      );
      await this.persist();
      return record;
    });
  }
  async getSessionById(id: string) {
    await this.ready();
    return this.state.sessions.find((s) => s.id === id) ?? null;
  }
  async getSessionByTokenHash(tokenHash: string) {
    await this.ready();
    return this.state.sessions.find((s) => s.tokenHash === tokenHash) ?? null;
  }
  async updateSession(id: string, patch: Partial<Omit<AuthSessionRecord, "id" | "createdAt">>) {
    return this.mutex.run(async () => {
      await this.ready();
      const idx = this.state.sessions.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      this.state.sessions[idx] = { ...this.state.sessions[idx], ...patch, id };
      await this.persist();
      return this.state.sessions[idx];
    });
  }
  async revokeSession(id: string) {
    await this.updateSession(id, { revokedAt: new Date().toISOString() });
  }
  async revokeUserSessions(userId: string, exceptSessionId?: string): Promise<number> {
    return this.mutex.run(async () => {
      await this.ready();
      const now = new Date().toISOString();
      let count = 0;
      this.state.sessions = this.state.sessions.map((s) => {
        if (s.userId === userId && !s.revokedAt && s.id !== exceptSessionId) {
          count++;
          return { ...s, revokedAt: now };
        }
        return s;
      });
      if (count) await this.persist();
      return count;
    });
  }
  async revokeOrgSessions(orgId: string): Promise<number> {
    return this.mutex.run(async () => {
      await this.ready();
      const userIds = new Set(this.state.users.filter((u) => u.orgId === orgId).map((u) => u.id));
      const now = new Date().toISOString();
      let count = 0;
      this.state.sessions = this.state.sessions.map((s) => {
        if (userIds.has(s.userId) && !s.revokedAt) {
          count++;
          return { ...s, revokedAt: now };
        }
        return s;
      });
      if (count) await this.persist();
      return count;
    });
  }
  async countActiveSessions(): Promise<number> {
    await this.ready();
    const now = Date.now();
    return this.state.sessions.filter((s) => !s.revokedAt && new Date(s.expiresAt).getTime() > now).length;
  }

  async createCode(
    input: Omit<VerificationCodeRecord, "id" | "createdAt" | "attempts" | "consumedAt" | "maxAttempts"> & { maxAttempts?: number },
  ): Promise<VerificationCodeRecord> {
    return this.mutex.run(async () => {
      await this.ready();
      const now = new Date().toISOString();
      this.state.codes = this.state.codes.map((c) =>
        c.subject === input.subject && c.purpose === input.purpose && !c.consumedAt
          ? { ...c, consumedAt: now }
          : c,
      );
      const record: VerificationCodeRecord = {
        id: `vc_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
        subject: input.subject,
        userId: input.userId ?? null,
        purpose: input.purpose,
        targetEmail: input.targetEmail ?? null,
        targetPhone: input.targetPhone ?? null,
        codeHash: input.codeHash,
        payload: input.payload ?? null,
        maxAttempts: input.maxAttempts ?? 5,
        attempts: 0,
        expiresAt: input.expiresAt,
        consumedAt: null,
        createdAt: now,
      };
      this.state.codes.unshift(record);
      // Keep last 500 codes at most.
      this.state.codes = this.state.codes.slice(0, 500);
      await this.persist();
      return record;
    });
  }

  async getCodeById(id: string) {
    await this.ready();
    return this.state.codes.find((c) => c.id === id) ?? null;
  }

  async getLatestCode(subject: string, purpose: CodePurpose) {
    await this.ready();
    const matches = this.state.codes.filter((c) => c.subject === subject && c.purpose === purpose);
    matches.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return matches[0] ?? null;
  }

  async consumeCode(id: string, codeHash: string): Promise<ConsumeCodeResult> {
    return this.mutex.run(async () => {
      await this.ready();
      const code = this.state.codes.find((c) => c.id === id);
      if (!code) return { status: "NOT_FOUND" };
      if (code.attempts >= code.maxAttempts) return { status: "LOCKED" };
      if (code.consumedAt) return { status: "CONSUMED" };
      if (new Date(code.expiresAt).getTime() <= Date.now()) return { status: "EXPIRED" };

      if (!safeEqualHex(code.codeHash, codeHash)) {
        code.attempts += 1;
        await this.persist();
        return { status: "INVALID", attemptsRemaining: Math.max(0, code.maxAttempts - code.attempts) };
      }

      code.consumedAt = new Date().toISOString();
      code.attempts += 1;
      await this.persist();
      return { status: "OK", code: { ...code } };
    });
  }

  async invalidateActiveCodes(subject: string, purpose: CodePurpose): Promise<void> {
    await this.mutex.run(async () => {
      await this.ready();
      const now = new Date().toISOString();
      this.state.codes = this.state.codes.map((c) =>
        c.subject === subject && c.purpose === purpose && !c.consumedAt ? { ...c, consumedAt: now } : c,
      );
      await this.persist();
    });
  }
}

const globalForAuthStore = globalThis as typeof globalThis & {
  __lifecareAuthStore?: AuthStore;
};

export function getAuthStore(): AuthStore {
  if (!globalForAuthStore.__lifecareAuthStore) {
    globalForAuthStore.__lifecareAuthStore = process.env.DATABASE_URL
      ? new PrismaAuthStore()
      : new MemoryAuthStore();
  }
  return globalForAuthStore.__lifecareAuthStore;
}

export const authStore: AuthStore = new Proxy({} as AuthStore, {
  get(_target, prop) {
    const store = getAuthStore() as unknown as Record<PropertyKey, unknown>;
    const value = store[prop];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(store) : value;
  },
});
