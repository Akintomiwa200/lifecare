# Changelog

All notable changes to **Lifecare** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) (pre-1.0 development: minor versions may introduce breaking changes).

## Release Types

| Section | Meaning |
| --- | --- |
| **Added** | New features and capabilities |
| **Changed** | Changes to existing functionality or behavior |
| **Deprecated** | Features marked for removal in future releases |
| **Removed** | Features removed in this release |
| **Fixed** | Bug fixes and reliability improvements |
| **Security** | Changes addressing vulnerabilities or strengthening defenses |

---

## [Unreleased]

### Added
- Comprehensive root-level documentation suite: completely rewritten `README.md` (setup, demo credentials, RBAC matrix, plans, env reference, email/SMS setup, full API + SSE reference, deployment checklist, troubleshooting), new `CODE_OF_CONDUCT.md` (Contributor Covenant v2.1), `CONTRIBUTING.md`, `SECURITY.md`, and `CHANGELOG.md` (Keep a Changelog format).
- Expanded `AGENTS.md` with project-specific architecture, command, tenancy/RBAC invariants, Next.js 16 / React 19 hook lint rules, and Windows workflow notes (preserving Next.js CLI managed blocks verbatim).
- Rewritten `LIFECARE.md` architecture and domain reference covering multi-tenancy, storage/auth adapters, real-time fanout, RBAC, Prisma 8 contract workflow, and all API endpoint groups.
- GitHub community templates: `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`, `.github/ISSUE_TEMPLATE/config.yml`, and `.github/PULL_REQUEST_TEMPLATE.md` with multi-tenancy/RBAC/security checklists.
- `package.json` `typecheck` script (`tsc --noEmit`) and explicit `"license": "UNLICENSED"` metadata.

### Removed
- Removed the collapsible **"Demo accounts (click to fill credentials)"** panel (and its `DEMO_ACCOUNTS` constant / `showDemo` state) from the `/login` UI (`component/auth/login-form.tsx`) so demo credentials are no longer displayed on the sign-in screen. Demo credentials remain documented in `README.md` for local testing.

### Fixed
- Tenant data provisioning (`provisionTenantData` in `lib/data/provisioning.ts`) now stamps every inserted row with `orgId: org.id` (`{ ...copy, orgId: org.id }`). Previously `orgId` was deleted from the template copy without being set on insert, leaving provisioned `MPH-ABUJA`, `SMH-PHC`, and newly created hospital rows without `orgId` (invisible to `getSnapshot` org filters, repeatedly re-provisioned on each process bootstrap, and violating Postgres `orgId` NOT NULL constraints).
- `.gitattributes` `linguist-generated` paths updated from stale `src/prisma/...` locations to the actual `prisma/contract.json` and `prisma/contract.d.ts` paths.

---

## [0.1.0] - 2026-12-30

Initial multi-tenant SaaS and real-time RBAC release built on the Ksatria Lifecare HIS domain core.

### Added

#### Multi-Tenancy and SaaS Platform
- **Hospital tenants as first-class `Organization` entities**, each with a unique join code (e.g., `KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC`), contact profile, `maxStaff` seat limit, `autoApproveStaff` flag, and subscription metadata.
- **Super Admin (Software Owner) experience** with a dedicated **Platform Overview** command center (`/dashboard` when `activeOrgId === null`), cross-tenant metrics, MRR/plan summaries, and global hospital management.
- **Top-bar hospital context switcher** allowing Super Admin to step into any hospital's live workspace (`activeOrgId`) and return to Platform Overview via `POST /api/auth/switch-tenant`.
- **Subscription plans** in `lib/domain/plans.ts`:
  - `STARTER` — $99/month, up to 30 staff seats
  - `PROFESSIONAL` — $299/month, up to 100 staff seats
  - `ENTERPRISE` — $799/month, up to 500 staff seats
- **Hospital self-signup provisioning** creating an isolated tenant with starter master data (departments, beds, tariffs, settings — `includeDemoData: false`), `autoApproveStaff: true`, and a 14-day `TRIAL`, with zero fake patients.
- **Tenant management APIs and UI** (`/dashboard/hospitals`, `/dashboard/subscriptions`, `/dashboard/users`, `/api/platform/*`) for creating hospitals, editing plans/subscriptions, suspending/reactivating tenants, and managing global user accounts.

#### Authentication (Email + SMS Verification)
- **Password hashing** with Node `crypto.scrypt` (`N=16384, r=8, p=1`, 64-byte derived key, random 16-byte salt, `timingSafeEqual`), plus dummy scrypt derivation for nonexistent accounts to reduce timing side-channels.
- **6-digit verification codes** (`crypto.randomInt`), HMAC-SHA256 hashed using `AUTH_SECRET`, stored in `AuthStore` (`PrismaAuthStore` or `MemoryAuthStore`):
  - Purposes: `SIGNUP`, `PASSWORD_RESET`, `LOGIN_OTP`
  - 10-minute expiration, 5-attempt lockout (`429 CODE_LOCKED`), 60-second resend cooldown, single-use `consumedAt`
- **Dual-channel code delivery** via Nodemailer SMTP (`lib/mail/mailer.ts`, HTML + plain text emails) and SMS (`lib/sms/sms.ts` supporting Africa's Talking sandbox, Twilio, and Termii, with automatic provider detection and console simulation fallback).
- **Delivery report metadata** on code endpoints (`maskedEmail`, `maskedPhone`, per-channel `DeliveryStatus`, `expiresInSeconds`, `resendAfterSeconds`) and non-production `devCode` for local testing without SMTP/SMS accounts.
- **Full auth route set**:
  - `POST /api/auth/signup` (hospital & staff modes)
  - `POST /api/auth/verify-code`
  - `POST /api/auth/login` (email or phone + password)
  - `POST /api/auth/login-code` (request + verify email/SMS OTP)
  - `POST /api/auth/resend-code`
  - `POST /api/auth/forgot-password` (non-enumerating generic success)
  - `POST /api/auth/reset-password` (revokes all sessions)
  - `POST /api/auth/logout` (server-side session revocation)
  - `GET /api/auth/me` (live `Viewer` profile)
  - `POST /api/auth/switch-tenant` (tenant context switching)
  - `POST /api/account/password` (change password while keeping current session, revoking others)
- **httpOnly session cookies** (`lifecare_session`) with `sameSite: "lax"`, `secure` in production, 7-day expiry, and SHA-256 hashed tokens stored in `AuthSession` with `revokedAt`, `activeOrgId`, `userAgent`, and `ipAddress`.
- **Staff onboarding by hospital join code** supporting self-selected `SELF_SIGNUP_ROLES` only, with automatic activation when `org.autoApproveStaff` is `true` and `PENDING` status (no session, `403 PENDING_APPROVAL` on login) when `autoApproveStaff` is `false`.
- **Auth UI pages** under `app/(auth)/`: `/login` (email + password sign-in and Google Sign-In button), `/signup` (hospital/staff tabs, email+SMS delivery badges, dev code banner, 60s countdown), and `/forgot-password` (request + reset flow), plus landing-page navbar **Log in** and **Sign up** links. (OTP sign-in is also available programmatically via `/api/auth/login-code`.)
- **Google Sign-In (OAuth 2.0 + OpenID Connect with PKCE)** via `lib/auth/google.ts` and `app/api/auth/google/route.ts` + `callback/route.ts`: `state` (timing-safe compare), PKCE `S256` challenge, and `nonce` stored in short-lived httpOnly cookie `lifecare_google_oauth` (10 min), ID-token `aud`/`nonce`/`iss` checks plus OIDC `userinfo` profile fetch. Signs in existing `AuthUser` accounts with a verified Google email (`loginWithGoogleProfile`); unknown emails are routed to `/signup` (`GOOGLE_NO_ACCOUNT`) rather than auto-provisioned. Env vars: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, optional `GOOGLE_REDIRECT_URI`.

#### Real-Time RBAC (10 Roles, 19 Permissions)
- **Role and permission model** (`lib/auth/roles.ts`, `lib/auth/permissions.ts`):
  - 10 roles: `SUPER_ADMIN`, `HOSPITAL_ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`, `LAB_TECHNICIAN`, `RADIOLOGIST`, `RECEPTIONIST`, `CASHIER`, `ACCOUNTANT`
  - 19 permissions (`platform:manage`, `tenant:manage`, `users:manage`, `roles:view`, `audit:view`, and 14 clinical/operational/financial action permissions)
- **Role-based table visibility (`ROLE_TABLES` / `tablesForRole`)** stripping disallowed tables from `tenantState` **before** `buildSnapshot()` so KPIs, charts, and tables cannot leak revenue or clinical aggregates.
- **Role-based module access (`ROLE_MODULES`)** gating sidebar module groups, executive dashboard domain/module cards, related-module links, and server page access on `/modules/[domain]/[slug]` (redirecting unauthorized visitors to `/dashboard`).
- **Action-level RBAC (`ACTION_PERMISSION` + `canPerformAction` + `canResultOrderType`)** enforced in both UI action forms (`action-forms.tsx`, `module-workspace.tsx`) and `service/actions` + domain services (`POST /api/actions` returns `403 FORBIDDEN` for permission denials and `400 ACTION_FAILED` for order-type scope denials).
- **Fine-grained clinical scoping**: Lab Technicians result `LAB` orders only, Radiologists create/result `RADIOLOGY` orders only, Pharmacists result/dispense `PHARMACY` orders only.
- **Permission-gated dashboard child pages**: `/dashboard/staff` (staff directory, invites, join code, pending approvals), `/dashboard/roles` (interactive RBAC matrix), `/dashboard/settings` (hospital settings + plan controls for Super Admin), `/dashboard/audit` (scoped audit trail), and `/dashboard/account` (profile and password change).
- **Role-aware sidebar and top bar** (`lib/auth/navigation.ts` `getSidebarSections`, `getAllowedDomainGroups`, `DashboardShell`, `AppShell`) that adapt live to the current `Viewer`.

#### Real-Time Security and Event Streaming
- **Extended real-time bus** with `control` messages (`tenant_created`, `tenant_updated`, `access_changed`, `session_revoked`, `user_updated`) alongside domain `event`, `hello`, and `heartbeat` messages.
- **Per-viewer SSE filtering** on `/api/realtime/stream` so cross-tenant events and other users' access-control messages are never leaked to unauthorized clients.
- **15-second SSE session liveness re-check** that emits `session_revoked` and closes the stream if a session is revoked, expired, or belongs to a suspended tenant/user.
- **`LiveProvider` live session handling** syncing viewer permissions/role on `access_changed`, refreshing tenant snapshots on `tenant_updated`, and redirecting to `/login?reason=session_revoked` on `session_revoked`.

#### Database and Tooling
- **Prisma 8 contract extended to 23 models** (20 domain tables + `AuthUser`, `AuthSession`, `VerificationCode`) in `prisma/contract.prisma` with regenerated `contract.json` and `contract.d.ts`.
- **`proxy.ts` edge route guard** for `/dashboard/:path*` and `/modules/:path*` replacing legacy middleware conventions.
- **Per-page `ScopedShell` server wrapper** (`export const instant = false`, `await connection()`, role-scoped snapshots) compatible with Next.js 16 Cache Components.
- **Dependencies added:** `nodemailer`, `server-only` (runtime), `@types/nodemailer` (dev), and `.env.example` documented environment template (explicitly tracked in `.gitignore`).
- **Project scripts** for Prisma contract emission (`contract:emit`), schema bootstrap/update/verification (`db:init`, `db:update`, `db:verify`), and idempotent PostgreSQL seeding (`db:seed` via `tsx scripts/seed.ts`).

### Changed
- **Domain workflows and services** now accept and enforce a `DomainContext` (`orgId`, `actor`, `role`) for tenant-scoped reads, writes, and foreign-key validation.
- **Billing and plan ownership separation**: Hospital Admins manage only hospital profile, `autoApproveStaff`, and staff; Super Admin controls plan, price, `subscriptionStatus`, `maxStaff`, and `subscriptionEndsAt`.
- **`listAuditEvents`** scopes results by `activeOrgId` when Super Admin is inside a hospital workspace, `orgId` for Hospital Admins, and platform-wide when Super Admin is in Platform Overview.
- **Homepage navbar** floats transparently over the hero's own background by default (removed the separate `bg-[#e9f8f7]/90` header band and border) and increases pill opacity/shadow on scroll; hero top padding adjusted accordingly (`pt-[120px] sm:pt-[136px]`).
- **Password hint copy** in signup, forgot-password, and account forms aligned with the exact server rule ("at least 8 characters, including a letter and a number").

### Security
- Enforced **server-side tenant isolation** on every domain action and snapshot, including same-tenant foreign-key validation so cross-hospital IDs (`patientId`, `invoiceId`, etc.) are rejected.
- Locked **non–Super Admin tenant context** to `viewer.orgId` regardless of client-supplied session `activeOrgId`, returning `403` on cross-tenant `switch-tenant` attempts.
- **Immediate session revocation on tenant suspension** (`revokeOrgSessions` + `session_revoked` SSE broadcast + per-request tenant status check in `resolveViewerByToken`) and re-login block while suspended (`TENANT_SUSPENDED`).
- Stripped `passwordHash` from all user-facing responses via `toSafeAuthUser` and marked auth modules with `import "server-only"`.

---

## Pre-0.1.0 Foundation (Historical Baseline)

The starting codebase (commit `a1d345f` baseline) provided:
- A single-hospital Next.js 16 / React 19 hospital information system based on Ksatria HIS with 4 domains and 29 modules.
- Executive dashboard with KPIs, throughput/occupancy/revenue charts, live activity feed, and domain action forms.
- REST endpoints (`GET /api/state`, `POST /api/actions`) and SSE streaming (`GET /api/realtime/stream`) backed by `MemoryAdapter` (`.lifecare/demo-state.json`) or PostgreSQL Prisma 8 (`LISTEN/NOTIFY`).
- Prisma 8 contract tooling and marketing homepage sections.

> **Note on links:** Add compare/tag URLs below once the canonical remote repository URL is configured.
> `[Unreleased]: <repo-url>/compare/v0.1.0...HEAD` and `[0.1.0]: <repo-url>/releases/tag/v0.1.0`
