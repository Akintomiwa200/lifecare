import type { Viewer } from "./types";
import { accessibleDomains, hasPermission, tablesForRole, type Permission } from "./permissions";

export type SidebarItem = {
  label: string;
  href: string;
  icon: string;
  exact?: boolean;
  badge?: string;
};

export type SidebarSection = {
  id: string;
  title: string;
  items: SidebarItem[];
};

/**
 * Pure, client-safe sidebar model. Sections and items depend on the viewer's
 * live role and permissions; module groups are filtered by ROLE_MODULES.
 */
export function getSidebarSections(viewer: Viewer): SidebarSection[] {
  const sections: SidebarSection[] = [];
  const can = (p: Permission) => viewer.permissions.includes(p) || hasPermission(viewer.role, p);

  if (viewer.isSuperAdmin && !viewer.activeOrgId) {
    sections.push({
      id: "platform",
      title: "SaaS Platform (Owner)",
      items: [
        { label: "Platform Overview", href: "/dashboard", icon: "LayoutDashboard", exact: true },
        { label: "Hospitals & Tenants", href: "/dashboard/hospitals", icon: "Building2" },
        { label: "Subscriptions & Plans", href: "/dashboard/subscriptions", icon: "CreditCard" },
        { label: "Global Users", href: "/dashboard/users", icon: "Users" },
        { label: "Roles & Permissions", href: "/dashboard/roles", icon: "ShieldCheck" },
        { label: "Audit & Security Logs", href: "/dashboard/audit", icon: "ScrollText" },
      ],
    });
    return sections;
  }

  // Hospital workspace (or Super Admin inside a hospital tenant context)
  const hospitalItems: SidebarItem[] = [
    { label: viewer.isSuperAdmin ? "Hospital Command Dashboard" : "Dashboard Overview", href: "/dashboard", icon: "LayoutDashboard", exact: true },
  ];
  if (viewer.activeOrgId && tablesForRole(viewer.role).includes("Patient")) {
    hospitalItems.push({ label: "Patients", href: "/dashboard/patients", icon: "Users" });
  }
  if (viewer.activeOrgId && (viewer.role === "DOCTOR" || viewer.role === "RECEPTIONIST")) {
    hospitalItems.push({ label: "Schedule", href: "/schedule", icon: "CalendarCheck" });
  }
  if (viewer.activeOrgId && can("appointments:write")) {
    hospitalItems.push({ label: "New Appointment", href: "/modules/patient/online-registration/new", icon: "CalendarCheck" });
  }
  if (can("users:manage")) {
    hospitalItems.push({ label: "Staff & Approvals", href: "/dashboard/staff", icon: "UserCog" });
  }
  if (can("roles:view") || viewer.role === "HOSPITAL_ADMIN") {
    hospitalItems.push({ label: "Roles & Permissions", href: "/dashboard/roles", icon: "ShieldCheck" });
  }
  if (can("tenant:manage") || viewer.isSuperAdmin) {
    hospitalItems.push({ label: viewer.isSuperAdmin ? "Tenant Subscription" : "Subscription & Plan", href: "/dashboard/subscriptions", icon: "CreditCard" });
    hospitalItems.push({ label: "Hospital Settings", href: "/dashboard/settings", icon: "Settings2" });
  }
  if (can("audit:view")) {
    hospitalItems.push({ label: "Audit Trail", href: "/dashboard/audit", icon: "ScrollText" });
  }
  hospitalItems.push({ label: "Account & Password", href: "/dashboard/account", icon: "KeyRound" });

  sections.push({
    id: "workspace",
    title: viewer.isSuperAdmin ? "Tenant Workspace" : "Hospital Management",
    items: hospitalItems,
  });

  if (viewer.isSuperAdmin) {
    sections.push({
      id: "platform-links",
      title: "SaaS Owner",
      items: [
        { label: "All Hospitals & Tenants", href: "/dashboard/hospitals", icon: "Building2" },
        { label: "Global Users", href: "/dashboard/users", icon: "Users" },
        { label: "Platform Subscriptions", href: "/dashboard/subscriptions", icon: "CreditCard" },
      ],
    });
  }

  // Non-admin clinical/operational staff also get a personal workspace entry.
  if (!can("users:manage") && viewer.role !== "HOSPITAL_ADMIN") {
    // Already added account & password above.
  }

  return sections;
}

export function getAllowedDomainGroups(viewer: Viewer) {
  return accessibleDomains(viewer.role).map((domain) => ({
    ...domain,
    modules: domain.modules.filter((m) => viewer.moduleSlugs.includes(m.slug)),
  })).filter((d) => d.modules.length > 0);
}

export function getDashboardPageMeta(pathname: string): { title: string; subtitle: string } | null {
  const map: Record<string, { title: string; subtitle: string }> = {
      "/schedule": {
        title: "Schedule",
        subtitle: "Live appointment calendar",
      },
    "/dashboard": {
      title: "Dashboard Overview",
      subtitle: "Real-time operations tailored to your role and hospital context",
    },
    "/dashboard/hospitals": {
      title: "Hospitals & Tenants",
      subtitle: "Create hospital tenants, manage join codes, suspend or activate subscriptions",
    },
    "/dashboard/subscriptions": {
      title: "Subscriptions & Plans",
      subtitle: "SaaS plan tiers, MRR, trial periods and tenant billing status",
    },
    "/dashboard/users": {
      title: "Global Users",
      subtitle: "Every account across all hospital tenants on the Lifecare platform",
    },
    "/dashboard/staff": {
      title: "Staff & Approvals",
      subtitle: "Provision staff, approve code-join requests, assign roles and share hospital join code",
    },
    "/dashboard/roles": {
      title: "Roles & Permissions",
      subtitle: "Live RBAC matrix controlling sidebar, top bar, modules and API actions",
    },
    "/dashboard/settings": {
      title: "Hospital Settings",
      subtitle: "Hospital profile, join code, staff auto-approval and operational configuration",
    },
    "/dashboard/audit": {
      title: "Audit & Security Logs",
      subtitle: "Real-time stream of domain changes, logins, role updates and security events",
    },
    "/dashboard/account": {
      title: "Account & Security",
      subtitle: "Your profile, active role permissions and password management",
    },
    "/dashboard/patients": {
      title: "Patients",
      subtitle: "Hospital patient directory — open any patient for their exclusive record and subpages",
    },
    "/modules/patient/online-registration/new": {
      title: "New Appointment",
      subtitle: "Book an appointment for an existing patient registered at this hospital",
    },
    "/dashboard/appointments/new": {
      title: "New Appointment",
      subtitle: "Book an appointment for an existing patient registered at this hospital",
    },
  };
  if (map[pathname]) return map[pathname];
  if (pathname.startsWith("/dashboard/patients/")) {
    return {
      title: "Patient Record",
      subtitle: "Exclusive patient chart — demographics, appointments, visits, medical records, orders and billing",
    };
  }
  return null;
}
