# Lifecare — Multi-Tenant Hospital SaaS & Healthcare-as-a-Service Platform

> A real-time, multi-tenant Hospital Information System (built on the Ksatria HIS domain model) with SaaS ownership, tenant subscriptions, live role-based access control, and full email + SMS verification authentication.

![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.3.1-149eca?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-38bdf8?logo=tailwindcss&logoColor=white)
![Prisma ORM](https://img.shields.io/badge/Prisma_ORM-8-2d3748?logo=prisma)
![pnpm](https://img.shields.io/badge/pnpm-12.23.0-f69220?logo=pnpm&logoColor=white)
![Status](https://img.shields.io/badge/status-private%20%2F%20proprietary-0f766e)

**Documentation map:** [Architecture Reference](./LIFECARE.md) · [Contributing](./CONTRIBUTING.md) · [Code of Conduct](./CODE_OF_CONDUCT.md) · [Security Policy](./SECURITY.md) · [Changelog](./CHANGELOG.md) · [Environment Template](./.env.example) · [AI Agent Guide](./AGENTS.md)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Multi-Tenancy, Roles, and Permissions](#multi-tenancy-roles-and-permissions)
- [Plans and Subscriptions](#plans-and-subscriptions)
- [Domains and Modules](#domains-and-modules)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Demo Mode (No Postgres Required)](#local-demo-mode-no-postgres-required)
  - [Demo Accounts and Credentials](#demo-accounts-and-credentials)
  - [PostgreSQL Mode with Docker](#postgresql-mode-with-docker)
- [Environment Variables](#environment-variables)
- [Configuring Email and SMS Delivery](#configuring-email-and-sms-delivery)
- [Authentication and Security Model](#authentication-and-security-model)
  - [Google Sign-In (OAuth 2.0 + PKCE)](#google-sign-in-oauth-20--pkce)
- [Pages and Navigation](#pages-and-navigation)
- [API Reference](#api-reference)
- [Real-Time Event Streaming](#real-time-event-streaming)
- [Project Structure](#project-structure)
- [Available Scripts](#available-scripts)
- [Next.js 16 Conventions in This Repo](#nextjs-16-conventions-in-this-repo)
- [Verification and Testing](#verification-and-testing)
- [Deployment and Production Checklist](#deployment-and-production-checklist)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

**Lifecare** is a healthcare SaaS platform where **the software owner is the Super Admin** and **each hospital is an isolated tenant**. It combines a complete hospital information system (patient administration, clinical EMR, IT core, and commercial operations) with SaaS business capabilities: hospital self-signup, staff onboarding by hospital code, subscription plans, seat limits, trial periods, tenant suspension, and real-time permission updates across every open browser session.

There are two distinct ways to use the platform:

1. **SaaS Owner (Super Admin)** — lands on the **Platform Overview** command center, provisions and suspends hospital tenants, manages plans/pricing/seat limits, manages global users, and can step directly into any hospital's live workspace via the top-bar hospital switcher.
2. **Hospital User (Hospital Admin or staff)** — belongs to exactly one hospital tenant. The sidebar, top bar, dashboard child pages, executive KPIs/charts, module workspaces, and API actions all adapt to that user's role and permissions, and all data is scoped to their hospital.

---

## Key Features

### Multi-Tenancy and SaaS Operations
- **Hospital self-signup** with automatic code verification, unique join-code generation, starter master data (departments, beds, tariffs, settings — no fake patient records), `autoApproveStaff` enabled by default, and a 14-day trial.
- **Three subscription tiers** (`STARTER`, `PROFESSIONAL`, `ENTERPRISE`) with monthly pricing and staff seat limits enforced on staff provisioning.
- **Tenant lifecycle control**: activate, suspend, or cancel subscriptions. Suspending a hospital immediately revokes all active sessions for its users and blocks re-login.
- **Billing ownership boundary**: Hospital Admins manage hospital profile, join code regeneration, `autoApproveStaff`, and staff accounts. Only Super Admin can change plan, price, subscription status, or seat limits.

### Real-Time RBAC (10 Roles, 19 Permissions)
- Sidebar sections and items, top-bar controls, dashboard pages, KPIs/charts, visible database tables, domain action buttons, and module routes all derive from a single RBAC model (`lib/auth/permissions.ts`, `lib/auth/roles.ts`).
- Role-restricted tables are **stripped before `buildSnapshot()`** so financial or clinical aggregates cannot leak through KPIs or charts.
- **Live propagation over SSE**: changing a user's role pushes `access_changed` to that user's open sessions; suspending a tenant pushes `session_revoked` and closes streams. Sessions re-validate against the server every 15 seconds as a fallback.
- **Server-enforced tenant switching**: Super Admin can enter any hospital workspace (`activeOrgId`) or return to Platform Overview (`activeOrgId: null`); non–Super Admins are locked to their home hospital (`403` on foreign `orgId`).

### Complete Authentication (Email + SMS Codes)
- Password login, email + SMS one-time-code login, hospital signup, staff signup by hospital code, resend code, forgot/reset password, change password, and logout.
- Every verification code is delivered to **both email (nodemailer SMTP)** and **SMS** (Africa's Talking sandbox, Twilio, or Termii) — falling back to console simulation and a non-production `devCode` response field for frictionless local testing.
- Staff signup supports **auto-approval** or **manual Hospital Admin approval** per hospital (`autoApproveStaff` flag). Pending staff verify their email/phone but receive no session until approved.

---

## Tech Stack

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack, Cache Components) | `16.5.3` |
| UI Library | React + React DOM | `19.3.1` |
| Language | TypeScript (`strict: true`) | `^5` |
| Styling | Tailwind CSS v4 via `@tailwindcss/turbopack` | `4.3.3` |
| Icons | `lucide-react` | `^1.96.0` |
| Validation | Zod v4 | `^4.6.7` |
| Database ORM | Prisma ORM 8 (`@prisma/orm-postgres`) + `pg` | `^8.0.1` / `^8.23.1` |
| Email | `nodemailer` (SMTP) | `^11.4.1` |
| SMS | Africa's Talking, Twilio, Termii (HTTP APIs via `fetch`) | Zero extra SDKs |
| Auth Crypto | Node `crypto` (`scrypt`, HMAC-SHA256, SHA-256, `timingSafeEqual`) | Built-in |
| Package Manager | `pnpm` | `12.23.0` (pinned via `packageManager`) |
| Runtime Requirement | Node.js | `>=20.9.0` (Node 22 LTS+ recommended) |

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 + LiveProvider SSE)"] --> Proxy["proxy.ts (cookie redirect guard)"]
  Proxy --> Pages["Server Pages + ScopedShell<br/>(requireViewer, instant = false)"]
  Browser --> API["Route Handlers (/api/*)"]
  API --> DAL["lib/auth/dal.ts<br/>(requireApiViewer + permissions)"]
  Pages --> SVC["service/ (auth, platform, domain workflows)"]
  API --> SVC
  SVC --> Zod["Zod validation +<br/>canPerformAction + assertOrgEntity FK checks"]
  Zod --> Store["lib/data/adapter.ts<br/>PrismaAdapter or MemoryAdapter"]
  SVC --> AuthStore["lib/auth/store.ts<br/>PrismaAuthStore or MemoryAuthStore"]
  Store --> Bus["lib/realtime/event-bus.ts<br/>(local bus + Postgres LISTEN/NOTIFY)"]
  SVC --> Bus
  Bus --> SSE["/api/realtime/stream<br/>(per-viewer SSE filtering + 15s session check)"]
  SSE --> Browser
```

### Storage Adapters (Selected Automatically by `DATABASE_URL`)

| Concern | With `DATABASE_URL` set (PostgreSQL mode) | Without `DATABASE_URL` (local demo mode) |
| --- | --- | --- |
| Domain tables (20 tables in `LifecareState`) | `PrismaAdapter` (`lib/data/adapter.ts`) writing to Postgres via Prisma 8 | `MemoryAdapter` persisted to `.lifecare/demo-state.json` |
| Auth records (`AuthUser`, `AuthSession`, `VerificationCode`) | `PrismaAuthStore` (`lib/auth/store.ts`) writing to Postgres | `MemoryAuthStore` persisted to `.lifecare/auth-store.json` |
| Real-time transport | Local event bus + PostgreSQL `LISTEN/NOTIFY` on channel `lifecare_events` (multi-process fanout) | In-process event bus (single server instance) |
| Cross-process scaling | Supported via Postgres `LISTEN/NOTIFY` | Single dev server process only |

### Layer Boundaries

- **`app/`** — Pages, layouts, route handlers, and `ScopedShell`. Keeps HTTP concerns (cookies, status codes, JSON) at the edge.
- **`proxy.ts`** — Edge route guard for `/dashboard/:path*` and `/modules/:path*`: redirects unauthenticated visitors (no session cookie) to `/login?next=<path>`. It checks cookie presence only; **real authorization is always enforced server-side** by `dal.ts` and the services.
- **`lib/auth/dal.ts`** — Data Access Layer guards: `requireViewer()` (redirects pages to `/login`) and `requireApiViewer()` (returns JSON `401`/`403`).
- **`service/`** — Business logic: `service/auth` (auth flows), `service/platform` (tenants, users, plans, settings, audit), `service/domains/*` (tenant-scoped workflows via `DomainContext`), `service/actions` (Zod-validated `executeAction` dispatcher), `service/snapshot` (KPI/chart computation).
- **`lib/`** — Shared infrastructure: RBAC, sessions, password hashing, Prisma/data adapter, auth store, mail/SMS delivery, event bus, seed data, domain metadata.
- **`component/`** — Client and presentational UI: shell, `LiveProvider`, auth forms, platform consoles, dashboard pages, module workspaces, shared design-system primitives.

---

## Multi-Tenancy, Roles, and Permissions

### Roles

| Role | Label | Scope | Permissions |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | Super Admin (Software Owner) | All tenants | All 19 permissions (`platform:manage`, `tenant:manage`, `users:manage`, etc.) |
| `HOSPITAL_ADMIN` | Hospital Administrator | Own hospital | All operational permissions except `platform:manage` (has `tenant:manage`, `users:manage`, `roles:view`, `audit:view`) |
| `DOCTOR` | Doctor / Clinician | Own hospital | `patients:write`, `visits:write`, `visits:status`, `beds:write`, `appointments:write`, `emr:write`, `orders:create` |
| `NURSE` | Nurse | Own hospital | `patients:write`, `visits:write`, `visits:status`, `beds:write`, `appointments:write`, `emr:write` |
| `PHARMACIST` | Pharmacist | Own hospital | `orders:result` (PHARMACY orders only), `inventory:write`, `procurement:write` |
| `LAB_TECHNICIAN` | Lab Technician | Own hospital | `orders:result` (LAB orders only), `integrations:manage` |
| `RADIOLOGIST` | Radiologist | Own hospital | `orders:result` (RADIOLOGY orders only), `orders:create` (RADIOLOGY orders only), `integrations:manage` |
| `RECEPTIONIST` | Receptionist / Front Desk | Own hospital | `patients:write`, `visits:write`, `appointments:write`, `beds:write` |
| `CASHIER` | Cashier | Own hospital | `billing:write` |
| `ACCOUNTANT` | Accountant / Finance | Own hospital | `billing:write`, `claims:write`, `procurement:write`, `integrations:manage` |

**Fine-grained restrictions enforced in `service/actions/index.ts` and `lib/auth/permissions.ts`:**
- `canResultOrderType`: Lab Technicians result only `LAB` orders, Radiologists only `RADIOLOGY`, Pharmacists only `PHARMACY`; Super Admin and Hospital Admin can result any order type.
- `create_order` with `RADIOLOGIST` role is restricted to `orderType: "RADIOLOGY"`.
- Staff self-signup (`mode: "staff"`) only permits `SELF_SIGNUP_ROLES` (the 8 non-admin hospital roles). Nobody can self-register as `HOSPITAL_ADMIN` or `SUPER_ADMIN`.
- Only Super Admin can create or grant the `SUPER_ADMIN` role. Nobody can change their own role via user management.

### Module Access by Role (`ROLE_MODULES`)

Admins (`SUPER_ADMIN` and `HOSPITAL_ADMIN`) have `"*"` access to all **29 modules**. Staff roles receive explicit slug lists:

| Role | Module Count | Accessible Module Slugs (`ROLE_MODULES[role]`) |
| --- | --- | --- |
| `SUPER_ADMIN`, `HOSPITAL_ADMIN` | **29** (`"*"`) | All modules across all 4 domains |
| `DOCTOR` | 15 | `patient-profile`, `online-registration`, `registration`, `electronic-medical-record`, `outpatient`, `inpatient`, `emergency`, `critical-care`, `bed-management`, `operating-theatre`, `delivery-room`, `diagnostic-support`, `pharmacy`, `catalogue`, `analytics` |
| `NURSE` | 9 | `patient-profile`, `bed-management`, `critical-care`, `emergency`, `electronic-medical-record`, `outpatient`, `operating-theatre`, `delivery-room`, `inpatient` |
| `PHARMACIST` | 5 | `pharmacy`, `warehouse-inventory`, `catalogue`, `patient-profile`, `purchasing` |
| `LAB_TECHNICIAN` | 3 | `diagnostic-support`, `lis-integration`, `patient-profile` |
| `RADIOLOGIST` | 4 | `ris-integration`, `diagnostic-support`, `electronic-medical-record`, `patient-profile` |
| `RECEPTIONIST` | 6 | `registration`, `online-registration`, `patient-profile`, `bed-management`, `healthcare-crm`, `outpatient` |
| `CASHIER` | 3 | `cashier-patient-billing`, `tariff-management`, `dashboard` |
| `ACCOUNTANT` | 7 | `cashier-patient-billing`, `claim`, `tariff-management`, `purchasing`, `financial-integration`, `analytics`, `dashboard` |

### Tenant Isolation Rules
1. Non–Super Admin `Viewer` objects always have `activeOrgId === orgId`; `resolveViewerByToken` re-checks the hospital's status on every request and returns `null` if the tenant is suspended or inactive.
2. Every domain service receives a `DomainContext` (`orgId`, `actor`, `role`) and filters reads/writes by `orgId`.
3. Foreign-key relationships in actions (e.g., `patientId` on a visit, `invoiceId` on a payment, `supplierId` on a purchase order) are verified against the **same `orgId`** via `assertOrgEntity(table, id, orgId)` in `service/domains/context.ts` (throws `"<Table> not found in this hospital."` on mismatch), and `requireTenantOrg(ctx)` re-checks that the hospital is active and not suspended. Cross-tenant IDs are rejected. (`FK_MAP` in `lib/data/provisioning.ts` is separate: it remaps foreign keys when cloning seed rows into a new tenant during provisioning.)
4. `getSnapshot(orgId, role)` strips tables not listed in `ROLE_TABLES` **before** computing KPIs and charts, returning empty arrays for disallowed tables.

---

## Plans and Subscriptions

Defined in `lib/domain/plans.ts`. New hospitals self-signing up receive a **14-day `TRIAL`** on their chosen plan (default `PROFESSIONAL`).

| Plan ID | Name | Monthly Price | Staff Seats (`maxStaff`) | Target Customer |
| --- | --- | --- | --- | --- |
| `STARTER` | Starter | **$99** (`9900` cents) | 30 | Clinics and small hospitals digitising core workflows |
| `PROFESSIONAL` | Professional | **$299** (`29900` cents) | 100 | Multi-department hospitals and diagnostic centres |
| `ENTERPRISE` | Enterprise | **$799** (`79900` cents) | 500 | Hospital groups, teaching hospitals, and health systems |

`Organization` has **two separate status fields**:
- `status` (hospital lifecycle): `ACTIVE` (default), `SUSPENDED`, or `INACTIVE`.
- `subscriptionStatus` (billing lifecycle): `TRIAL`, `ACTIVE` (default on owner-provisioned tenants), `PAST_DUE`, `SUSPENDED`, or `CANCELLED`.

A tenant is blocked from domain access when **`status !== "ACTIVE"` OR `subscriptionStatus === "SUSPENDED"`** (checked in `assertOrgAccessible`, `resolveViewerByToken`, and `requireTenantOrg`). `PAST_DUE` and `CANCELLED` are tracked for billing reporting; setting `status` to `SUSPENDED`/`INACTIVE` or `subscriptionStatus` to `SUSPENDED` triggers `revokeOrgSessions(orgId)` and broadcasts a `session_revoked` SSE control message. Login attempts while blocked return `403` with code `TENANT_SUSPENDED`.

---

## Domains and Modules

Lifecare ships **29 role-gated modules** across **4 domains**, served at `/modules/<domain>/<slug>`.

| Domain | ID | Count | Modules (`slug`) |
| --- | --- | --- | --- |
| Patient Administration | `patient` | 8 | `patient-profile`, `pharmacy`, `catalogue`, `bed-management`, `registration`, `warehouse-inventory`, `online-registration`, `healthcare-crm` |
| Clinical / EMR & Care Delivery | `clinical` | 8 | `critical-care`, `diagnostic-support`, `emergency`, `electronic-medical-record`, `outpatient`, `operating-theatre`, `delivery-room`, `inpatient` |
| IT Core | `it-core` | 8 | `analytics`, `configuration`, `security`, `data-migration`, `dev-ops`, `financial-integration`, `lis-integration`, `ris-integration` |
| Commercial | `commercial` | 5 | `purchasing`, `cashier-patient-billing`, `claim`, `tariff-management`, `dashboard` |

Access to a module requires both an authenticated session and `moduleSlug` membership in `ROLE_MODULES[viewer.role]` (enforced in `app/modules/[domain]/[slug]/page.tsx`: unknown slugs or mismatched `<domain>` segments return **`404` (`notFound()`)**, and authenticated users without module access are **redirected to `/dashboard`**).

---

## Getting Started

### Prerequisites

- **Node.js `>=20.9.0`** (22 LTS or newer recommended; developed and verified on Node 26).
- **pnpm `12.23.0`** — enable via Corepack (`corepack enable pnpm`) or install with `npm install -g pnpm@12`.
- **Optional:** Docker Desktop + Docker Compose (only needed for PostgreSQL mode).

### Local Demo Mode (No Postgres Required)

Runs immediately using the file-backed `MemoryAdapter` and `MemoryAuthStore` (`.lifecare/*.json`) with simulated email/SMS delivery and `devCode` codes displayed in the UI.

```bash
# 1. Install dependencies
pnpm install

# 2. Create local environment file (defaults work out of the box)
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env

# 3. Start the development server
pnpm dev
```

Open **http://localhost:3000**. On the first request that triggers `ensurePlatformBootstrap()` (login, signup, or `getSnapshot`), Lifecare idempotently ensures the three demo hospital tenants (`KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC`) and their domain data exist, creates the Super Admin account, and creates the 12 demo login accounts (always in non-production; in production only when `DEMO_ACCOUNTS_ENABLED="true"`).

> **Tip:** Want a completely fresh demo state? Stop the dev server, delete `.lifecare/demo-state.json` and `.lifecare/auth-store.json`, and restart `pnpm dev`.

### Demo Accounts and Credentials

| Role / Persona | Email / Login | Password | Hospital Join Code & Notes |
| --- | --- | --- | --- |
| **Super Admin (SaaS Owner)** | `superadmin@lifecare.health` | `SuperAdmin@2026` | Lands on Platform Overview; can switch into any hospital |
| **Hospital Admin — Ksatria** | `admin@ksatria.health` | `Hospital@2026` | `KSH-LAGOS` (Ksatria Lifecare Hospital & Health System) · `ENTERPRISE` ($799, 500 seats, `ACTIVE`) · `autoApproveStaff: true` |
| **Hospital Admin — MediPrime** | `admin@mediprime.health` | `Hospital@2026` | `MPH-ABUJA` (MediPrime Specialist Hospital, Abuja) · `PROFESSIONAL` ($299, 100 seats, `ACTIVE`) · `autoApproveStaff: true` |
| **Staff — Doctor** | `doctor@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Nurse** | `nurse@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Pharmacist** | `pharmacist@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Lab Technician** | `lab@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Radiologist** | `radiology@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Receptionist** | `reception@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Cashier** | `cashier@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Accountant** | `accountant@ksatria.health` | `Demo@2026` | `KSH-LAGOS` |
| **Staff — Doctor (MediPrime)** | `doctor@mediprime.health` | `Demo@2026` | `MPH-ABUJA` |
| **Staff — Nurse (MediPrime)** | `nurse@mediprime.health` | `Demo@2026` | `MPH-ABUJA` |
| **Manual-Approval Hospital** | *(signup with code)* | *your choice* | `SMH-PHC` (St. Mary General & Maternity Hospital, Port Harcourt) runs on `STARTER` ($99, 30 seats), `autoApproveStaff: false`, and a 12-day-remaining `TRIAL` — ideal for testing manual staff approval |

> **Note:** The login UI intentionally does **not** display demo credentials or quick-fill buttons — copy the email and password from the table above (or from your password manager) when signing in locally.

### PostgreSQL Mode with Docker

Uses PostgreSQL 18 (`postgres:18-alpine`), Prisma ORM 8, and `LISTEN/NOTIFY` for cross-process real-time events.

```bash
# 1. Start PostgreSQL (credentials match docker-compose.yml)
docker compose up -d

# 2. Edit .env and set DATABASE_URL:
#    DATABASE_URL="postgresql://lifecare:lifecare_dev_password@localhost:5432/lifecare"
#    AUTH_SECRET="<generate with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\">"

# 3. Emit the Prisma contract and create the schema, then seed
pnpm contract:emit
pnpm db:init        # bootstrap a brand-new empty database (or use `pnpm db:update` to sync an existing schema)
pnpm db:verify      # optional: verify live schema matches contract signature
pnpm db:seed        # idempotent: seeds KSH-LAGOS + ensures all 3 demo hospitals, demo staff & Super Admin

# 4. Start the app
pnpm dev
```

For incremental schema evolution after initial bootstrap, use `pnpm prisma migration plan --name <change>` followed by `pnpm prisma db migrate` (see `prisma/contract.prisma`).

---

## Environment Variables

Copy `.env.example` to `.env`. `.env` and `.lifecare/` are both gitignored; `.env.example` is explicitly tracked.

### Core, Database, and Auth

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `""` (unset) | PostgreSQL connection string. Unset selects the file-backed demo adapter and in-memory/file auth store. |
| `AUTH_SECRET` | `.env.example`: `lifecare-local-dev-secret-change-me-in-production-32chars`<br/>Code fallback (if unset): `lifecare-local-dev-secret-change-in-production` | HMAC-SHA256 key for hashing verification codes. Values with **length < 16** trigger a one-time production warning and fall back to the non-empty value or the built-in dev fallback. Set **32+ random bytes** in production. |
| `APP_URL` | `http://localhost:3000` | Public base URL used in invitation/sign-in email links, and as the canonical origin in production for OAuth callbacks and email links (`resolveAppOrigin`). |

### Google Sign-In (OAuth 2.0 / OpenID Connect)

| Variable | Default | Description |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | `""` (unset) | OAuth 2.0 Client ID from Google Cloud Console. Both ID and secret must be non-empty for Google Sign-In to be enabled. |
| `GOOGLE_CLIENT_SECRET` | `""` (unset) | OAuth 2.0 Client Secret. Never expose to the browser. |
| `GOOGLE_REDIRECT_URI` | `<origin>/api/auth/google/callback` | Optional explicit redirect URI override. If unset, derived from the request origin (`${origin}/api/auth/google/callback`). Add this exact URI to **Authorized redirect URIs** in Google Cloud Console. |

### Bootstrap and Demo Accounts

| Variable | Default | Description |
| --- | --- | --- |
| `SUPER_ADMIN_NAME` | `Lifecare Platform Owner` | Name of the bootstrapped SaaS owner account. |
| `SUPER_ADMIN_EMAIL` | `superadmin@lifecare.health` | Login email of the bootstrapped Super Admin. |
| `SUPER_ADMIN_PASSWORD` | `SuperAdmin@2026` (non-prod) | Password of the bootstrapped Super Admin. In production, if left unset a random temporary password is generated and printed once to the server console (**set a strong value in `.env` before first production boot**). |
| `SUPER_ADMIN_PHONE` | `+2348000000001` | Phone number for Super Admin SMS codes. |
| `DEMO_ACCOUNTS_ENABLED` | `"true"` | Controls creation of **demo login accounts** (12 hospital admin/staff accounts). Non-production **always** creates them; production creates them only when `"true"`. Note: the 3 demo hospital `Organization` rows and their domain seed data are ensured by bootstrap in all environments. |
| `DEMO_ADMIN_PASSWORD` | `Hospital@2026` | Password for seeded Hospital Admin demo accounts. |
| `DEMO_ACCOUNT_PASSWORD` | `Demo@2026` | Password for seeded staff demo accounts. |

### Email (Nodemailer SMTP)

| Variable | Default | Description |
| --- | --- | --- |
| `SMTP_SERVICE` | `""` | Nodemailer service preset (`Gmail`, `Brevo`, `SendGrid`, etc.). Used when `SMTP_HOST` is unset. |
| `SMTP_HOST` | *(unset)* | SMTP server hostname (e.g., `smtp.gmail.com`). Set either this or `SMTP_SERVICE` to enable real email. |
| `SMTP_PORT` | `587` (or `465` if secure) | SMTP port. |
| `SMTP_SECURE` | `"false"` | Set `"true"` for implicit TLS (port 465). |
| `SMTP_USER` | `""` | SMTP username / login email. |
| `SMTP_PASS` | `""` | SMTP password or app password. |
| `SMTP_FROM` | `Lifecare HIS <no-reply@lifecare.health>` | From header (should match an authorized sender on your SMTP account). |

### SMS Providers

Provider selection order: `SMS_PROVIDER` override (if that provider is fully configured) → Africa's Talking (if `AFRICASTALKING_API_KEY` set) → Twilio (if SID + token set) → Termii (if `TERMII_API_KEY` set) → `console` simulation.

| Variable | Default | Description |
| --- | --- | --- |
| `SMS_PROVIDER` | `""` (auto-detect) | Explicit choice: `africastalking`, `twilio`, or `termii`. |
| `AFRICASTALKING_USERNAME` | `sandbox` | Africa's Talking username (`sandbox` for free testing). |
| `AFRICASTALKING_API_KEY` | `""` | Africa's Talking API key. |
| `AFRICASTALKING_SANDBOX` | `"true"` | Use `https://api.sandbox.africastalking.com` when `"true"` or username is `sandbox`. |
| `AFRICASTALKING_FROM` | `""` | Optional sender ID / shortcode. |
| `TWILIO_ACCOUNT_SID` | `""` | Twilio Account SID. |
| `TWILIO_AUTH_TOKEN` | `""` | Twilio Auth Token. |
| `TWILIO_FROM_NUMBER` | `""` | Twilio sender phone number (E.164). |
| `TWILIO_MESSAGING_SERVICE_SID` | `""` | Alternative to `TWILIO_FROM_NUMBER`: Twilio Messaging Service SID. |
| `TERMII_API_KEY` | `""` | Termii API key. |
| `TERMII_SENDER_ID` | `Lifecare` | Approved Termii sender ID (or `Generic` / sandbox ID as applicable). |
| `TERMII_CHANNEL` | `generic` | Termii channel (`generic`, `dnd`, `whatsapp`, etc.). |

---

## Configuring Email and SMS Delivery

Every code-issuance endpoint returns a delivery report with per-channel status:

```jsonc
{
  "ok": true,
  "challengeId": "…",
  "maskedEmail": "ad***@example.com",
  "maskedPhone": "*** *** 1234",
  "email": { "channel": "email", "provider": "smtp.gmail.com", "delivered": true, "simulated": false, "detail": "…" },
  "sms":   { "channel": "sms",   "provider": "africastalking", "delivered": true, "simulated": false, "detail": "…" },
  "expiresInSeconds": 600,
  "resendAfterSeconds": 60
  // "devCode": "123456"  <-- included ONLY when NODE_ENV !== "production"
}
```

### Free / Low-Cost Options

1. **Email — Gmail App Password (free)**
   - Enable 2-Step Verification on your Google account and create an **App Password**.
   - In `.env`: `SMTP_SERVICE="Gmail"`, `SMTP_USER="you@gmail.com"`, `SMTP_PASS="<16-char app password>"`, `SMTP_FROM="Lifecare HIS <you@gmail.com>"`.
2. **Email — Brevo SMTP (free tier, 300 emails/day)**
   - `SMTP_HOST="smtp-relay.brevo.com"`, `SMTP_PORT="587"`, `SMTP_SECURE="false"`, `SMTP_USER`/`SMTP_PASS` from Brevo SMTP settings.
3. **SMS — Africa's Talking Sandbox (free, unlimited sandbox messages)**
   - Create an account at [africastalking.com](https://africastalking.com), switch to **Sandbox**, copy the API key.
   - `.env`: `SMS_PROVIDER="africastalking"`, `AFRICASTALKING_USERNAME="sandbox"`, `AFRICASTALKING_API_KEY="<key>"`, `AFRICASTALKING_SANDBOX="true"`.
   - Test numbers using the Africa's Talking SMS simulator (or register your own phone number in the sandbox).
4. **SMS — Twilio Trial / Termii**
   - Twilio trial credit works out of the box to verified caller IDs (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`).
   - Termii provides trial credit for Nigerian/African routes (`TERMII_API_KEY`, `TERMII_SENDER_ID`).

### Local Testing Without Credentials
- With no SMTP and no SMS keys, emails and SMS messages are **printed to the server console** (`[lifecare-mail:DEV]` / `[lifecare-sms:DEV]`).
- In non-production, the UI also displays a **dev code banner** with a one-click copy button (`devCode`), and a **60-second resend countdown** timer matching the server cooldown.
- Self-signup (`/api/auth/signup`) **requires a valid phone number with country code** for both hospital admins and staff (`isValidPhone`) so SMS codes can be delivered, and staff self-signup also enforces the hospital's `maxStaff` seat limit at signup time (`403` with code `STAFF_LIMIT_REACHED`).
- Admin-provisioned staff accounts (`POST /api/platform/users`) may omit a phone number; those accounts still receive the email code and report `{ channel: "sms", provider: "none", detail: "No phone number on file" }` for SMS.

---

## Authentication and Security Model

| Mechanism | Implementation |
| --- | --- |
| Password hashing | Node `crypto.scrypt` (`N=16384, r=8, p=1`, `keyLen=64`, `maxmem=64MB`) + 16-byte random hex salt + `timingSafeEqual`. Format: `scrypt$N$r$p$salt$hash`. |
| Timing attack mitigation | `verifyDummyPassword` performs an equivalent scrypt derivation when the account email/phone does not exist. |
| Password policy | 8–128 characters, must contain at least one letter and one number (`isValidPassword`). |
| Verification codes | 6-digit `crypto.randomInt(0, 1_000_000)`; stored only as HMAC-SHA256 (`AUTH_SECRET`). Purposes: `SIGNUP`, `PASSWORD_RESET`, `LOGIN_OTP`. |
| Code lifecycle | 10-minute TTL, **5 max attempts** (then `429 CODE_LOCKED`), **60s resend cooldown** on `login-code` request and `resend-code` (`429 RESEND_COOLDOWN` — note `forgot-password` issues directly without this cooldown), single-use (`consumedAt`), HMAC digest compared via `timingSafeEqual` (`safeEqualHex`). Only the **latest** code per `(subject, purpose)` is checked, so issuing a newer code supersedes older ones. |
| Sessions | 32-byte `base64url` random token in cookie `lifecare_session`; only `sha256(token)` stored server-side. Cookie flags: `httpOnly`, `sameSite: "lax"`, `secure` (in production), `path: "/"`, 7-day `maxAge`. |
| Session revocation | `revokedAt` timestamp on `AuthSession`. Revoked on logout, password reset (all sessions), password change (all sessions except current), tenant suspension (all org sessions), and explicit admin revocation. |
| User status gates | `AuthUser.status` is `ACTIVE`, `PENDING`, or `SUSPENDED`. `PENDING` gets `403 PENDING_APPROVAL`; any other non-`ACTIVE` status gets `403 USER_SUSPENDED`; suspended/inactive tenants get `403 TENANT_SUSPENDED`. Unverified signups have **no `AuthUser` row yet** and therefore cannot log in. |
| Safe serialization | `toSafeAuthUser` strips `passwordHash` before any user record leaves the server. |
| Session liveness on SSE | `/api/realtime/stream` re-resolves the session token every 15 seconds and pushes `session_revoked` + closes if invalid. |

### Account Lifecycle and Status Values

- **Before code verification:** `POST /api/auth/signup` does **not** create an `AuthUser` row. It validates input (including duplicate email/phone checks and `maxStaff` seat availability), hashes the password with `scrypt`, and stores the signup payload JSON inside the `SIGNUP` `VerificationCode` record (`payload`). Nobody can log in until that code is verified. Duplicate email/phone and tenant accessibility are re-checked when the code is verified.
- **After `POST /api/auth/verify-code`** — creates the `AuthUser` (stamping `emailVerifiedAt` and `phoneVerifiedAt`) and mirrors it to `StaffUser`:
  - `ACTIVE` — hospital admins immediately, and staff when `org.autoApproveStaff === true`. A session is established immediately.
  - `PENDING` — staff when `org.autoApproveStaff === false`. Identity is verified, but no session is issued (`pendingApproval: true`, `redirectTo: "/login"`), and login attempts return `403 PENDING_APPROVAL` until a Hospital Admin or Super Admin approves the account (`PATCH /api/platform/users/[id]` with `{ status: "ACTIVE" }`).
  - `SUSPENDED` — disabled by an administrator; login returns `403 USER_SUSPENDED` and active sessions are revoked.

### Google Sign-In (OAuth 2.0 + PKCE)

The `/login` page includes a **Google** button (`Or Continue With` divider) alongside email/password sign-in. It implements the OAuth 2.0 Authorization Code flow with **PKCE (`S256`)**, `state`, and OpenID Connect `nonce` (`lib/auth/google.ts`):

1. **Start (`GET /api/auth/google?next=...`):** if `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is missing, redirects to `/login?error=google_not_configured`. Otherwise creates a 10-minute transaction (`state`, `codeVerifier`, `nonce`, sanitized `nextPath`, `redirectUri`) in the httpOnly cookie `lifecare_google_oauth` and redirects to `https://accounts.google.com/o/oauth2/v2/auth` (`scope=openid email profile`, `prompt=select_account`).
2. **Callback (`GET /api/auth/google/callback`):** immediately clears `lifecare_google_oauth`, verifies `state` via `timingSafeEqual`, exchanges the code at Google's token endpoint with the PKCE verifier, checks `id_token` claims (`aud`, `nonce`, `iss`), and fetches `https://openidconnect.googleapis.com/v1/userinfo`.
3. **Account matching (`loginWithGoogleProfile`):** requires Google's `email_verified === true` and an **existing `AuthUser`** with that email — Google Sign-In **never** creates new users. If no account exists (`GOOGLE_NO_ACCOUNT`), the user is redirected to `/signup?google=no_account&email=<email>`. `PENDING` (`PENDING_APPROVAL`), `SUSPENDED` (`USER_SUSPENDED`), and suspended/inactive tenant (`TENANT_SUSPENDED`) rules are enforced identically to password login.
4. **Success:** establishes a standard `lifecare_session` session cookie, stamps `emailVerifiedAt` if missing, logs a `LOGIN_GOOGLE` platform audit event, broadcasts `user_updated`, and redirects to the safe `next` path (defaults to `/dashboard`).
5. **Failure redirects** land on `/login?error=<code>` with codes `google_not_configured`, `google_cancelled`, `google_invalid_state`, `google_auth_denied` (with `message`), or `google_failed`, which the login form renders in its error banner.

---

## Pages and Navigation

### Public & Auth Routes

| Route | Description |
| --- | --- |
| `/` | Marketing landing page with floating navbar, hero, features, pricing CTA, and footer. Navbar links to `/login` and `/signup`. |
| `/login` | Sign in with email + password, or click **Google** to sign in with Google OAuth (PKCE). Supports `?next=` redirect (validated: must start with single `/`), `?reason=session_revoked` (info banner), `?message=...` (notice banner), and `?error=<google_error_code>` from OAuth callbacks. Already-signed-in visitors are redirected to `next` or `/dashboard`. Does **not** display demo credentials/quick-fill, and does not have an OTP tab in the UI (OTP login is available via `/api/auth/login-code`). |
| `/signup` | Tabs for **Hospital Signup** (new tenant + admin) and **Staff Signup** (join existing hospital by code + role selection). Includes email+SMS verification step, delivery badges, and dev code banner. |
| `/forgot-password` | Request password reset code to email + SMS and set a new password. |

### Dashboard Routes (All Require Authentication)

| Route | Who Can Access | Content |
| --- | --- | --- |
| `/dashboard` | Any signed-in user | Super Admin without `activeOrgId` → `PlatformOverview`; otherwise role-scoped `ExecutiveDashboard` (filtered KPIs, charts, activity). |
| `/dashboard/hospitals` | `platform:manage` (Super Admin) | Tenant provisioning, join codes, status/suspension, plan management. |
| `/dashboard/subscriptions` | `platform:manage` or `tenant:manage` | Plan tiers, MRR, trial end dates. Hospital Admins see read-only plan info + link/contact guidance; Super Admin edits billing fields. |
| `/dashboard/users` | `platform:manage` (Super Admin) | Global cross-tenant user list, role/status editing, staff provisioning. |
| `/dashboard/staff` | `users:manage` (Hospital Admin or Super Admin in hospital context) | Hospital staff directory, pending approvals (`PENDING` → `ACTIVE`), invite staff, hospital join code card, `autoApproveStaff` toggle. |
| `/dashboard/roles` | Any signed-in user (page); sidebar link shown for `roles:view` (`SUPER_ADMIN`, `HOSPITAL_ADMIN`) | Interactive read-only RBAC matrix showing the viewer's own permission/module badges and all 10 roles × 19 permissions and module access. Contains role-definition metadata only (no patient records); page itself wraps `ScopedShell` without an extra permission redirect. |
| `/dashboard/settings` | `tenant:manage` (redirects others to `/dashboard`) | Hospital profile, contact details, `autoApproveStaff`, join code regeneration (Super Admin also sees plan/subscription controls). |
| `/dashboard/audit` | `audit:view` (redirects others to `/dashboard`) | Live-updating audit trail (`listAuditEvents` — scoped to active hospital for Hospital Admins and in-context Super Admin; platform-wide for Platform Overview Super Admin). |
| `/dashboard/account` | Any signed-in user (`ScopedShell` → `requireViewer`) | Profile summary, role/permission badges, change password form. Linked in the sidebar in hospital workspaces (`Account & Password`); directly reachable by URL from any context (including Platform Overview). |
| `/modules/[domain]/[slug]` | `viewer.moduleSlugs` contains `slug` and `getModule(slug).domain === domain` | Module workspace (data tables + permitted action forms + integrations). Unknown slug or domain/slug mismatch → `404`; role without module access → redirects to `/dashboard`. |

**Server page guards summary:**
- Pages with explicit permission redirects call `requireViewer("/dashboard/...")` and `redirect("/dashboard")` when `viewerHasPermission` fails: `/dashboard/hospitals` (`platform:manage`), `/dashboard/users` (`platform:manage`), `/dashboard/subscriptions` (`platform:manage` **or** `tenant:manage`), `/dashboard/staff` (`users:manage`), `/dashboard/settings` (`tenant:manage`), `/dashboard/audit` (`audit:view`).
- Sidebar links (`lib/auth/navigation.ts` `getSidebarSections(viewer)`) adapt live to role, permissions, and `activeOrgId`. In **Platform Overview** (`viewer.isSuperAdmin && !viewer.activeOrgId`), the sidebar shows only the `SaaS Platform (Owner)` section (Platform Overview, Hospitals & Tenants, Subscriptions & Plans, Global Users, Roles & Permissions, Audit & Security Logs). In a **hospital workspace**, it shows Dashboard, permission-gated management links (`Staff & Approvals`, `Roles & Permissions`, `Subscription & Plan`/`Tenant Subscription`, `Hospital Settings`, `Audit Trail`), `Account & Password`, and — for Super Admin — a `SaaS Owner` links section plus role-filtered domain/module groups.

Every protected page renders inside `<ScopedShell>` (server component calling `requireViewer()`, fetching role-scoped `getSnapshot(viewer.activeOrgId, viewer.role)` and `listTenants()` for Super Admins, and wrapping `<AppShell>` → `<LiveProvider>`) and sets `export const instant = false`.

---

## API Reference

All API endpoints return JSON (except `/api/realtime/stream`, which streams `text/event-stream`). Error responses have shape `{ ok: false, message, code? }`.

### Authentication (`/api/auth/*`)

| Method & Path | Auth | Body | Notes / Success Response |
| --- | --- | --- | --- |
| `POST /api/auth/signup` | Public | Hospital (`mode` omitted or `"hospital"`): `{ mode?: "hospital", hospitalName, adminName, adminEmail, adminPhone, password, plan?, city?, address?, country?, phone? }`<br/>Staff: `{ mode: "staff", hospitalCode, name, email, phone, role, password, department? }` | **`201`** `{ ok: true, mode, ...DeliveryReport }`. Validates input (duplicate email/phone → `409`, invalid join code → `404 ORG_CODE_NOT_FOUND`, seat cap → `403 STAFF_LIMIT_REACHED`), stores signup payload in the `SIGNUP` code record, and sends a 6-digit code to **email + SMS**. Does **not** create the `AuthUser` or a session yet. |
| `POST /api/auth/verify-code` | Public | `{ email, code }` | `{ ok: true, pendingApproval, message, redirectTo, role, hospitalName? }`. Creates `AuthUser` (`ACTIVE` or `PENDING`), sets session cookie **unless** `pendingApproval` is `true` (`redirectTo: "/login"` when pending). Code is single-use; wrong/expired/locked codes return `400`/`429`. |
| `POST /api/auth/login` | Public | `{ identifier, password }` (`identifier` = email or phone; `email` alias accepted) | `{ ok: true, redirectTo: "/dashboard", role, message }` + httpOnly session cookie. `401 INVALID_CREDENTIALS` on bad credentials; `403` (`PENDING_APPROVAL`, `USER_SUSPENDED`, `TENANT_SUSPENDED`) for blocked accounts/tenants. |
| `POST /api/auth/login-code` | Public | `{ action: "request", identifier }` (default action is `"request"`)<br/>`{ action: "verify", identifier, code }` | `request`: for an active, non-suspended account returns `{ ok: true, ...DeliveryReport }` and enforces 60s cooldown (`429 RESEND_COOLDOWN`); for unknown identifiers returns generic `{ ok: true, generic: true, message }` (anti-enumeration, no `devCode`). `verify`: returns `{ ok: true, redirectTo: "/dashboard", role, message }` + cookie. |
| `POST /api/auth/resend-code` | Public | `{ purpose: "SIGNUP" \| "PASSWORD_RESET" \| "LOGIN_OTP", identifier }` (`email` alias accepted; `purpose` defaults to `"SIGNUP"`) | Issues a fresh code after the 60s cooldown (`429 RESEND_COOLDOWN`), superseding older codes. For `SIGNUP`, requires a prior pending signup code record (`400` if none — fill out signup again). For `PASSWORD_RESET`/`LOGIN_OTP`, unknown identifiers get generic `{ ok: true, generic: true, message }`. |
| `POST /api/auth/forgot-password` | Public | `{ identifier }` (`email` alias accepted) | For an existing non-suspended user returns `{ ok: true, ...DeliveryReport, message }` (with `devCode` in non-prod); for unknown or suspended users returns `{ ok: true, generic: true, message }` after a ~250 ms delay (no user enumeration). Does not apply the 60s cooldown — rate-limit at perimeter in production. |
| `POST /api/auth/reset-password` | Public | `{ identifier, code, newPassword }` (`password` alias accepted) | `{ ok: true, message, redirectTo: "/login" }`. Revokes **all** sessions for the user, emits `session_revoked` (`userId`) over SSE, and emails a "password changed" notification. Client must sign in again. |
| `POST /api/auth/logout` | Session cookie | *(none)* | Revokes current session server-side (if present) and clears cookie. `{ ok: true, message: "Signed out." }`. |
| `GET /api/auth/me` | Session cookie | *(none)* | `{ ok: true, viewer }` — returns live `Viewer` (`userId`, `sessionId`, `name`, `email`, `phone`, `role`, `permissions`, `moduleSlugs`, `orgId`, `activeOrgId`, `activeOrgName`, `activeOrgCode`, `isSuperAdmin`, etc.) with `Cache-Control: no-store`. `401` if invalid/revoked. |
| `POST /api/auth/switch-tenant` | Session cookie | `{ orgId: string \| null }` (**`Organization.id`**, not join code) | Super Admin: switches to any hospital (`{ ok: true, activeOrgId, activeOrgName, message: "Entered … workspace." }`, `404` unknown ID) or Platform Overview (`orgId: null` or `""` → `activeOrgId: null`). Non–Super Admins passing a foreign `orgId` get `403`; passing `null` or their own ID returns `{ ok: true, activeOrgId: viewer.orgId, message: "Hospital context confirmed." }`. |
| `GET /api/auth/google` | Public | Query: `next?` (optional return path) | Browser redirect endpoint (not JSON). If OAuth is unconfigured redirects to `/login?error=google_not_configured`; otherwise sets `lifecare_google_oauth` cookie and **302**-redirects to Google authorization URL with PKCE `S256`, `state`, `nonce`. |
| `GET /api/auth/google/callback` | Public + `lifecare_google_oauth` cookie | Query: `code`, `state` (or `error`) | Browser redirect endpoint. On success sets `lifecare_session` and **302**-redirects to `next` or `/dashboard`. On `GOOGLE_NO_ACCOUNT` redirects to `/signup?google=no_account&email=...`; other failures redirect to `/login?error=<code>[&message=...]`. |

### Platform Owner (`/api/platform/*`) — Super Admin (`platform:manage`) Unless Noted

| Method & Path | Required Permission | Body / Query | Response |
| --- | --- | --- | --- |
| `GET /api/platform/overview` | `platform:manage` | — | `{ ok: true, tenants, totals, planBreakdown, recentEvents }` (`totals` includes `hospitals`, `activeHospitals`, `trialHospitals`, `suspendedHospitals`, `users`, `superAdmins`, `hospitalAdmins`, `pendingApprovals`, `activeSessions`, `mrrCents`, `patients`; `recentEvents` capped at 40). |
| `GET /api/platform/tenants` | `platform:manage` | — | `{ ok: true, tenants }` (`TenantSummary[]`: `organization`, `staffCount`, `authUserCount`, `pendingStaffCount`, `patientCount`, `adminEmail`, newest first). |
| `POST /api/platform/tenants` | `platform:manage` | `CreateTenantByOwnerInput`: `{ name, code?, city?, address?, country?, phone?, contactEmail?, plan?, subscriptionStatus?, autoApproveStaff?, includeDemoData?, adminName?, adminEmail?, adminPhone?, adminPassword? }` | **`201`** `{ ok: true, organization, temporaryPassword? (non-prod), adminEmail }`. `maxStaff` comes from `plan` (`plan.maxStaff`); `subscriptionStatus` accepts `TRIAL` / `ACTIVE` / `SUSPENDED` (default `"ACTIVE"` — sets `subscriptionEndsAt` 14 days out for `TRIAL`, else 365 days). `includeDemoData` defaults to `false`. If `adminEmail` and `adminName` are given, creates an `ACTIVE` Hospital Admin and emails/SMSs temporary credentials. |
| `PATCH /api/platform/tenants/[id]` | `platform:manage` | `UpdateTenantPatch`: `{ name?, code?, city?, address?, country?, phone?, contactEmail?, status?, subscriptionStatus?, plan?, maxStaff?, autoApproveStaff?, subscriptionEndsAt? }` | `{ ok: true, before, organization }`. `status` must be `ACTIVE`/`SUSPENDED`/`INACTIVE`; `subscriptionStatus` must be `TRIAL`/`ACTIVE`/`PAST_DUE`/`SUSPENDED`/`CANCELLED`; `code` must be ≥3 chars and unique (`409` on collision). Changing `plan` without `maxStaff` resets `maxStaff` to the plan default. Setting `status !== "ACTIVE"` or `subscriptionStatus === "SUSPENDED"` revokes all org sessions and emits `session_revoked`. |
| `GET /api/platform/users` | `users:manage` **or** `platform:manage` | — | `{ ok: true, users }`. Super Admin sees all users; Hospital Admin (with `users:manage`) sees only own-hospital users. Safe serialized records only (`toSafeAuthUser` — no `passwordHash`). |
| `POST /api/platform/users` | `users:manage` | `{ name, email, phone?, role, orgId? (Super Admin only — ignored for Hospital Admin), department?, password? }` | **`201`** `{ ok: true, user, temporaryPassword? (non-prod), emailStatus, smsStatus }`. Creates an `ACTIVE` user, enforces `maxStaff` (`403` when `ACTIVE` user count ≥ `maxStaff`), and emails (and SMSs if phone given) temporary credentials for hospital users. `SUPER_ADMIN` role can only be created by Super Admin (`orgId` optional for platform-level Super Admin); otherwise `role` must be a hospital role and a target hospital required. |
| `PATCH /api/platform/users/[id]` | `users:manage` | `{ role?, status?, department?, name? }` | `{ ok: true, user }`. Hospital Admins can only manage users in their own hospital and cannot grant `SUPER_ADMIN`. Users cannot change their own role. Role changes push live `access_changed`; suspending/pending status revokes sessions. |

### Tenant Settings & Audit (`/api/tenant/*`)

| Method & Path | Required Permission | Body / Query | Response |
| --- | --- | --- | --- |
| `GET /api/tenant/settings` | Authenticated | — | `{ ok: true, organization, tenants }` (`organization` for `viewer.activeOrgId` or `null`; `tenants` (`listTenants()`) populated only for Super Admin). |
| `PATCH /api/tenant/settings` | `tenant:manage` | `{ name?, city?, address?, country?, phone?, contactEmail?, autoApproveStaff?, regenerateCode?, code?, plan?, subscriptionStatus?, maxStaff?, subscriptionEndsAt?, status? }` | `{ ok: true, before, organization }`. **Hospital Admins:** only `name`, `city`, `address`, `country`, `phone`, `contactEmail`, `autoApproveStaff` are applied (`code` changes ignored unless `regenerateCode: true`; billing fields stripped). **Super Admin** (in a hospital workspace): additionally `plan`, `subscriptionStatus`, `maxStaff`, `subscriptionEndsAt`, `status`, and `code` are applied. `regenerateCode: true` generates a fresh unique join code. Requires an active tenant context (`400` "Select a hospital workspace first." if `activeOrgId` is `null`). |
| `GET /api/tenant/audit?limit=200` | `audit:view` | `limit` query param (default `200`, clamped to `1–500`) | `{ ok: true, events }` — scoped to hospital (`orgId`) for Hospital Admins and Super Admin inside a hospital workspace; platform-wide when Super Admin is in Platform Overview. |

### Account, Domain Data, and Real-Time

| Method & Path | Auth | Body | Notes |
| --- | --- | --- | --- |
| `POST /api/account/password` | Session cookie | `{ currentPassword, newPassword }` | `{ ok: true, message: "Password updated. Other devices have been signed out." }`. Verifies current password (`400` if wrong), validates new password policy, updates hash, revokes all **other** sessions (`keepCurrentSessionId: viewer.sessionId`), keeps current session alive. (Confirmation email is sent on password *reset*, not password change.) |
| `GET /api/state` | Session cookie | — | Role- and tenant-scoped `Snapshot` (`state` filtered to `activeOrgId` and `ROLE_TABLES` — disallowed tables are empty arrays, `Organization` limited to `[activeOrganization]`, plus role-scoped KPIs, charts, events). `401` unauthenticated. |
| `POST /api/actions` | Session cookie + tenant context (`activeOrgId`) + `ACTION_PERMISSION[type]` | `{ type: ActionType, ...payload }` | Runs Zod `actionSchema` validation, `canPerformAction` RBAC check, Radiologist `create_order` check, tenant `requireTenantOrg` + `assertOrgEntity` FK checks, `resultOrder`'s `canResultOrderType` check, and domain mutation. Success returns `{ ok: true, message, event, snapshot }` (with `snapshot` role-scoped); failures return `{ ok: false, code, message, snapshot? }`. **Exact status mapping:** `200` success; `401` unauthenticated (JSON, no `snapshot`); `400` `NO_TENANT_CONTEXT` (Super Admin in Platform Overview, no `snapshot`); `400` `INVALID_INPUT` (Zod failure, includes `snapshot`); `403` `FORBIDDEN` or `UNAUTHORIZED` (`canPerformAction` or Radiologist create-order denial, includes fresh role-scoped `snapshot` and specific `message`); `400` `ACTION_FAILED` (any domain throw — cross-tenant/missing FK `"… not found in this hospital."`, `requireTenantOrg` missing/suspended tenant, or `resultOrder`'s `canResultOrderType` order-type rejection — includes `snapshot`). |
| `GET /api/realtime/stream` | Session cookie (`lifecare_session`) | SSE stream (`text/event-stream`) | Per-viewer filtered real-time events, control messages, heartbeats, and liveness checks. `401` JSON if unauthenticated. |

### Domain Action Types (`ActionType`)

`ACTION_PERMISSION` maps all 18 action types to their required permission:

| Permission | Action Types |
| --- | --- |
| `patients:write` | `register_patient`, `update_patient` |
| `visits:write` | `create_visit` |
| `visits:status` | `update_visit_status` |
| `beds:write` | `assign_bed`, `release_bed` |
| `appointments:write` | `book_appointment`, `confirm_appointment` |
| `emr:write` | `add_emr_note` |
| `orders:create` | `create_order` |
| `orders:result` | `result_order` (scoped by `canResultOrderType`) |
| `inventory:write` | `adjust_inventory` |
| `billing:write` | `create_invoice`, `record_payment` |
| `claims:write` | `submit_claim` |
| `procurement:write` | `create_purchase_order` |
| `settings:manage` | `update_setting` |
| `integrations:manage` | `sync_integration` |

---

## Real-Time Event Streaming

`GET /api/realtime/stream` streams JSON payloads framed as SSE `data: <json>\n\n` events. Four top-level message types exist (`lib/realtime/event-bus.ts`):

| `type` | Payload | Delivered To |
| --- | --- | --- |
| `hello` | `{ type: "hello", mode: "postgres" \| "demo", at }` | Every connected client immediately on connect. |
| `heartbeat` | `{ type: "heartbeat", at }` | Every client every **15 seconds** (paired with a server-side session liveness check). |
| `event` | `{ type: "event", event: RealtimeEvent }` | Hospital users (`!isSuperAdmin`): only events where `event.orgId === viewer.orgId`. Super Admin: all events when `activeOrgId` is `null` (Platform Overview); when inside a hospital (`activeOrgId` set), only events for that `activeOrgId` **or** `event.orgId === "platform"`. |
| `control` | `{ type: "control", control: RealtimeControl }` | Scoped control messages (exact `shouldDeliver` rules below) — filtered per viewer so unauthorized users never see other tenants' or users' signals. |

### Control Actions (`RealtimeControlAction`)

Exact delivery rules from `shouldDeliver()` in `app/api/realtime/stream/route.ts` (evaluated against the `Viewer` captured when the SSE connection opened):

| `control.action` | When Emitted | Who Receives It (`shouldDeliver` rule) |
| --- | --- | --- |
| `tenant_created` | New hospital provisioned or self-signup verified | **Super Admin** sessions only |
| `tenant_updated` | Plan/subscription/hospital profile updated (non-suspending) | **All Super Admin** sessions (regardless of context) **or** hospital users with `c.orgId === viewer.orgId` |
| `user_updated` | Staff signed up (joined or pending approval), provisioned, or profile updated | Target user (`c.userId === viewer.userId`) **or** any Super Admin **or** `HOSPITAL_ADMIN` in the same org (`c.orgId === viewer.orgId`) |
| `access_changed` | User role or permissions changed | Same rule as `user_updated`: target user (`c.userId === viewer.userId`) **or** Super Admin **or** same-org `HOSPITAL_ADMIN` |
| `session_revoked` | Password reset, tenant suspension, or user suspension | If `c.userId` is set: **only** `viewer.userId === c.userId`. Else if `c.orgId` is set: **users with `viewer.orgId === c.orgId`** plus **all Super Admins**. (Plus: the 15-second liveness timer sends `session_revoked` directly to any socket whose token no longer resolves to a live viewer, then closes that stream.) |

Client effects in `LiveProvider` (`component/shared/live-provider.tsx`): domain `event` messages update the live activity feed and refresh snapshots from `/api/state`; `access_changed` re-fetches `/api/auth/me` (`syncViewer`) and refreshes server components (`router.refresh()`) so the sidebar/top bar/menus change live; `tenant_updated` / `user_updated` / `tenant_created` trigger relevant data refreshes; `session_revoked` redirects the browser to `/login?reason=session_revoked…`.

**Multi-process fanout (PostgreSQL mode):** when `DATABASE_URL` is set, every locally emitted `event` and `control` message is also published via `SELECT pg_notify('lifecare_events', '{"__lifecare":true,"message":…}')` using a dedicated `pg` publisher connection. A separate `LISTEN lifecare_events` client receives cross-process messages, deduplicates them against an in-memory bounded set of 2,000 seen IDs, and forwards them to local listeners. If the listener disconnects or fails to connect, it retries with exponential backoff from 1s capped at 30s, and broadcasts a fresh `{ type: "hello", mode: "postgres" }` message once reconnected so open clients resync. In demo mode (no `DATABASE_URL`), delivery is over the in-process bus only (single Node process).

---

## Project Structure

```text
lifecare/
├── AGENTS.md                      # AI agent guide (includes Next.js managed blocks)
├── CHANGELOG.md                   # Release history (Keep a Changelog format)
├── CODE_OF_CONDUCT.md             # Contributor Covenant v2.1
├── CONTRIBUTING.md                # Contribution workflow & engineering standards
├── SECURITY.md                    # Vulnerability reporting & security architecture
├── LIFECARE.md                    # HIS domain and Prisma architecture reference
├── README.md                      # This file
├── docker-compose.yml             # PostgreSQL 18 service for local/production-like runs
├── .env.example                   # Documented environment variable template (tracked)
├── eslint.config.mjs              # Flat ESLint config (Next core-web-vitals + TypeScript)
├── next.config.ts                 # cacheComponents, partialPrefetching, Tailwind Turbopack rule
├── package.json                   # Scripts and pinned dependencies (pnpm 12)
├── prisma.config.ts               # Prisma 8 ORM config pointing to contract.prisma + DATABASE_URL
├── proxy.ts                       # Edge route guard for /dashboard and /modules
├── tsconfig.json                  # Strict TypeScript config with `@/*` path alias
│
├── app/                           # Next.js App Router
│   ├── layout.tsx                 # Root layout (Geist fonts, metadata)
│   ├── page.tsx                   # Marketing homepage (Navbar, sections, Footer)
│   ├── (auth)/                    # Auth route group: login, signup, forgot-password + shared layout
│   ├── dashboard/                 # Protected pages: page, hospitals, subscriptions, users, staff,
│   │                              #   roles, settings, audit, account (each with ScopedShell)
│   ├── modules/[domain]/[slug]/   # Role-gated operational module pages (29 modules)
│   └── api/                       # REST + SSE route handlers (auth, platform, tenant, account, state, actions, realtime)
│
├── component/
│   ├── auth/                      # login-form, signup-form, forgot-password-form, auth-shared (PasswordInput, dev banner)
│   ├── dashboard/                 # executive-dashboard, action-forms, staff-client, roles-matrix, audit-client, account-client
│   ├── home/                      # Marketing navbar, hero, sections, footer, primitives
│   ├── modules/                   # module-workspace (table + preset action forms + Super Admin tenant context banner)
│   ├── platform/                  # platform-overview, tenants-client, users-client, subscriptions-client, settings-client
│   ├── shared/                    # app-shell, scoped-shell (server wrapper), live-provider (context + SSE client)
│   └── ui/                        # Badge, Panel, StatCard, DataTable, Field, charts, buttons
│
├── lib/
│   ├── auth/                      # roles.ts, permissions.ts, session.ts, session-reader.ts, password.ts,
│   │                              #   store.ts (Prisma/Memory AuthStore), dal.ts, navigation.ts, format.ts, types.ts
│   ├── data/                      # adapter.ts (PrismaAdapter/MemoryAdapter), seed-data.ts, provisioning.ts
│   ├── domain/                    # types.ts, domains.ts (29 modules), plans.ts
│   ├── mail/mailer.ts             # Nodemailer transport, HTML email templates, DeliveryStatus reporting
│   ├── sms/sms.ts                 # Africa's Talking, Twilio, Termii + console fallback
│   ├── realtime/event-bus.ts      # Event + control bus, Postgres LISTEN/NOTIFY
│   └── utils/                     # Formatting and display helpers
│
├── prisma/
│   ├── contract.prisma            # Prisma 8 PSL schema (20 domain models + 3 auth models = 23 models)
│   ├── contract.json / .d.ts      # Generated contract artifacts (regenerate with `pnpm contract:emit`)
│   └── db.ts                      # Typed Prisma 8 runtime client (`db`)
│
├── service/
│   ├── index.ts                   # Stable public service barrel (executeAction, getSnapshot, actionSchema…)
│   ├── actions/index.ts           # Zod action schema, RBAC enforcement, tenant FK validation, dispatch
│   ├── auth/index.ts              # Signup, login, OTP, verify, resend, reset, change password, logout
│   ├── platform/index.ts          # Tenant CRUD, user management, settings, audit, overview stats
│   ├── domains/                   # patient-administration, clinical, commercial, it-core + context.ts
│   └── snapshot/metrics.ts        # KPI and chart aggregation from role-filtered state
│
└── scripts/
    └── seed.ts                    # `pnpm db:seed` — idempotent PostgreSQL seed + ensurePlatformBootstrap()
```

---

## Available Scripts

All scripts run via `pnpm <script>`:

| Script | Command Run | Purpose |
| --- | --- | --- |
| `pnpm dev` | `next dev` | Start Next.js 16 dev server with Turbopack (default port `3000`; use `pnpm dev -p 3001` for another port). |
| `pnpm build` | `next build` | Production build. |
| `pnpm start` | `next start` | Run production server (requires `pnpm build` first and production env vars). |
| `pnpm lint` | `eslint` | Run flat ESLint across the repository. |
| `pnpm typecheck` | `tsc --noEmit` | Run strict TypeScript type checking without emitting files. |
| `pnpm contract:emit` | `prisma contract emit` | Regenerate `prisma/contract.json` and `prisma/contract.d.ts` after editing `prisma/contract.prisma`. |
| `pnpm db:init` | `prisma db init --yes` | Initialize a **fresh** PostgreSQL database schema from the contract. |
| `pnpm db:update` | `prisma db update --yes` | Update an existing PostgreSQL database schema to match the contract. |
| `pnpm db:verify` | `prisma db verify` | Verify that live database schema matches the contract signature. |
| `pnpm db:seed` | `tsx scripts/seed.ts` | Seed PostgreSQL (`DATABASE_URL` required): inserts `DEFAULT_ORG` if `Organization` is empty, provisions its demo data, then calls `ensurePlatformBootstrap()` (which ensures `KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC` + their demo domain data, Super Admin, and demo `AuthUser` accounts subject to `DEMO_ACCOUNTS_ENABLED`), and closes `db`. |
| `pnpm skills:sync` | `prisma skills sync` | Sync Prisma 8 agent skills locally (output dirs are gitignored). |

Additional useful commands:

```bash
pnpm exec next typegen     # Regenerate Next.js route types (PageProps<...>) after adding/renaming routes
pnpm exec next build       # Verify production compilation explicitly
```

---

## Next.js 16 Conventions in This Repo

This project uses **Next.js `16.5.3`** with **Cache Components (`cacheComponents: true`)** and **Partial Prefetching (`partialPrefetching: true`)** enabled. Keep these rules in mind when editing code:

1. **`proxy.ts`, not `middleware.ts`** — route interception lives in root `proxy.ts` exporting `export function proxy(request: NextRequest)`.
2. **Async request APIs** — always `await cookies()`, `await headers()`, and `await params` / `await searchParams` (or typed `PageProps<"/route">` once `next typegen` has run).
3. **Dynamic rendering in protected pages** — server components reading cookies use `await connection()` (see `ScopedShell` and dashboard pages) and export `export const instant = false` on auth/protected pages.
4. **Cookies only in Route Handlers / Server Actions** — never call `jar.set(...)` during server component render. Session cookies are set in route handlers via `setSessionCookie` / `clearSessionCookie`.
5. **Avoid `forbidden()` / `unauthorized()` helpers** — this codebase intentionally uses `redirect("/login?...")` / `redirect("/dashboard")` / `notFound()` in pages and JSON `Response.json(..., { status: 401 | 403 })` in route handlers for consistent UX and testable status codes.
6. **React 19 hook lint rules (`eslint-config-next` v16)** — ESLint enforces `react-hooks/set-state-in-effect` and `react-hooks/refs` as **errors**:
   - Do **not** write `useEffect(() => setState(prop), [prop])` to sync props. Use React's render-phase prop adjustment pattern instead:
     ```tsx
     const [prevProp, setPrevProp] = useState(initialValue);
     if (prevProp !== initialValue) {
       setPrevProp(initialValue);
       setValue(initialValue);
     }
     ```
   - Do **not** mutate refs (`ref.current = ...`) during render; update refs inside `useEffect` or event handlers.
   - Subscribe to browser events (`scroll`, `EventSource`) inside `useEffect` and call `setState` inside the event callback.
7. **Consult bundled Next docs first** — per `AGENTS.md`, read the relevant guide in `node_modules/next/dist/docs/` before using unfamiliar Next 16 APIs.

---

## Verification and Testing

Run the static checks before committing or deploying:

```bash
pnpm exec next typegen   # ensure route literal types (PageProps<...>) are up to date
pnpm typecheck           # strict TypeScript check (must exit 0)
pnpm lint                # ESLint check (must exit 0 with zero warnings/errors)
```

### Recommended End-to-End Smoke Checklist (Manual or Scripted)

With `pnpm dev` running on `http://localhost:3000`:

1. **Unauthenticated guards** — `GET /dashboard` redirects to `/login?next=%2Fdashboard`; `GET /api/state` returns `401`.
2. **Super Admin journey** — log in as `superadmin@lifecare.health`; verify Platform Overview renders; open `/dashboard/hospitals`, `/dashboard/users`, `/dashboard/subscriptions`, `/dashboard/audit`; switch into `KSH-LAGOS` workspace via the top bar and back to Platform Overview.
3. **Hospital signup** — sign up a new hospital on `/signup` (copy `devCode` from the banner or server console); verify session lands on a clean hospital dashboard with `0` patients; register a patient.
4. **Staff onboarding** — sign up a staff member using the new hospital's join code (auto-approved); sign up another staff member with code `SMH-PHC` and confirm they are marked `pendingApproval` and **cannot log in** until approved by a Hospital Admin/Super Admin.
5. **RBAC enforcement** — log in as `doctor@ksatria.health` and `cashier@ksatria.health`:
   - Doctor snapshot excludes `Invoice`, `InvoiceLine`, `Claim`, `PurchaseOrder` (arrays are empty); `POST /api/actions` with `create_invoice` returns `403 FORBIDDEN`.
   - Doctor visiting `/dashboard/staff` or `/dashboard/hospitals` is redirected; opening an unassigned module route redirects to `/dashboard`.
6. **Live SSE updates** — keep a doctor session open in one browser/profile while a Hospital Admin changes that doctor's role in another. The doctor's sidebar/menu updates live (`access_changed`) without logging in. Suspend a test tenant and watch its sessions receive `session_revoked` and redirect to `/login`.
7. **Password lifecycle** — run forgot password → reset with `devCode`; confirm old sessions return `401`, old password fails, new password works, code reuse fails, and immediate resend returns `429`.

---

## Deployment and Production Checklist

Before exposing Lifecare to real users or the public internet:

- [ ] **Set `NODE_ENV=production`** (`pnpm build && pnpm start`, or a Node/Next host that sets it). This enables `secure` cookies and disables `devCode` in API responses.
- [ ] **Use PostgreSQL (`DATABASE_URL`)** — run `pnpm contract:emit && pnpm db:init` (fresh DB) or migrations + `pnpm db:seed`. Do **not** run multi-instance or production workloads on `.lifecare/*.json` file stores.
- [ ] **Set a strong, unique `AUTH_SECRET`** (`openssl rand -hex 32` or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Never keep the fallback value.
- [ ] **Set `APP_URL`** to the real public `https://` origin so invitation emails contain correct links.
- [ ] **Configure real SMTP email (`SMTP_*`) and SMS (`SMS_PROVIDER` + keys)** — critical: if unconfigured, messages fall back to **console logging**, which would write verification codes and temporary passwords into server logs. Configure real providers so codes are not logged.
- [ ] **Set `SUPER_ADMIN_PASSWORD` explicitly** — if omitted in production on first bootstrap, Lifecare generates a random temporary Super Admin password and prints it to the server console (`[lifecare-bootstrap]`). Set a strong password in `.env` before first boot (or retrieve it from protected logs and change it immediately via `/dashboard/account`).
- [ ] **Understand demo seeding in production** — `DEMO_ACCOUNTS_ENABLED="false"` (or unset) prevents creating the 12 demo **login accounts** in production, but `ensurePlatformBootstrap()` still ensures the 3 demo hospital `Organization` rows (`KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC`) and their domain seed rows exist. If you want a completely clean tenant list in production, remove those demo organizations/rows directly in PostgreSQL after bootstrap (and never enable `DEMO_ACCOUNTS_ENABLED` in production with default passwords).
- [ ] **Serve strictly over HTTPS** behind a reverse proxy (Nginx/Caddy/load balancer) that forwards cookies and disables buffering on `/api/realtime/stream` (SSE headers already include `X-Accel-Buffering: no` for Nginx).
- [ ] **Add perimeter rate limiting** at your reverse proxy / WAF on `POST /api/auth/login`, `POST /api/auth/signup`, and `/api/auth/*` code endpoints to throttle credential-stuffing and abuse beyond the built-in per-code cooldown/lockout rules.
- [ ] **Restrict `.lifecare/` and `.env`** — ensure they are never copied into public static assets or committed to source control.
- [ ] **Run `pnpm typecheck && pnpm lint && pnpm build`** in CI before release.

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `EADDRINUSE: address already in use :::3000` | Another `next dev` process is already bound to port 3000 | Use the already-running server or start on another port (`pnpm dev -p 3001`); on Windows find the PID with `Get-NetTCPConnection -LocalPort 3000 -State Listen`. |
| `Type '…' is not assignable to type 'PageProps<…>'` or missing route literal types | Route types not regenerated after adding pages | Run `pnpm exec next typegen` then `pnpm typecheck`. |
| Prisma schema changes not reflected / runtime field errors | Forgot to regenerate contract or update database | Run `pnpm contract:emit`, then `pnpm db:update` (or `db:init` on a fresh DB), then `pnpm db:verify`. |
| `429` / "Too many incorrect attempts" on verification code | Code reached 5 wrong attempts or is locked | Click **Resend code** (after the 60s countdown) to get a fresh code. |
| Immediate "Resend code" returns `429` | 60-second resend cooldown is active | Wait out the countdown; each new code is single-use and supersedes previous codes. |
| Super Admin clicking actions sees "Select a hospital workspace first" (`NO_TENANT_CONTEXT`) | Super Admin is in Platform Overview (`activeOrgId = null`) | Switch into a hospital via the top-bar hospital switcher (`POST /api/auth/switch-tenant` with `{ orgId }`) before running hospital domain actions. |
| Emails/SMS not arriving, console prints `[lifecare-mail:DEV]` | SMTP / SMS env vars not set or incomplete | In local dev use `devCode` / server console; for real delivery verify `SMTP_HOST` or `SMTP_SERVICE` and complete SMS provider credentials. |
| Stale demo hospitals/patients from earlier experiments | File-backed demo state persists in `.lifecare/` | Stop dev server, delete `.lifecare/demo-state.json` and `.lifecare/auth-store.json`, restart `pnpm dev` (re-seeds cleanly). |
| "You cannot change your own role" | Attempted self-demotion via `PATCH /api/platform/users/[id]` | By design — ask another admin/Super Admin account to change your role. |
| `POST /api/platform/users` fails with a unique constraint error in PostgreSQL mode when `phone` is omitted | `AuthUser.phone` is `String @unique` in Prisma and omitted phones are stored as `""` — Postgres allows only one `""` value (file demo mode is unaffected) | Supply a unique valid `phone` for every provisioned user when running against PostgreSQL. |
| Google button redirects to `/login?error=google_not_configured` | `GOOGLE_CLIENT_ID` and/or `GOOGLE_CLIENT_SECRET` missing in `.env` | Create a Web OAuth 2.0 client in Google Cloud Console, set both env vars, authorize `<origin>/api/auth/google/callback`, and restart the dev server. Google sign-in also requires an **existing** `AuthUser` with a verified Google email. |

---

## License

Lifecare is a **private, proprietary project** (`"private": true`, `"license": "UNLICENSED"` in `package.json`). All rights reserved by the project owner. No open-source license is granted by default; contact the repository owner to discuss commercial licensing, deployment rights, or redistribution.
