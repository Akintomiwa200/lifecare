import type { AppRole } from "./roles";
import type { Permission } from "./permissions";
import type { Organization } from "@/lib/domain/types";

export type Viewer = {
  userId: string;
  sessionId: string;
  name: string;
  email: string;
  phone: string;
  role: AppRole;
  roleLabel: string;
  department: string | null;
  /** Home hospital tenant (null for Super Admin). */
  orgId: string | null;
  /** Tenant context used for data reads and domain mutations (null = platform overview for Super Admin). */
  activeOrgId: string | null;
  /** Resolved hospital context name when inside a tenant. */
  activeOrgName: string | null;
  activeOrgCode: string | null;
  isSuperAdmin: boolean;
  permissions: Permission[];
  moduleSlugs: string[];
};

export type TenantSummary = {
  organization: Organization;
  staffCount: number;
  authUserCount: number;
  pendingStaffCount: number;
  patientCount: number;
  adminEmail: string | null;
};

export type SafeAuthUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AppRole;
  roleLabel: string;
  orgId: string | null;
  orgName: string | null;
  orgCode: string | null;
  department: string | null;
  status: string;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  staffUserId: string | null;
};
