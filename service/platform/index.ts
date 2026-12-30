import "server-only";
import { adapter } from "@/lib/data/adapter";
import { normalizeOrganization } from "@/lib/data/seed-data";
import {
  generateUniqueOrgCode,
  mirrorStaffUser,
  provisionTenantData,
  recordPlatformEvent,
} from "@/lib/data/provisioning";
import { getPlan, normalizePlan } from "@/lib/domain/plans";
import type { Organization, RealtimeEvent } from "@/lib/domain/types";
import { emitControlMessage } from "@/lib/realtime/event-bus";
import { authStore, type AuthUserRecord } from "@/lib/auth/store";
import { generateTemporaryPassword, hashPassword } from "@/lib/auth/password";
import { isAppRole, isHospitalRole, ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
import { viewerHasPermission } from "@/lib/auth/dal";
import type { TenantSummary, Viewer } from "@/lib/auth/types";
import { isValidEmail, isValidPassword, isValidPhone, normalizeEmail, normalizeOrgCode, normalizePhone, suggestOrgCode } from "@/lib/auth/format";
import { sendCredentialsEmail, type DeliveryStatus } from "@/lib/mail/mailer";
import { sendCredentialsSms } from "@/lib/sms/sms";
import { AuthFlowError, toSafeAuthUser } from "@/service/auth";

export async function listTenants(): Promise<TenantSummary[]> {
  const [orgsRaw, users, staff, patients] = await Promise.all([
    adapter.all("Organization"),
    authStore.listUsers(),
    adapter.all("StaffUser"),
    adapter.all("Patient"),
  ]);
  const orgs = orgsRaw.map((o) => normalizeOrganization(o));

  return orgs
    .map((organization) => {
      const orgUsers = users.filter((u) => u.orgId === organization.id);
      const admins = orgUsers.filter((u) => u.role === "HOSPITAL_ADMIN");
      return {
        organization,
        staffCount: staff.filter((s) => s.orgId === organization.id && s.status === "ACTIVE").length,
        authUserCount: orgUsers.filter((u) => u.status === "ACTIVE").length,
        pendingStaffCount: orgUsers.filter((u) => u.status === "PENDING").length,
        patientCount: patients.filter((p) => p.orgId === organization.id).length,
        adminEmail: admins[0]?.email ?? organization.contactEmail,
      };
    })
    .sort((a, b) => b.organization.createdAt.localeCompare(a.organization.createdAt));
}

export async function getPlatformOverview() {
  const tenants = await listTenants();
  const users = await authStore.listUsers();
  const activeSessions = await authStore.countActiveSessions();
  const eventsRaw = await adapter.all("RealtimeEvent");
  const recentEvents = eventsRaw
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 40);

  const mrrCents = tenants.reduce((sum, t) => {
    if (t.organization.subscriptionStatus !== "ACTIVE") return sum;
    return sum + getPlan(t.organization.plan).monthlyPriceCents;
  }, 0);

  const planBreakdown = (["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).map((plan) => ({
    plan,
    label: getPlan(plan).name,
    count: tenants.filter((t) => t.organization.plan === plan).length,
    revenueCents: tenants.filter((t) => t.organization.plan === plan && t.organization.subscriptionStatus === "ACTIVE").length * getPlan(plan).monthlyPriceCents,
  }));

  return {
    tenants,
    totals: {
      hospitals: tenants.length,
      activeHospitals: tenants.filter((t) => t.organization.status === "ACTIVE" && t.organization.subscriptionStatus !== "SUSPENDED").length,
      trialHospitals: tenants.filter((t) => t.organization.subscriptionStatus === "TRIAL").length,
      suspendedHospitals: tenants.filter((t) => t.organization.subscriptionStatus === "SUSPENDED" || t.organization.status !== "ACTIVE").length,
      users: users.length,
      superAdmins: users.filter((u) => u.role === "SUPER_ADMIN").length,
      hospitalAdmins: users.filter((u) => u.role === "HOSPITAL_ADMIN").length,
      pendingApprovals: users.filter((u) => u.status === "PENDING").length,
      activeSessions,
      mrrCents,
      patients: tenants.reduce((s, t) => s + t.patientCount, 0),
    },
    planBreakdown,
    recentEvents,
  };
}

export type CreateTenantByOwnerInput = {
  name: string;
  code?: string;
  city?: string;
  address?: string;
  country?: string;
  phone?: string;
  contactEmail?: string;
  plan?: string;
  subscriptionStatus?: string;
  autoApproveStaff?: boolean;
  includeDemoData?: boolean;
  adminName?: string;
  adminEmail?: string;
  adminPhone?: string;
  adminPassword?: string;
};

export async function createTenantByOwner(actor: Viewer, input: CreateTenantByOwnerInput) {
  const name = (input.name ?? "").trim();
  if (name.length < 2) throw new AuthFlowError("Hospital name is required.");
  const plan = getPlan(input.plan);
  const baseCode = input.code?.trim()
    ? normalizeOrgCode(input.code)
    : suggestOrgCode(name, input.city);
  const code = await generateUniqueOrgCode(baseCode || "HSP-01");
  const now = new Date().toISOString();
  const subStatus = ["TRIAL", "ACTIVE", "SUSPENDED"].includes(input.subscriptionStatus ?? "")
    ? input.subscriptionStatus!
    : "ACTIVE";

  const org = normalizeOrganization(
    await adapter.insert("Organization", {
      code,
      name,
      type: "HOSPITAL",
      status: "ACTIVE",
      city: input.city?.trim() || null,
      plan: plan.id,
      subscriptionStatus: subStatus,
      subscriptionEndsAt: new Date(Date.now() + (subStatus === "TRIAL" ? 14 : 365) * 86_400_000).toISOString(),
      contactEmail: input.contactEmail?.trim() || input.adminEmail?.trim() || null,
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      country: input.country?.trim() || "Nigeria",
      maxStaff: plan.maxStaff,
      autoApproveStaff: input.autoApproveStaff ?? true,
      createdAt: now,
    }),
  );

  await provisionTenantData(org, {
    includeDemoData: input.includeDemoData ?? false,
    includeStaff: false,
  });

  let tempPassword: string | undefined;
  let adminUser: AuthUserRecord | null = null;
  if (input.adminEmail && input.adminName) {
    const adminEmail = normalizeEmail(input.adminEmail);
    if (!isValidEmail(adminEmail)) throw new AuthFlowError("Admin email is invalid.");
    if (await authStore.getUserByEmail(adminEmail)) {
      throw new AuthFlowError("An account with the hospital admin email already exists.", 409);
    }
    const adminPhone = normalizePhone(input.adminPhone || org.phone || "");
    tempPassword = input.adminPassword && isValidPassword(input.adminPassword)
      ? input.adminPassword
      : generateTemporaryPassword();
    adminUser = await authStore.createUser({
      email: adminEmail,
      phone: adminPhone,
      name: input.adminName.trim(),
      passwordHash: await hashPassword(tempPassword),
      role: "HOSPITAL_ADMIN",
      orgId: org.id,
      department: "Administration",
      status: "ACTIVE",
      emailVerifiedAt: now,
      phoneVerifiedAt: now,
      lastLoginAt: null,
      staffUserId: null,
    });
    await mirrorStaffUser(adminUser);
    await sendCredentialsEmail({
      to: adminEmail,
      name: adminUser.name,
      loginEmail: adminEmail,
      temporaryPassword: tempPassword,
      hospitalName: org.name,
      hospitalCode: org.code,
    });
    if (adminPhone) {
      await sendCredentialsSms({
        to: adminPhone,
        hospitalName: org.name,
        temporaryPassword: tempPassword,
      });
    }
  }

  await recordPlatformEvent({
    orgId: org.id,
    action: "TENANT_CREATED",
    summary: `${org.name} (${org.code}) created on ${plan.name} plan by ${actor.name}`,
    actor: actor.email,
    entityId: org.id,
  });

  emitControlMessage({
    action: "tenant_created",
    orgId: org.id,
    actor: actor.email,
    message: `New hospital added: ${org.name} (${org.code})`,
  });

  return {
    organization: org,
    temporaryPassword: process.env.NODE_ENV !== "production" ? tempPassword : undefined,
    adminEmail: adminUser?.email ?? null,
  };
}

export type UpdateTenantPatch = {
  name?: string;
  code?: string;
  city?: string | null;
  address?: string | null;
  country?: string;
  phone?: string | null;
  contactEmail?: string | null;
  status?: string;
  subscriptionStatus?: string;
  plan?: string;
  maxStaff?: number;
  autoApproveStaff?: boolean;
  subscriptionEndsAt?: string | null;
};

export async function updateTenantByOwner(actor: Viewer, orgId: string, patch: UpdateTenantPatch) {
  const orgs = await adapter.all("Organization");
  const existing = orgs.find((o) => o.id === orgId);
  if (!existing) throw new AuthFlowError("Hospital not found.", 404);
  const before = normalizeOrganization(existing);

  const values: Partial<Organization> = {};
  if (patch.name !== undefined) {
    if (patch.name.trim().length < 2) throw new AuthFlowError("Hospital name is required.");
    values.name = patch.name.trim();
  }
  if (patch.code !== undefined) {
    const nextCode = normalizeOrgCode(patch.code);
    if (nextCode.length < 3) throw new AuthFlowError("Hospital code must be at least 3 characters.");
    if (orgs.some((o) => o.id !== orgId && o.code.toUpperCase() === nextCode.toUpperCase())) {
      throw new AuthFlowError(`Hospital code ${nextCode} is already in use.`, 409);
    }
    values.code = nextCode;
  }
  if (patch.city !== undefined) values.city = patch.city;
  if (patch.address !== undefined) values.address = patch.address;
  if (patch.country !== undefined) values.country = patch.country;
  if (patch.phone !== undefined) values.phone = patch.phone;
  if (patch.contactEmail !== undefined) values.contactEmail = patch.contactEmail;
  if (patch.status !== undefined) {
    if (!["ACTIVE", "SUSPENDED", "INACTIVE"].includes(patch.status)) {
      throw new AuthFlowError("Invalid hospital status.");
    }
    values.status = patch.status;
  }
  if (patch.subscriptionStatus !== undefined) {
    if (!["TRIAL", "ACTIVE", "PAST_DUE", "SUSPENDED", "CANCELLED"].includes(patch.subscriptionStatus)) {
      throw new AuthFlowError("Invalid subscription status.");
    }
    values.subscriptionStatus = patch.subscriptionStatus;
  }
  if (patch.plan !== undefined) {
    values.plan = normalizePlan(patch.plan);
    if (patch.maxStaff === undefined) values.maxStaff = getPlan(values.plan).maxStaff;
  }
  if (patch.maxStaff !== undefined) {
    if (!Number.isFinite(patch.maxStaff) || patch.maxStaff < 1) {
      throw new AuthFlowError("maxStaff must be a positive number.");
    }
    values.maxStaff = Math.round(patch.maxStaff);
  }
  if (patch.autoApproveStaff !== undefined) values.autoApproveStaff = Boolean(patch.autoApproveStaff);
  if (patch.subscriptionEndsAt !== undefined) values.subscriptionEndsAt = patch.subscriptionEndsAt;

  const patched = await adapter.patch("Organization", orgId, values);
  if (!patched) throw new AuthFlowError("Hospital not found.", 404);
  const updated = normalizeOrganization(patched);

  const nowSuspended =
    updated.status !== "ACTIVE" || updated.subscriptionStatus === "SUSPENDED";
  if (nowSuspended) {
    await authStore.revokeOrgSessions(orgId);
  }

  await recordPlatformEvent({
    orgId,
    action: "TENANT_UPDATED",
    summary: `Tenant ${updated.code} updated by ${actor.name}: ${Object.keys(values).map((k) => `${k}=${String((values as Record<string, unknown>)[k])}`).join(", ")}`,
    actor: actor.email,
    entityId: orgId,
  });

  emitControlMessage({
    action: nowSuspended ? "session_revoked" : "tenant_updated",
    orgId,
    actor: actor.email,
    message: nowSuspended
      ? `${updated.name} subscription has been suspended. Contact Lifecare support.`
      : `${updated.name} settings/subscription were updated by platform owner.`,
  });

  return { before, organization: updated };
}

export async function listManagedUsers(viewer: Viewer) {
  const isPlatform = viewerHasPermission(viewer, "platform:manage");
  const canUsers = viewerHasPermission(viewer, "users:manage");
  if (!isPlatform && !canUsers) {
    throw new AuthFlowError("You do not have permission to view user accounts.", 403);
  }
  const [users, orgs] = await Promise.all([authStore.listUsers(), adapter.all("Organization")]);
  const orgMap = new Map(orgs.map((o) => [o.id, normalizeOrganization(o)]));
  const scoped = isPlatform ? users : users.filter((u) => u.orgId === viewer.orgId);

  return scoped
    .map((u) => {
      const org = u.orgId ? orgMap.get(u.orgId) : undefined;
      return toSafeAuthUser(u, org?.name ?? null, org?.code ?? null);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateManagedUser(
  viewer: Viewer,
  targetUserId: string,
  patch: { role?: string; status?: string; department?: string | null; name?: string },
) {
  const target = await authStore.getUserById(targetUserId);
  if (!target) throw new AuthFlowError("User not found.", 404);

  const isPlatform = viewerHasPermission(viewer, "platform:manage");
  const canUsers = viewerHasPermission(viewer, "users:manage");
  if (!canUsers) throw new AuthFlowError("You do not have permission to manage users.", 403);

  if (!isPlatform) {
    if (target.orgId !== viewer.orgId || target.role === "SUPER_ADMIN") {
      throw new AuthFlowError("You can only manage staff within your own hospital.", 403);
    }
  } else if (target.role === "SUPER_ADMIN" && !viewer.isSuperAdmin) {
    throw new AuthFlowError("Only a Super Admin can modify Super Admin accounts.", 403);
  }

  const values: Partial<Omit<AuthUserRecord, "id" | "createdAt">> = {};
  if (patch.role !== undefined) {
    if (!isAppRole(patch.role)) throw new AuthFlowError("Invalid role.");
    if (patch.role === "SUPER_ADMIN" && !viewer.isSuperAdmin) {
      throw new AuthFlowError("Only a Super Admin can grant the Super Admin role.", 403);
    }
    if (!viewer.isSuperAdmin && !isHospitalRole(patch.role)) {
      throw new AuthFlowError("Invalid hospital staff role.", 403);
    }
    if (target.id === viewer.userId && patch.role !== target.role) {
      throw new AuthFlowError("You cannot change your own role. Ask another administrator.", 400);
    }
    values.role = patch.role;
  }

  if (patch.status !== undefined) {
    if (!["ACTIVE", "PENDING", "SUSPENDED"].includes(patch.status)) {
      throw new AuthFlowError("Invalid account status.");
    }
    if (target.id === viewer.userId && patch.status !== "ACTIVE") {
      throw new AuthFlowError("You cannot suspend your own active session.", 400);
    }
    values.status = patch.status;
  }
  if (patch.department !== undefined) values.department = patch.department;
  if (patch.name !== undefined) {
    if (patch.name.trim().length < 2) throw new AuthFlowError("Name is too short.");
    values.name = patch.name.trim();
  }

  const updated = await authStore.updateUser(target.id, values);
  if (!updated) throw new AuthFlowError("Failed to update user.", 500);
  await mirrorStaffUser(updated);

  const roleChanged = patch.role !== undefined && patch.role !== target.role;
  const statusChanged = patch.status !== undefined && patch.status !== target.status;

  if (updated.status !== "ACTIVE") {
    // Suspended or pending users are signed out immediately on all devices.
    await authStore.revokeUserSessions(updated.id);
  }

  await recordPlatformEvent({
    orgId: updated.orgId ?? "platform",
    module: "security",
    action: "USER_ACCESS_UPDATED",
    summary: `${viewer.name} updated ${updated.email} (${roleChanged ? `role -> ${updated.role}` : ""}${roleChanged && statusChanged ? ", " : ""}${statusChanged ? `status -> ${updated.status}` : ""})`,
    actor: viewer.email,
    entityType: "AuthUser",
    entityId: updated.id,
  });

  emitControlMessage({
    action: updated.status !== "ACTIVE" ? "session_revoked" : roleChanged || statusChanged ? "access_changed" : "user_updated",
    orgId: updated.orgId,
    userId: updated.id,
    actor: viewer.email,
    message:
      updated.status !== "ACTIVE"
        ? `Your account status is now ${updated.status}. You have been signed out.`
        : roleChanged
          ? `Your role was changed to ${ROLE_LABELS[updated.role]}. Refreshing your workspace...`
          : `Your account access was updated (${updated.status}).`,
  });

  const orgs = await adapter.all("Organization");
  const org = updated.orgId ? orgs.find((o) => o.id === updated.orgId) : undefined;
  return toSafeAuthUser(updated, org?.name ?? null, org?.code ?? null);
}

export type CreateManagedUserInput = {
  name: string;
  email: string;
  phone: string;
  role: string;
  orgId?: string | null;
  department?: string;
  password?: string;
};

export async function createManagedUser(viewer: Viewer, input: CreateManagedUserInput) {
  if (!viewerHasPermission(viewer, "users:manage")) {
    throw new AuthFlowError("You do not have permission to create staff accounts.", 403);
  }

  const orgId = viewer.isSuperAdmin ? input.orgId ?? null : viewer.orgId;
  let org: Organization | null = null;
  if (orgId) {
    const orgs = await adapter.all("Organization");
    const raw = orgs.find((o) => o.id === orgId);
    if (!raw) throw new AuthFlowError("Hospital not found.", 404);
    org = normalizeOrganization(raw);
  }

  let role: AppRole;
  if (input.role === "SUPER_ADMIN") {
    if (!viewer.isSuperAdmin) throw new AuthFlowError("Only Super Admin can create Super Admin accounts.", 403);
    role = "SUPER_ADMIN";
    if (!org) {
      // platform-level Super Admin without orgId is allowed.
    }
  } else {
    if (!org) throw new AuthFlowError("Select a hospital for this staff account.");
    if (!isHospitalRole(input.role)) throw new AuthFlowError("Select a valid hospital staff role.");
    role = input.role;
  }

  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  if (name.length < 2) throw new AuthFlowError("Full name is required.");
  if (!isValidEmail(email)) throw new AuthFlowError("Enter a valid email address.");
  if (phone && !isValidPhone(phone)) throw new AuthFlowError("Enter a valid phone number.");

  if (await authStore.getUserByEmail(email)) {
    throw new AuthFlowError("An account with this email already exists.", 409);
  }

  if (org) {
    const existingUsers = await authStore.listUsers({ orgId: org.id });
    if (existingUsers.filter((u) => u.status === "ACTIVE").length >= org.maxStaff) {
      throw new AuthFlowError(`Hospital staff limit (${org.maxStaff}) reached. Upgrade the plan first.`, 403);
    }
  }

  const temporaryPassword =
    input.password && isValidPassword(input.password) ? input.password : generateTemporaryPassword();
  const now = new Date().toISOString();

  const created = await authStore.createUser({
    email,
    phone,
    name,
    passwordHash: await hashPassword(temporaryPassword),
    role,
    orgId: role === "SUPER_ADMIN" && !org ? null : orgId,
    department: input.department?.trim() || null,
    status: "ACTIVE",
    emailVerifiedAt: now,
    phoneVerifiedAt: phone ? now : null,
    lastLoginAt: null,
    staffUserId: null,
  });
  await mirrorStaffUser(created);

  let emailStatus: DeliveryStatus | null = null;
  let smsStatus: DeliveryStatus | null = null;
  if (org) {
    emailStatus = await sendCredentialsEmail({
      to: email,
      name,
      loginEmail: email,
      temporaryPassword,
      hospitalName: org.name,
      hospitalCode: org.code,
    });
    if (phone) {
      smsStatus = await sendCredentialsSms({ to: phone, hospitalName: org.name, temporaryPassword });
    }
  }

  await recordPlatformEvent({
    orgId: created.orgId ?? "platform",
    module: "security",
    action: "STAFF_PROVISIONED",
    summary: `${viewer.name} provisioned ${name} (${email}) as ${ROLE_LABELS[role]}${org ? ` at ${org.name}` : ""}`,
    actor: viewer.email,
    entityType: "AuthUser",
    entityId: created.id,
  });

  emitControlMessage({
    action: "user_updated",
    orgId: created.orgId,
    userId: created.id,
    actor: viewer.email,
    message: `New staff account provisioned: ${name} (${ROLE_LABELS[role]})`,
  });

  return {
    user: toSafeAuthUser(created, org?.name ?? null, org?.code ?? null),
    temporaryPassword: process.env.NODE_ENV !== "production" ? temporaryPassword : undefined,
    emailStatus,
    smsStatus,
  };
}

export async function updateTenantSettingsByAdmin(viewer: Viewer, patch: UpdateTenantPatch & { regenerateCode?: boolean }) {
  if (!viewerHasPermission(viewer, "tenant:manage")) {
    throw new AuthFlowError("You do not have permission to update hospital settings.", 403);
  }
  const orgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId;
  if (!orgId) throw new AuthFlowError("Select a hospital workspace first.");

  const orgs = await adapter.all("Organization");
  const existing = orgs.find((o) => o.id === orgId);
  if (!existing) throw new AuthFlowError("Hospital not found.", 404);

  // Hospital Admins cannot change billing plan / subscription / seat limits themselves.
  const safePatch: UpdateTenantPatch = {
    name: patch.name,
    city: patch.city,
    address: patch.address,
    country: patch.country,
    phone: patch.phone,
    contactEmail: patch.contactEmail,
    autoApproveStaff: patch.autoApproveStaff,
  };
  if (viewer.isSuperAdmin) {
    Object.assign(safePatch, {
      plan: patch.plan,
      subscriptionStatus: patch.subscriptionStatus,
      maxStaff: patch.maxStaff,
      subscriptionEndsAt: patch.subscriptionEndsAt,
      status: patch.status,
    });
  }

  if (patch.regenerateCode) {
    const base = suggestOrgCode(patch.name || existing.name, patch.city ?? existing.city ?? undefined);
    safePatch.code = await generateUniqueOrgCode(base);
  } else if (patch.code !== undefined && viewer.isSuperAdmin) {
    safePatch.code = patch.code;
  }

  return updateTenantByOwner(viewer, orgId, safePatch);
}

export async function listAuditEvents(viewer: Viewer, limit = 200): Promise<RealtimeEvent[]> {
  if (!viewerHasPermission(viewer, "audit:view")) {
    throw new AuthFlowError("You do not have permission to view audit logs.", 403);
  }
  const events = await adapter.all("RealtimeEvent");
  const scopeOrgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId;
  const scoped = scopeOrgId
    ? events.filter((e) => e.orgId === scopeOrgId)
    : events.filter((e) => viewer.isSuperAdmin || e.orgId === viewer.orgId);
  return scoped
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, Math.min(Math.max(limit, 1), 500));
}

export async function listPendingApprovalsCount(orgId: string | null): Promise<number> {
  if (!orgId) return 0;
  const users = await authStore.listUsers({ orgId });
  return users.filter((u) => u.status === "PENDING").length;
}

export { isValidPhone };
