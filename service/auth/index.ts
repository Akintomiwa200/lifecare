import "server-only";
import { headers } from "next/headers";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import {
  ensurePlatformBootstrap,
  generateUniqueOrgCode,
  mirrorStaffUser,
  provisionTenantData,
  recordPlatformEvent,
} from "@/lib/data/provisioning";
import { getPlan, normalizePlan } from "@/lib/domain/plans";
import { emitControlMessage } from "@/lib/realtime/event-bus";
import {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  maskEmail,
  maskPhone,
  normalizeEmail,
  normalizeOrgCode,
  normalizePhone,
  PASSWORD_HINT,
  phoneSearchKey,
  suggestOrgCode,
} from "@/lib/auth/format";
import { isAppRole, ROLE_LABELS, SELF_SIGNUP_ROLES, type AppRole } from "@/lib/auth/roles";
import {
  generateTemporaryPassword,
  generateVerificationCode,
  hashPassword,
  hashVerificationCode,
  sha256,
  verifyDummyPassword,
  verifyPassword,
} from "@/lib/auth/password";
import {
  authStore,
  type AuthUserRecord,
  type CodePurpose,
  type ConsumeCodeResult,
  type VerificationCodeRecord,
} from "@/lib/auth/store";
import {
  clearSessionCookie,
  createSessionForUser,
  requestMetaFromHeaders,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  sendCredentialsEmail,
  sendPasswordChangedEmail,
  sendVerificationEmail,
  type DeliveryStatus,
} from "@/lib/mail/mailer";
import { sendCredentialsSms, sendVerificationSms } from "@/lib/sms/sms";

export const CODE_TTL_SECONDS = 10 * 60;
export const RESEND_COOLDOWN_SECONDS = 60;

export class AuthFlowError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "AUTH_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type DeliveryReport = {
  challengeId: string;
  maskedEmail: string;
  maskedPhone: string;
  email: DeliveryStatus;
  sms: DeliveryStatus;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  /** Present ONLY outside production for local development/testing. */
  devCode?: string;
};

function isProd() {
  return process.env.NODE_ENV === "production";
}

async function issueCodeAndSend(input: {
  subject: string;
  userId?: string | null;
  purpose: CodePurpose;
  targetEmail: string;
  targetPhone: string;
  name: string;
  payload?: string | null;
}): Promise<DeliveryReport> {
  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + CODE_TTL_SECONDS * 1000).toISOString();
  const record = await authStore.createCode({
    subject: input.subject,
    userId: input.userId ?? null,
    purpose: input.purpose,
    targetEmail: input.targetEmail || null,
    targetPhone: input.targetPhone || null,
    codeHash: hashVerificationCode(code),
    payload: input.payload ?? null,
    expiresAt,
  });

  const tasks: Promise<DeliveryStatus>[] = [
    input.targetEmail
      ? sendVerificationEmail({
          to: input.targetEmail,
          name: input.name,
          code,
          purpose: input.purpose,
        })
      : Promise.resolve({
          channel: "email",
          provider: "none",
          delivered: false,
          simulated: false,
          detail: "No email address on file",
        }),
    input.targetPhone
      ? sendVerificationSms({ to: input.targetPhone, code, purpose: input.purpose })
      : Promise.resolve({
          channel: "sms",
          provider: "none",
          delivered: false,
          simulated: false,
          detail: "No phone number on file",
        }),
  ];

  const [emailStatus, smsStatus] = await Promise.all(tasks);

  return {
    challengeId: record.id,
    maskedEmail: input.targetEmail ? maskEmail(input.targetEmail) : "Not on file",
    maskedPhone: input.targetPhone ? maskPhone(input.targetPhone) : "Not on file",
    email: emailStatus,
    sms: smsStatus,
    expiresInSeconds: CODE_TTL_SECONDS,
    resendAfterSeconds: RESEND_COOLDOWN_SECONDS,
    ...(!isProd() ? { devCode: code } : {}),
  };
}

async function consumeOrThrow(
  subject: string,
  purpose: CodePurpose,
  rawCode: string,
): Promise<VerificationCodeRecord> {
  const cleaned = rawCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleaned)) {
    throw new AuthFlowError("Enter the 6-digit verification code.", 400, "INVALID_CODE_FORMAT");
  }
  const latest = await authStore.getLatestCode(subject, purpose);
  if (!latest) {
    throw new AuthFlowError("No verification code found. Please request a new code.", 400, "CODE_NOT_FOUND");
  }
  const result: ConsumeCodeResult = await authStore.consumeCode(
    latest.id,
    hashVerificationCode(cleaned),
  );
  switch (result.status) {
    case "OK":
      return result.code;
    case "NOT_FOUND":
      throw new AuthFlowError("Verification code not found. Request a new code.", 400, "CODE_NOT_FOUND");
    case "CONSUMED":
      throw new AuthFlowError("This code has already been used. Please request a new one.", 400, "CODE_USED");
    case "EXPIRED":
      throw new AuthFlowError("This code has expired. Please request a new code.", 400, "CODE_EXPIRED");
    case "LOCKED":
      throw new AuthFlowError(
        "Too many incorrect attempts. This code is locked — please request a new one.",
        429,
        "CODE_LOCKED",
      );
    case "INVALID":
      throw new AuthFlowError(
        result.attemptsRemaining > 0
          ? `Incorrect code. ${result.attemptsRemaining} attempt${result.attemptsRemaining === 1 ? "" : "s"} remaining.`
          : "Too many incorrect attempts. Please request a new code.",
        400,
        "CODE_INVALID",
      );
  }
}

async function assertPhoneAvailable(phone: string) {
  if (!phone) return;
  if (!isValidPhone(phone)) {
    throw new AuthFlowError("Enter a valid phone number with country code (e.g. +234 803 123 4567).");
  }
  const existing = await authStore.getUserByPhone(phone);
  if (existing) {
    throw new AuthFlowError("An account with this phone number already exists. Please sign in.", 409);
  }
}

function assertPasswordAndEmail(email: string, password: string) {
  if (!isValidEmail(email)) throw new AuthFlowError("Enter a valid email address.");
  if (!isValidPassword(password)) throw new AuthFlowError(PASSWORD_HINT);
}

function assertOrgAccessible(
  org: ReturnType<typeof normalizeOrganization> | undefined,
): asserts org is ReturnType<typeof normalizeOrganization> {
  if (!org) throw new AuthFlowError("Hospital tenant not found.", 404);
  if (org.status !== "ACTIVE" || org.subscriptionStatus === "SUSPENDED") {
    throw new AuthFlowError(
      "This hospital's Lifecare subscription is suspended or inactive. Contact your Hospital Administrator or Lifecare support.",
      403,
      "TENANT_SUSPENDED",
    );
  }
}

function assertUserCanAuthenticate(user: AuthUserRecord) {
  if (user.status === "PENDING") {
    throw new AuthFlowError(
      "Your account is awaiting Hospital Administrator approval. You will be able to sign in once approved.",
      403,
      "PENDING_APPROVAL",
    );
  }
  if (user.status !== "ACTIVE") {
    throw new AuthFlowError("Your account has been suspended. Contact your administrator.", 403, "USER_SUSPENDED");
  }
}

async function establishSession(user: AuthUserRecord) {
  const hdrs = await headers();
  const meta = requestMetaFromHeaders(hdrs);
  const activeOrgId = user.role === "SUPER_ADMIN" ? null : user.orgId;
  const { token } = await createSessionForUser(user.id, activeOrgId, meta);
  await setSessionCookie(token);
  await authStore.updateUser(user.id, { lastLoginAt: new Date().toISOString() });
  return token;
}

// ── Signup ────────────────────────────────────────────────────────────────────

export type SignupHospitalInput = {
  hospitalName: string;
  city?: string;
  address?: string;
  country?: string;
  phone?: string;
  plan?: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  password: string;
};

type SignupHospitalPayload = {
  kind: "HOSPITAL";
  hospitalName: string;
  city: string | null;
  address: string | null;
  country: string;
  phone: string | null;
  plan: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  passwordHash: string;
  department: string;
};

export async function signupHospital(input: SignupHospitalInput): Promise<DeliveryReport> {
  await ensurePlatformBootstrap();
  const hospitalName = input.hospitalName.trim();
  const adminName = input.adminName.trim();
  const adminEmail = normalizeEmail(input.adminEmail);
  const adminPhone = normalizePhone(input.adminPhone);

  if (hospitalName.length < 2 || hospitalName.length > 140) {
    throw new AuthFlowError("Enter a hospital name between 2 and 140 characters.");
  }
  if (adminName.length < 2) throw new AuthFlowError("Enter the administrator's full name.");
  assertPasswordAndEmail(adminEmail, input.password);
  if (!isValidPhone(adminPhone)) {
    throw new AuthFlowError("Enter a valid admin phone number with country code (for SMS codes).");
  }

  if (await authStore.getUserByEmail(adminEmail)) {
    throw new AuthFlowError("An account with this email already exists. Sign in instead.", 409);
  }
  await assertPhoneAvailable(adminPhone);

  const plan = normalizePlan(input.plan);
  const payload: SignupHospitalPayload = {
    kind: "HOSPITAL",
    hospitalName,
    city: input.city?.trim() || null,
    address: input.address?.trim() || null,
    country: input.country?.trim() || "Nigeria",
    phone: input.phone?.trim() || adminPhone,
    plan,
    adminName,
    adminEmail,
    adminPhone,
    passwordHash: await hashPassword(input.password),
    department: "Administration",
  };

  return issueCodeAndSend({
    subject: adminEmail,
    purpose: "SIGNUP",
    targetEmail: adminEmail,
    targetPhone: adminPhone,
    name: adminName,
    payload: JSON.stringify(payload),
  });
}

export type SignupStaffInput = {
  hospitalCode: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  department?: string;
};

type SignupStaffPayload = {
  kind: "STAFF";
  orgId: string;
  orgCode: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: AppRole;
  department: string | null;
};

export async function signupStaff(input: SignupStaffInput): Promise<DeliveryReport> {
  await ensurePlatformBootstrap();
  const code = normalizeOrgCode(input.hospitalCode);
  const orgs = (await adapter.all("Organization")).map((o) => normalizeOrganization(o));
  const org = orgs.find((o) => o.code.toUpperCase() === code);
  if (!org) {
    throw new AuthFlowError(
      "Hospital join code not found. Check the code with your Hospital Administrator (e.g. KSH-LAGOS).",
      404,
      "ORG_CODE_NOT_FOUND",
    );
  }
  assertOrgAccessible(org);

  if (!(SELF_SIGNUP_ROLES as readonly string[]).includes(input.role)) {
    throw new AuthFlowError("Please choose a valid staff role.");
  }
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  if (name.length < 2) throw new AuthFlowError("Enter your full name.");
  assertPasswordAndEmail(email, input.password);
  if (!isValidPhone(phone)) {
    throw new AuthFlowError("Enter a valid phone number with country code (for SMS codes).");
  }

  if (await authStore.getUserByEmail(email)) {
    throw new AuthFlowError("An account with this email already exists. Sign in instead.", 409);
  }
  await assertPhoneAvailable(phone);

  const existingUsers = await authStore.listUsers({ orgId: org.id });
  const activeCount = existingUsers.filter((u) => u.status === "ACTIVE").length;
  if (activeCount >= org.maxStaff) {
    throw new AuthFlowError(
      `${org.name} has reached its plan limit of ${org.maxStaff} staff accounts. Ask the Hospital Admin to upgrade.`,
      403,
      "STAFF_LIMIT_REACHED",
    );
  }

  const payload: SignupStaffPayload = {
    kind: "STAFF",
    orgId: org.id,
    orgCode: org.code,
    name,
    email,
    phone,
    passwordHash: await hashPassword(input.password),
    role: input.role as AppRole,
    department: input.department?.trim() || null,
  };

  return issueCodeAndSend({
    subject: email,
    purpose: "SIGNUP",
    targetEmail: email,
    targetPhone: phone,
    name,
    payload: JSON.stringify(payload),
  });
}

export type VerifySignupResult = {
  ok: true;
  message: string;
  pendingApproval: boolean;
  redirectTo: string;
  role: AppRole;
  hospitalName?: string;
};

export async function verifySignupCode(input: {
  email: string;
  code: string;
}): Promise<VerifySignupResult> {
  await ensurePlatformBootstrap();
  const email = normalizeEmail(input.email);
  const record = await consumeOrThrow(email, "SIGNUP", input.code);
  if (!record.payload) {
    throw new AuthFlowError("Signup session payload missing. Please sign up again.");
  }

  const payload = JSON.parse(record.payload) as SignupHospitalPayload | SignupStaffPayload;
  const now = new Date().toISOString();

  if (payload.kind === "HOSPITAL") {
    if (await authStore.getUserByEmail(payload.adminEmail)) {
      throw new AuthFlowError("An account with this email already exists. Please sign in.", 409);
    }
    const plan = getPlan(payload.plan);
    const baseCode = suggestOrgCode(payload.hospitalName, payload.city ?? undefined);
    const uniqueCode = await generateUniqueOrgCode(baseCode);
    const trialEnds = new Date(Date.now() + 14 * 86_400_000).toISOString();

    const createdOrg = await adapter.insert("Organization", {
      code: uniqueCode,
      name: payload.hospitalName,
      type: "HOSPITAL",
      status: "ACTIVE",
      city: payload.city,
      plan: plan.id,
      subscriptionStatus: "TRIAL",
      subscriptionEndsAt: trialEnds,
      contactEmail: payload.adminEmail,
      phone: payload.phone ?? payload.adminPhone,
      address: payload.address,
      country: payload.country,
      maxStaff: plan.maxStaff,
      autoApproveStaff: true,
      createdAt: now,
    });

    const org = normalizeOrganization(createdOrg);
    await provisionTenantData(org, { includeDemoData: false, includeStaff: false });

    const user = await authStore.createUser({
      email: payload.adminEmail,
      phone: payload.adminPhone,
      name: payload.adminName,
      passwordHash: payload.passwordHash,
      role: "HOSPITAL_ADMIN",
      orgId: org.id,
      department: payload.department,
      status: "ACTIVE",
      emailVerifiedAt: now,
      phoneVerifiedAt: now,
      lastLoginAt: now,
      staffUserId: null,
    });
    await mirrorStaffUser(user);

    await recordPlatformEvent({
      orgId: org.id,
      action: "TENANT_CREATED",
      summary: `New hospital tenant ${org.name} (${org.code}) registered on ${plan.name} 14-day trial by ${user.email}`,
      actor: user.email,
      entityId: org.id,
    });
    await recordPlatformEvent({
      orgId: org.id,
      module: "security",
      action: "ACCOUNT_VERIFIED",
      summary: `Hospital Admin ${user.name} verified email & SMS and activated ${org.code}`,
      actor: user.email,
      entityType: "AuthUser",
      entityId: user.id,
    });

    emitControlMessage({
      action: "tenant_created",
      orgId: org.id,
      actor: user.email,
      message: `New hospital joined Lifecare: ${org.name} (${org.code})`,
    });
    emitControlMessage({
      action: "tenant_updated",
      orgId: org.id,
      message: `${org.name} tenant workspace provisioned`,
    });

    await establishSession(user);
    return {
      ok: true,
      message: `${org.name} is live! Your hospital code is ${org.code} — share it with staff to join.`,
      pendingApproval: false,
      redirectTo: "/dashboard",
      role: user.role,
      hospitalName: org.name,
    };
  }

  // Staff joining an existing hospital
  const orgs = (await adapter.all("Organization")).map((o) => normalizeOrganization(o));
  const org = orgs.find((o) => o.id === payload.orgId);
  assertOrgAccessible(org);
  if (await authStore.getUserByEmail(payload.email)) {
    throw new AuthFlowError("An account with this email already exists. Please sign in.", 409);
  }

  const status = org.autoApproveStaff ? "ACTIVE" : "PENDING";
  const user = await authStore.createUser({
    email: payload.email,
    phone: payload.phone,
    name: payload.name,
    passwordHash: payload.passwordHash,
    role: payload.role,
    orgId: org.id,
    department: payload.department,
    status,
    emailVerifiedAt: now,
    phoneVerifiedAt: now,
    lastLoginAt: status === "ACTIVE" ? now : null,
    staffUserId: null,
  });
  await mirrorStaffUser(user);

  await recordPlatformEvent({
    orgId: org.id,
    module: "security",
    action: status === "ACTIVE" ? "STAFF_JOINED" : "STAFF_PENDING_APPROVAL",
    summary: `${user.name} (${ROLE_LABELS[user.role]}) joined via code ${org.code} — ${status}`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  emitControlMessage({
    action: "user_updated",
    orgId: org.id,
    userId: user.id,
    actor: user.email,
    message: `${user.name} (${ROLE_LABELS[user.role]}) ${status === "ACTIVE" ? "joined" : "requested access to"} ${org.name}`,
  });

  if (status !== "ACTIVE") {
    return {
      ok: true,
      pendingApproval: true,
      message: `Email and phone verified! Your account at ${org.name} is pending Hospital Admin approval.`,
      redirectTo: "/login",
      role: user.role,
      hospitalName: org.name,
    };
  }

  await establishSession(user);
  return {
    ok: true,
    pendingApproval: false,
    message: `Welcome to ${org.name}, ${user.name}! Signed in as ${ROLE_LABELS[user.role]}.`,
    redirectTo: "/dashboard",
    role: user.role,
    hospitalName: org.name,
  };
}

// ── Login ─────────────────────────────────────────────────────────────────────

export async function loginWithPassword(input: {
  identifier: string;
  password: string;
}): Promise<{ redirectTo: string; role: AppRole; message: string }> {
  await ensurePlatformBootstrap();
  const identifier = input.identifier?.trim() ?? "";
  if (!identifier || !input.password) {
    throw new AuthFlowError("Enter your email (or phone) and password.");
  }
  const user = await authStore.getUserByLogin(identifier);
  if (!user) {
    await verifyDummyPassword(input.password);
    throw new AuthFlowError("Invalid email/phone or password.", 401, "INVALID_CREDENTIALS");
  }
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AuthFlowError("Invalid email/phone or password.", 401, "INVALID_CREDENTIALS");
  }

  assertUserCanAuthenticate(user);
  if (user.role !== "SUPER_ADMIN" && user.orgId) {
    const orgs = await adapter.all("Organization");
    assertOrgAccessible(orgs.find((o) => o.id === user.orgId) ? normalizeOrganization(orgs.find((o) => o.id === user.orgId)!) : undefined);
  }

  await establishSession(user);
  if (user.staffUserId) {
    await adapter.patch("StaffUser", user.staffUserId, { lastSeenAt: new Date().toISOString() });
  }

  await recordPlatformEvent({
    orgId: user.orgId ?? "platform",
    module: "security",
    action: "LOGIN_PASSWORD",
    summary: `${user.name} signed in with password (${ROLE_LABELS[user.role]})`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  return {
    redirectTo: "/dashboard",
    role: user.role,
    message: `Welcome back, ${user.name}.`,
  };
}

export async function requestLoginCode(input: { identifier: string }): Promise<DeliveryReport | { generic: true; message: string }> {
  await ensurePlatformBootstrap();
  const identifier = input.identifier?.trim();
  if (!identifier) throw new AuthFlowError("Enter your account email or phone number.");
  const user = await authStore.getUserByLogin(identifier);

  // Generic response for unknown identifiers prevents account enumeration.
  if (!user) {
    await new Promise((r) => setTimeout(r, 250));
    return {
      generic: true,
      message: "If an account matches those details, a sign-in code has been sent to its email and phone.",
    };
  }

  assertUserCanAuthenticate(user);
  if (user.role !== "SUPER_ADMIN" && user.orgId) {
    const orgs = await adapter.all("Organization");
    const raw = orgs.find((o) => o.id === user.orgId);
    assertOrgAccessible(raw ? normalizeOrganization(raw) : undefined);
  }

  const latestOtp = await authStore.getLatestCode(user.id, "LOGIN_OTP");
  if (latestOtp) assertCooldown(latestOtp);

  const report = await issueCodeAndSend({
    subject: user.id,
    userId: user.id,
    purpose: "LOGIN_OTP",
    targetEmail: user.email,
    targetPhone: user.phone,
    name: user.name,
  });

  return report;
}

export async function verifyLoginCode(input: {
  identifier: string;
  code: string;
}): Promise<{ redirectTo: string; role: AppRole; message: string }> {
  await ensurePlatformBootstrap();
  const user = await authStore.getUserByLogin(input.identifier?.trim() ?? "");
  if (!user) throw new AuthFlowError("Invalid or expired code.", 400, "CODE_INVALID");

  await consumeOrThrow(user.id, "LOGIN_OTP", input.code);
  assertUserCanAuthenticate(user);
  if (user.role !== "SUPER_ADMIN" && user.orgId) {
    const orgs = await adapter.all("Organization");
    const raw = orgs.find((o) => o.id === user.orgId);
    assertOrgAccessible(raw ? normalizeOrganization(raw) : undefined);
  }

  await establishSession(user);
  await recordPlatformEvent({
    orgId: user.orgId ?? "platform",
    module: "security",
    action: "LOGIN_OTP",
    summary: `${user.name} signed in with one-time email/SMS code`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  return {
    redirectTo: "/dashboard",
    role: user.role,
    message: `Signed in with verification code. Welcome, ${user.name}.`,
  };
}

export async function loginWithGoogleProfile(profile: {
  email: string;
  emailVerified: boolean;
  name: string;
}): Promise<{ redirectTo: string; role: AppRole; message: string }> {
  await ensurePlatformBootstrap();
  const email = normalizeEmail(profile.email);
  if (!profile.emailVerified || !isValidEmail(email)) {
    throw new AuthFlowError(
      "Your Google account email must be verified to sign in to Lifecare.",
      403,
      "GOOGLE_UNVERIFIED_EMAIL",
    );
  }

  const user = await authStore.getUserByEmail(email);
  if (!user) {
    throw new AuthFlowError(
      `No Lifecare account is registered for ${email}. Create a hospital workspace or join your hospital staff first.`,
      404,
      "GOOGLE_NO_ACCOUNT",
    );
  }

  assertUserCanAuthenticate(user);
  if (user.role !== "SUPER_ADMIN" && user.orgId) {
    const orgs = await adapter.all("Organization");
    const raw = orgs.find((o) => o.id === user.orgId);
    assertOrgAccessible(raw ? normalizeOrganization(raw) : undefined);
  }

  const now = new Date().toISOString();
  await establishSession(user);
  if (!user.emailVerifiedAt) {
    await authStore.updateUser(user.id, { emailVerifiedAt: now });
  }
  if (user.staffUserId) {
    await adapter.patch("StaffUser", user.staffUserId, { lastSeenAt: now });
  }

  await recordPlatformEvent({
    orgId: user.orgId ?? "platform",
    module: "security",
    action: "LOGIN_GOOGLE",
    summary: `${user.name} signed in with Google (${ROLE_LABELS[user.role]})`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  emitControlMessage({
    action: "user_updated",
    orgId: user.orgId,
    userId: user.id,
    actor: user.email,
    message: `${user.name} signed in with Google`,
  });

  return {
    redirectTo: "/dashboard",
    role: user.role,
    message: `Welcome back, ${user.name}.`,
  };
}

// ── Forgot / Reset password ──────────────────────────────────────────────────

export async function forgotPassword(input: { identifier: string }): Promise<
  | ({ generic?: false } & DeliveryReport & { message: string })
  | { generic: true; message: string }
> {
  await ensurePlatformBootstrap();
  const identifier = input.identifier?.trim();
  if (!identifier) throw new AuthFlowError("Enter your account email or phone number.");
  const user = await authStore.getUserByLogin(identifier);

  if (!user || user.status === "SUSPENDED") {
    await new Promise((r) => setTimeout(r, 250));
    return {
      generic: true,
      message: "If an account matches those details, a password reset code has been sent to its email and phone.",
    };
  }

  const report = await issueCodeAndSend({
    subject: user.id,
    userId: user.id,
    purpose: "PASSWORD_RESET",
    targetEmail: user.email,
    targetPhone: user.phone,
    name: user.name,
  });

  await recordPlatformEvent({
    orgId: user.orgId ?? "platform",
    module: "security",
    action: "PASSWORD_RESET_REQUESTED",
    summary: `Password reset code sent to email and SMS for ${user.email}`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  return {
    ...report,
    message: "A 6-digit reset code has been sent to both your email and phone number.",
  };
}

export async function resetPassword(input: {
  identifier: string;
  code: string;
  newPassword: string;
}): Promise<{ message: string; redirectTo: string }> {
  await ensurePlatformBootstrap();
  if (!isValidPassword(input.newPassword)) throw new AuthFlowError(PASSWORD_HINT);
  const user = await authStore.getUserByLogin(input.identifier?.trim() ?? "");
  if (!user) throw new AuthFlowError("Invalid or expired reset code.", 400, "CODE_INVALID");

  await consumeOrThrow(user.id, "PASSWORD_RESET", input.code);
  const now = new Date().toISOString();
  await authStore.updateUser(user.id, {
    passwordHash: await hashPassword(input.newPassword),
    emailVerifiedAt: user.emailVerifiedAt ?? now,
    phoneVerifiedAt: user.phoneVerifiedAt ?? now,
  });

  // Revoke all existing sessions across all devices.
  const revoked = await authStore.revokeUserSessions(user.id);
  emitControlMessage({
    action: "session_revoked",
    userId: user.id,
    message: "Your password was reset. All previous sessions were signed out.",
  });

  await recordPlatformEvent({
    orgId: user.orgId ?? "platform",
    module: "security",
    action: "PASSWORD_RESET_COMPLETED",
    summary: `Password reset for ${user.email}; ${revoked} active session(s) revoked`,
    actor: user.email,
    entityType: "AuthUser",
    entityId: user.id,
  });

  await sendPasswordChangedEmail({ to: user.email, name: user.name });

  return {
    message: "Password updated and all previous sessions signed out. Please sign in with your new password.",
    redirectTo: "/login",
  };
}

// ── Resend code ───────────────────────────────────────────────────────────────

export async function resendCode(input: {
  purpose: CodePurpose;
  identifier: string;
}): Promise<DeliveryReport | { generic: true; message: string }> {
  await ensurePlatformBootstrap();
  const identifier = input.identifier?.trim() ?? "";
  if (!identifier) throw new AuthFlowError("Missing email or account identifier.");

  if (input.purpose === "SIGNUP") {
    const email = normalizeEmail(identifier);
    const latest = await authStore.getLatestCode(email, "SIGNUP");
    if (!latest || !latest.payload) {
      throw new AuthFlowError("Signup request not found. Please fill in the signup form again.", 400);
    }
    assertCooldown(latest);
    const payload = JSON.parse(latest.payload) as SignupHospitalPayload | SignupStaffPayload;
    const targetEmail = payload.kind === "HOSPITAL" ? payload.adminEmail : payload.email;
    const targetPhone = payload.kind === "HOSPITAL" ? payload.adminPhone : payload.phone;
    const name = payload.kind === "HOSPITAL" ? payload.adminName : payload.name;
    return issueCodeAndSend({
      subject: email,
      purpose: "SIGNUP",
      targetEmail,
      targetPhone,
      name,
      payload: latest.payload,
    });
  }

  const user = await authStore.getUserByLogin(identifier);
  if (!user || (input.purpose === "PASSWORD_RESET" && user.status === "SUSPENDED")) {
    return {
      generic: true,
      message: "If an account matches, a fresh code has been sent to its email and phone.",
    };
  }
  if (input.purpose !== "LOGIN_OTP" && input.purpose !== "PASSWORD_RESET") {
    throw new AuthFlowError("Unsupported code purpose.");
  }
  const latest = await authStore.getLatestCode(user.id, input.purpose);
  if (latest) assertCooldown(latest);

  return issueCodeAndSend({
    subject: user.id,
    userId: user.id,
    purpose: input.purpose,
    targetEmail: user.email,
    targetPhone: user.phone,
    name: user.name,
  });
}

function assertCooldown(latest: VerificationCodeRecord) {
  const elapsed = (Date.now() - new Date(latest.createdAt).getTime()) / 1000;
  if (elapsed < RESEND_COOLDOWN_SECONDS) {
    const wait = Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed);
    throw new AuthFlowError(`Please wait ${wait} seconds before requesting another code.`, 429, "RESEND_COOLDOWN");
  }
}

// ── Authenticated account helpers ────────────────────────────────────────────

export async function changePassword(input: {
  userId: string;
  currentPassword: string;
  newPassword: string;
  keepCurrentSessionId?: string;
}): Promise<{ message: string }> {
  const user = await authStore.getUserById(input.userId);
  if (!user) throw new AuthFlowError("Account not found.", 404);
  const valid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!valid) throw new AuthFlowError("Your current password is incorrect.", 400);
  if (!isValidPassword(input.newPassword)) throw new AuthFlowError(PASSWORD_HINT);

  await authStore.updateUser(user.id, { passwordHash: await hashPassword(input.newPassword) });
  await authStore.revokeUserSessions(user.id, input.keepCurrentSessionId);

  return { message: "Password updated. Other devices have been signed out." };
}

export async function logoutCurrentSession(token: string | undefined): Promise<void> {
  if (token) {
    const session = await authStore.getSessionByTokenHash(sha256(token));
    if (session) await authStore.revokeSession(session.id);
  }
  await clearSessionCookie();
}

export function toSafeAuthUser(user: AuthUserRecord, orgName: string | null, orgCode: string | null) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: (isAppRole(user.role) ? user.role : "RECEPTIONIST") as AppRole,
    roleLabel: ROLE_LABELS[user.role] ?? user.role,
    orgId: user.orgId,
    orgName,
    orgCode,
    department: user.department,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    phoneVerifiedAt: user.phoneVerifiedAt,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    staffUserId: user.staffUserId,
  };
}

export { generateTemporaryPassword, sendCredentialsEmail, sendCredentialsSms, phoneSearchKey };
