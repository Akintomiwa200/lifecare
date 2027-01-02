# Lifecare — Architecture & HIS Deep Dive

> **Lifecare** is a multi-tenant Hospital Information System (HIS) and Healthcare-as-a-Service SaaS built on the Ksatria HIS domain model. It combines SaaS platform ownership (tenants, subscriptions, global users, platform audit) with hospital-scoped clinical and operational workflows, real-time RBAC enforcement, email + SMS verification codes, and live cross-client updates over Server-Sent Events (SSE).

Built with **Next.js 16.5.3** (App Router, Cache Components-compatible patterns, Turbopack dev), **React 19.3.1**, **TypeScript (strict)**, **Tailwind CSS 4.3.3**, **Prisma ORM 8 (`^8.0.1`) + PostgreSQL 18**, and **Zod 4**.

### Documentation Map

| Document | Focus |
| --- | --- |
| [README.md](./README.md) | Setup, quick start, demo accounts, RBAC matrix, plans, env vars, email/SMS setup, full HTTP API reference, deployment checklist, troubleshooting |
| **LIFECARE.md** (this file) | Internal architecture, domain model, Prisma 8 contract, data adapters, auth store, scoping, 18 action workflows, provisioning, real-time bus & SSE |
| [AGENTS.md](./AGENTS.md) | AI agent / engineering invariants, commands, Next.js 16 & Prisma 8 rules, schema-change checklist |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Development workflow, coding standards, PR expectations |
| [SECURITY.md](./SECURITY.md) | Threat model, session/code cryptography, tenant isolation guarantees, secret handling, vulnerability reporting |
| [CHANGELOG.md](./CHANGELOG.md) | Release history (Keep a Changelog format) |
| [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) | Community standards |

---

## Table of Contents

- [1. Architecture at a Glance](#1-architecture-at-a-glance)
- [2. Four Domains and 29 Modules](#2-four-domains-and-29-modules)
- [3. Multi-Tenancy and the Two Storage Boundaries](#3-multi-tenancy-and-the-two-storage-boundaries)
- [4. Prisma 8 Contract and PostgreSQL Schema](#4-prisma-8-contract-and-postgresql-schema)
- [5. Data Access Layer (`DataAdapter`)](#5-data-access-layer-dataadapter)
- [6. Identity Store (`AuthStore`) and Session Resolution](#6-identity-store-authstore-and-session-resolution)
- [7. RBAC, Tenant Scoping, and Snapshots](#7-rbac-tenant-scoping-and-snapshots)
- [8. Domain Workflows and the 18 Action Types](#8-domain-workflows-and-the-18-action-types)
- [9. Seeding, Provisioning, and Bootstrap](#9-seeding-provisioning-and-bootstrap)
- [10. Real-Time Architecture](#10-real-time-architecture)
- [11. Authentication and Code Delivery Flows](#11-authentication-and-code-delivery-flows)
- [12. HTTP and Page Surface Summary](#12-http-and-page-surface-summary)
- [13. Schema and Feature Change Playbooks](#13-schema-and-feature-change-playbooks)

---

## 1. Architecture at a Glance

Lifecare separates **HTTP transport** (`app/api/**/route.ts`, kept thin) from **application services** (`service/**`, where authorization, validation, and orchestration live) and from **persistence adapters** (`lib/data/adapter.ts` for HIS tables, `lib/auth/store.ts` for identity/session/code records).

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Browser (React 19 Client Components)                                         │
│   AppShell (sidebar/topbar by Viewer) · LiveProvider (EventSource + context) │
│   ModuleWorkspace / action-forms / platform & dashboard clients              │
└───────────────┬──────────────────────────────────────────┬───────────────────┘
                │ fetch() /api/*                           │ EventSource (SSE)
┌───────────────▼──────────────────────────────────────────▼───────────────────┐
│ Next.js 16 App Router (`app/`)                                               │
│   Pages: `/`, `(auth)/*`, `dashboard/*` (9 pages), `modules/[domain]/[slug]`  │
│   ScopedShell (server: connection() + requireViewer() + getSnapshot)          │
│   proxy.ts (edge cookie-presence redirect ONLY — never authorization)        │
│   Route handlers: parse JSON/cookies → guards (lib/auth/dal.ts) → service/*   │
└───────────────┬──────────────────────────────────────────────────────────────┘
                │
┌───────────────▼──────────────────────────────────────────────────────────────┐
│ Application Services (`service/`)                                            │
│   auth/       signup, verify-code, password & OTP login, Google login, reset  │
│   platform/   tenants, subscriptions, managed users, settings, audit events  │
│   actions/    Zod actionSchema (18 types), ACTION_PERMISSION RBAC, dispatch   │
│   domains/    DomainContext ({orgId, actor, role}), tenant FK checks, workflows│
│   snapshot/   buildSnapshot / computeMetrics over filtered tenantState       │
└───────────────┬──────────────────────────────┬────────────────────────────────┘
                │                              │
┌───────────────▼────────────────┐  ┌──────────▼─────────────────────────────────┐
│ DataAdapter (`lib/data/adapter`)│  │ AuthStore (`lib/auth/store.ts`)            │
│  20 domain TABLES (LifecareState)│  │  AuthUser · AuthSession · VerificationCode │
│  PrismaAdapter  |  MemoryAdapter│  │  PrismaAuthStore | MemoryAuthStore          │
└───────────────┬────────────────┘  └──────────┬─────────────────────────────────┘
                │  DATABASE_URL set: db.orm.public (Prisma 8)                     │
                │  DATABASE_URL unset: .lifecare/demo-state.json & auth-store.json│
                ▼                                                                ▼
        ┌───────────────────────────────────────────────────────────────────────┐
        │ PostgreSQL 18 (optional for local dev, required for production)       │
        │   Tables + `LISTEN/NOTIFY` channel `lifecare_events` (`pg_notify`)    │
        └───────────────────────────────────┬───────────────────────────────────┘
                                            │
┌───────────────────────────────────────────▼───────────────────────────────────┐
│ RealtimeBus (`lib/realtime/event-bus.ts`, singleton on globalThis)            │
│   Local in-process pub/sub + pg_notify fanout with 2000-id dedup & reconnect  │
│   Message types: `event` (persisted RealtimeEvent), `control` (ephemeral),    │
│                  `hello`, `heartbeat`                                         │
└───────────────────────────────────────────┬───────────────────────────────────┘
                                            │  GET /api/realtime/stream
                                            │  per-viewer `shouldDeliver` filter
                                            │  15s resolveViewerByToken re-check
                                            ▼
                                  LiveProvider → UI refresh
```

### Root Layout

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js 16 App Router: public marketing `/`, auth pages (`app/(auth)/`), 9 dashboard pages (`app/dashboard/`), module workspaces (`app/modules/[domain]/[slug]/`), REST + SSE handlers (`app/api/`) |
| `proxy.ts` | Root edge guard (`export function proxy`) matching `["/dashboard/:path*", "/modules/:path*"]`; checks **cookie presence only** and redirects to `/login?next=...` |
| `component/` | `shared/` (`scoped-shell.tsx`, `app-shell.tsx`, `live-provider.tsx`), `auth/`, `dashboard/`, `platform/`, `modules/`, `home/` (marketing navbar/hero/footer), `ui/` (`Badge`, `Panel`, `StatCard`, `DataTable`, `Field`, charts) |
| `lib/auth/` | 10 roles (`roles.ts`), 19 permissions & RBAC maps (`permissions.ts`), sessions (`session.ts`, `session-reader.ts`), password & HMAC codes (`password.ts`), `AuthStore` (`store.ts`), DAL guards (`dal.ts`), Google OAuth PKCE (`google.ts`), sidebar model (`navigation.ts`) |
| `lib/data/` | `DataAdapter` (`adapter.ts`), seed dataset (`seed-data.ts`), provisioning & bootstrap (`provisioning.ts`) |
| `lib/domain/` | Types & `LifecareState` (`types.ts`), 4 domains / 29 modules registry (`domains.ts`), plan catalog (`plans.ts`) |
| `lib/realtime/` | `RealtimeBus`, `pg_notify` bridge, `makeEvent`, `emitRealtimeEvent`, `emitControlMessage` (`event-bus.ts`) |
| `lib/mail/` | Nodemailer transport with SMTP detection and simulated console fallback (`mailer.ts`) |
| `lib/sms/` | Africa's Talking, Twilio, Termii, and console fallback (`sms.ts`) |
| `service/` | Application services: `auth/`, `platform/`, `actions/`, `domains/`, `snapshot/`, barrel `index.ts` |
| `prisma/` | Prisma 8 PSL source `contract.prisma`, emitted `contract.json` / `contract.d.ts` (never hand-edit), runtime client `db.ts` |
| `prisma.config.ts` | Root Prisma 8 config (`@prisma/orm-postgres/config` + `definePrismaConfig`) pointing to `./prisma/contract.prisma` and `process.env.DATABASE_URL` |
| `scripts/` | `seed.ts` (`pnpm db:seed`, PostgreSQL seed + bootstrap) |

> **Next.js 16 conventions used throughout:** `cookies()`, `headers()`, `params`, and `searchParams` are async and always `await`ed. Protected pages export `export const instant = false` and render inside `<ScopedShell>` (which calls `await connection()`). Run `pnpm exec next typegen` after adding/renaming/deleting any route, page, or layout so `PageProps<"...">` literals stay current.

---

## 2. Four Domains and 29 Modules

Modules are declared in `lib/domain/domains.ts` (`DOMAINS`, `MODULES`, `getModule(slug)`). Each `ModuleDefinition` carries `{ slug, name, domain, description, icon, tables, accent }`, where `tables` lists the domain tables shown/filtered in that module's workspace.

> A module's `tables` list is **UI metadata** for rendering tabs/tables. Authorization is governed separately by `ROLE_MODULES` (page access) and `ROLE_TABLES` (snapshot table visibility) in `lib/auth/permissions.ts`. The route `app/modules/[domain]/[slug]/page.tsx` requires both `getModule(slug)` to exist, `moduleDef.domain === domain` (otherwise `404` via `notFound()`), and `viewerCanAccessModule(viewer, slug)` (otherwise redirect to `/dashboard`).

### Patient Administration — `domain: "patient"` (8 modules, accent `#0d9488`)

| Slug | Name | Workspace tables (`tables`) |
| --- | --- | --- |
| `patient-profile` | Patient Profile | `Patient` |
| `pharmacy` | Pharmacy | `InventoryItem`, `ClinicalOrder` |
| `catalogue` | Catalogue | `Tariff`, `InventoryItem` |
| `bed-management` | Bed Management | `Bed`, `Visit` |
| `registration` | Registration | `Visit`, `Patient` |
| `warehouse-inventory` | Warehouse & Inventory | `InventoryItem` |
| `online-registration` | Online Registration | `Appointment` |
| `healthcare-crm` | Healthcare CRM | `CrmLead` |

### Clinical Domain (EMR & Care Delivery) — `domain: "clinical"` (8 modules, accent `#2563eb`)

| Slug | Name | Workspace tables (`tables`) |
| --- | --- | --- |
| `critical-care` | Critical Care | `Visit`, `ClinicalOrder`, `ClinicalRecord` |
| `diagnostic-support` | Diagnostic Support | `ClinicalOrder` |
| `emergency` | Emergency | `Visit`, `ClinicalOrder` |
| `electronic-medical-record` | Electronic Medical Record | `ClinicalRecord`, `Visit` |
| `outpatient` | Outpatient | `Visit`, `Appointment` |
| `operating-theatre` | Operating Theatre | `ClinicalOrder`, `Visit` |
| `delivery-room` | Delivery Room | `Visit`, `ClinicalRecord` |
| `inpatient` | Inpatient | `Visit`, `Bed` |

### IT Core — `domain: "it-core"` (8 modules, accent `#7c3aed`)

| Slug | Name | Workspace tables (`tables`) |
| --- | --- | --- |
| `analytics` | Analytics | `RealtimeEvent`, `Invoice`, `Visit` |
| `configuration` | Configuration | `ConfigSetting`, `Department` |
| `security` | Security | `StaffUser`, `RealtimeEvent` |
| `data-migration` | Data Migration | `Integration`, `RealtimeEvent` |
| `dev-ops` | Dev Ops | `Integration`, `ConfigSetting` |
| `financial-integration` | Financial Integration | `Integration`, `Invoice` |
| `lis-integration` | LIS Integration | `Integration`, `ClinicalOrder` |
| `ris-integration` | RIS Integration | `Integration`, `ClinicalOrder` |

### Commercial — `domain: "commercial"` (5 modules, accent `#d97706`)

Commercial contains **5** modules in total (`dashboard` is the commercial domain's executive KPI module, one of the 5):

| Slug | Name | Workspace tables (`tables`) |
| --- | --- | --- |
| `purchasing` | Purchasing | `PurchaseOrder`, `Supplier` |
| `cashier-patient-billing` | Cashier & Patient Billing | `Invoice`, `InvoiceLine` |
| `claim` | Claim | `Claim`, `Invoice` |
| `tariff-management` | Tariff Management | `Tariff` |
| `dashboard` | Dashboard | `Invoice`, `Visit`, `RealtimeEvent` |

**Module URL pattern:** `/modules/<domain>/<slug>` — e.g. `/modules/clinical/electronic-medical-record`, `/modules/commercial/claim`, `/modules/it-core/lis-integration`. Total module routes = **29** (8 + 8 + 8 + 5).

---

## 3. Multi-Tenancy and the Two Storage Boundaries

Lifecare deliberately keeps **identity/billing control-plane records** separate from **hospital domain state**:

| Boundary | Interface & location | Records stored | Persisted in PostgreSQL mode | Persisted in file demo mode |
| --- | --- | --- | --- | --- |
| **Domain HIS data** (`LifecareState`) | `DataAdapter` (`lib/data/adapter.ts`), exported singleton `adapter` | The **20** `TABLES` models (listed below) | `db.orm.public[TableName]` via Prisma 8 | `.lifecare/demo-state.json` |
| **Identity, sessions & codes** | `AuthStore` (`lib/auth/store.ts`), exported lazy proxy `authStore` | `AuthUser`, `AuthSession`, `VerificationCode` (**3** auth models) | `db.orm.public.AuthUser` etc. via Prisma 8 | `.lifecare/auth-store.json` |

Never add `AuthUser`, `AuthSession`, or `VerificationCode` to `LifecareState` or `TABLES`: snapshots are built by iterating `TABLES`, so keeping auth tables outside `TABLES` guarantees password hashes, session token hashes, and verification code hashes **can never be serialized into a browser snapshot**.

### Tenant Identity & Plans (`Organization`)

`Organization` (`id`, `code @unique`, `name`, `type`, `status`, `city`, `plan`, `subscriptionStatus`, `subscriptionEndsAt`, `contactEmail`, `phone`, `address`, `country`, `maxStaff`, `autoApproveStaff`, `createdAt`) is both a domain table and the tenant registry.

- **`id` vs `code`:** `id` is the internal primary key (`org_ksatria_01`, `cuid(2)`, or `org_<12hex>`), used in `orgId` foreign keys and `POST /api/auth/switch-tenant`. `code` is the human-facing hospital join code (`KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC`, or generated from the hospital name via `suggestOrgCode` + `generateUniqueOrgCode`), used in staff signup.
- **Plans (`lib/domain/plans.ts`):**
  - `STARTER` ("Starter", `9900` cents/month = $99, `maxStaff: 30`)
  - `PROFESSIONAL` ("Professional", `29900` cents/month = $299, `maxStaff: 100`)
  - `ENTERPRISE` ("Enterprise", `79900` cents/month = $799, `maxStaff: 500`)
  - `normalizePlan` falls back to `"PROFESSIONAL"` for unknown values. `normalizeOrganization` (`lib/data/seed-data.ts`) fills defaults and uses the plan's `maxStaff` when `maxStaff` is not a number.
- **`status` vs `subscriptionStatus` blocking:**
  - `resolveViewerByToken` (session liveness for non–Super Admins) returns `null` (session treated as unauthenticated) if `homeOrg.status !== "ACTIVE"` **or** `homeOrg.subscriptionStatus === "SUSPENDED"`.
  - `assertOrgAccessible` in auth flows blocks login/signup for suspended/inactive tenants (`TENANT_SUSPENDED`).
  - `requireTenantOrg` (domain mutations) throws `"This hospital subscription is suspended or inactive. Contact Lifecare support."` when `org.status !== "ACTIVE" || org.subscriptionStatus === "SUSPENDED"`.
- **Seat limits (`maxStaff`):** Enforced during staff signup and admin user creation against non-suspended user counts for the org (`403 STAFF_LIMIT_REACHED` on signup).

### `activeOrgId` Semantics

`Viewer` (`lib/auth/types.ts`, produced by `resolveViewerByToken`) distinguishes the user's **home org** (`orgId`) from their **currently selected hospital context** (`activeOrgId`):

| Viewer kind | `viewer.orgId` | `viewer.activeOrgId` | `viewer.isSuperAdmin` |
| --- | --- | --- | --- |
| Super Admin in **Platform Overview** | `null` | `null` | `true` |
| Super Admin **inside a hospital workspace** | `null` | Selected `Organization.id` (must exist in `Organization`) | `true` |
| Any non–Super Admin (Hospital Admin, Doctor, etc.) | Their hospital's `Organization.id` | Always equal to `viewer.orgId` (any `session.activeOrgId` is ignored) | `false` |

**Invariant:** Non–Super Admins can never select a foreign `activeOrgId`. Hospital domain mutations (`POST /api/actions`) require `viewer.activeOrgId` to be non-null (`400 NO_TENANT_CONTEXT` otherwise).

---

## 4. Prisma 8 Contract and PostgreSQL Schema

Lifecare uses **Prisma ORM 8's contract-first PSL format**, not legacy Prisma 6/7 schema generation.

### Contract Header & Primary Keys (`prisma/contract.prisma`)

```prisma
// use prisma-8

capabilities {
  +postgres18
  +postgresDriver
}

model Organization {
  id                 String    @id @onCreate(cuid(2))
  code               String    @unique
  // ...
}
```

Key conventions:
- First line **must** be `// use prisma-8`.
- `capabilities` enables `+postgres18` and `+postgresDriver`.
- Every model uses `id String @id @onCreate(cuid(2))` (PSL attribute syntax — legacy `@default(cuid())` is not used here).
- **Foreign keys are scalar strings, not Prisma relation fields:** domain models store `orgId String` (plus `patientId`, `visitId`, `invoiceId`, etc.) without `@relation(...)` Prisma relation declarations. Relational integrity across tenants is enforced **in the service layer** via `assertOrgEntity` (and `FK_MAP` remapping during seed/provisioning), not by database cascade relations. Indexes (`@@index([orgId, ...])`) and compound unique constraints (`@@unique([orgId, code])`) are declared for tenant-scoped lookups.

### Client Construction & Config

- **`prisma.config.ts` (repo root):** loads `dotenv/config`, wraps `ormConfig({ contract: "./prisma/contract.prisma", db: { connection: process.env["DATABASE_URL"]! } })` (from `@prisma/orm-postgres/config`) inside `definePrismaConfig` (from `prisma/config`).
- **`prisma/db.ts`:** builds `contract` via `contractFromJson<Contract>(contractJson)` (importing `./contract.json` with `{ type: "json" }` and `Contract` type from `./contract.d.js`) and exports `db = postgres({ contract, url: process.env["DATABASE_URL"]! })` (from `@prisma/orm-postgres/runtime`).
- Queries go through `db.orm.public.<ModelName>` (`.all()`, `.create(values)`, `.where({ id }).updateFirst(values)`). Standalone scripts must close the pool (`await db.close()`, as `scripts/seed.ts` does).

### All 23 Models

#### The 20 `TABLES` domain models (part of `LifecareState`; every model except `Organization` carries `orgId String`)

| # | Model | Natural unique / indexes | Purpose & key fields |
| --- | --- | --- | --- |
| 1 | `Organization` | `@unique(code)` | Tenant hospital/clinic: `code`, `plan` (`PROFESSIONAL` default), `status` (`ACTIVE`), `subscriptionStatus` (`TRIAL`), `maxStaff` (`100`), `autoApproveStaff` (`true`), `subscriptionEndsAt?` |
| 2 | `Department` | `@@unique([orgId, code])`, `@@index([orgId])` | Clinical/admin departments: `code`, `name`, `domain`, `head?`, `status` |
| 3 | `StaffUser` | `@unique(email)`, `@@index([orgId])` | Hospital staff directory mirror of `AuthUser` (distinct from login credentials): `name`, `role`, `department?`, `status`, `lastSeenAt?` |
| 4 | `Patient` | `@@unique([orgId, mrn])`, `@@index([orgId])` | Master patient index: `mrn`, `firstName`, `lastName`, `dateOfBirth?`, `gender`, `phone`, `email?`, `bloodGroup?`, `insuranceProvider?`, `status` |
| 5 | `Visit` | `@@unique([orgId, visitNumber])`, `@@index([orgId, status])` | Encounters: `patientId`, `visitNumber`, `visitType` (`OPD`/`IPD`/`EMERGENCY`/`CRITICAL`/`DELIVERY`), `department`, `status`, `triageLevel?`, `chiefComplaint?`, `assignedTo?`, `arrivedAt`, `dischargedAt?` |
| 6 | `Bed` | `@@unique([orgId, ward, room, bedNumber])`, `@@index([orgId, status])` | Ward beds: `ward`, `room`, `bedNumber`, `status` (`AVAILABLE`/`OCCUPIED`), `patientId?`, `visitId?`, `updatedAt` |
| 7 | `Appointment` | `@@index([orgId, scheduledAt])` | Bookings: `patientId?`, `patientName`, `phone`, `department`, `channel` (`ONLINE` default), `status` (`BOOKED` default), `scheduledAt`, `notes?`, `createdAt` |
| 8 | `CrmLead` | `@@index([orgId, stage])` | Healthcare CRM leads: `name`, `phone`, `source`, `stage` (`NEW` default), `owner?`, `notes?`, `createdAt` |
| 9 | `ClinicalRecord` | `@@index([orgId, patientId])` | EMR notes: `patientId`, `visitId`, `author`, `recordType`, `diagnosis`, `treatmentPlan?`, `vitals?`, `recordedAt` |
| 10 | `ClinicalOrder` | `@@index([orgId, status])` | Lab/Radiology/Pharmacy orders: `patientId`, `visitId`, `orderType`, `name`, `priority` (`ROUTINE`), `status` (`ORDERED`), `orderedBy`, `result?`, `createdAt` |
| 11 | `InventoryItem` | `@@unique([orgId, sku])`, `@@index([orgId, category])` | Pharmacy/warehouse stock: `sku`, `name`, `category`, `unit`, `quantity`, `reorderLevel`, `unitCostCents`, `location`, `expiryDate?`, `status` |
| 12 | `Tariff` | `@@unique([orgId, code])` | Service price catalog: `code`, `name`, `category`, `priceCents`, `status` |
| 13 | `Invoice` | `@@unique([orgId, invoiceNumber])`, `@@index([orgId, status])` | Patient invoices: `patientId`, `visitId?`, `status` (`ISSUED`/`PARTIAL`/`PAID`), `totalCents`, `paidCents`, `payer` (`SELF`), `issuedAt` |
| 14 | `InvoiceLine` | `@@index([invoiceId])` | Line items: `invoiceId`, `description` (tariff name), `quantity`, `unitPriceCents`, `totalCents` |
| 15 | `Claim` | `@@unique([orgId, claimNumber])`, `@@index([orgId, status])` | Insurance claims: `invoiceId`, `claimNumber`, `insurer`, `amountCents`, `status` (`SUBMITTED`), `submittedAt` |
| 16 | `Supplier` | `@@index([orgId])` | Vendors: `name`, `contact`, `email?`, `phone?`, `status` |
| 17 | `PurchaseOrder` | `@@unique([orgId, poNumber])`, `@@index([orgId, status])` | Procurement POs: `supplierId`, `poNumber`, `status` (`DRAFT`), `totalCents`, `orderedAt` |
| 18 | `Integration` | `@@unique([orgId, type, name])` | External systems (`LIS`, `RIS`, `FINANCIAL`, etc.): `name`, `type`, `endpoint?`, `status` (`CONNECTED`), `lastSyncAt?` |
| 19 | `ConfigSetting` | `@@unique([orgId, key])` | Tenant key-value settings: `key`, `value`, `category` (`GENERAL`), `updatedAt` |
| 20 | `RealtimeEvent` | `@@index([orgId, createdAt])` | Persisted domain + platform audit log: `domain` (`patient`/`clinical`/`it-core`/`commercial`/`system`), `module`, `action`, `entityType`, `entityId?`, `summary`, `actor` (`"system"` schema default), `createdAt` |

**`RealtimeEvent` writers and `listAuditEvents` reads:**
- **Domain actions** are persisted via `executeAction` → `recordEvent` (`domain` = domain ID or `"system"`, `module` = module slug) and broadcast live.
- **Platform & auth audit events** are persisted via `recordPlatformEvent` (`domain: "system"`, `module` default `"platform"` — security events pass `module: "security"`, `orgId` = target hospital ID or `"platform"` for user-scoped events with no org). `recordPlatformEvent` does **not** broadcast to SSE by itself.
- **`listAuditEvents(viewer, limit = 200)`** (`service/platform/index.ts`, throws `AuthFlowError(..., 403)` without `audit:view`) reads `adapter.all("RealtimeEvent")`, computes `scopeOrgId = viewer.isSuperAdmin ? viewer.activeOrgId : viewer.orgId`, filters to `e.orgId === scopeOrgId` when `scopeOrgId` is truthy (otherwise keeps all events for Super Admin in Platform Overview, or `e.orgId === viewer.orgId` otherwise), sorts descending by `createdAt` string, and returns up to `Math.min(Math.max(limit, 1), 500)` rows.

#### The 3 auth models (owned by `AuthStore`, never in `LifecareState`)

| Model | Uniques & indexes | Fields |
| --- | --- | --- |
| `AuthUser` | `@unique(email)`, `@unique(phone)`, `@@index([orgId, role])`, `@@index([status])` | `email`, `phone`, `name`, `passwordHash`, `role`, `orgId?` (`null` for Super Admin), `department?`, `status` (`ACTIVE`/`PENDING`/`SUSPENDED`), `emailVerifiedAt?`, `phoneVerifiedAt?`, `lastLoginAt?`, `staffUserId?`, `createdAt`, `updatedAt` |
| `AuthSession` | `@unique(tokenHash)`, `@@index([userId, revokedAt])`, `@@index([expiresAt])` | `tokenHash` (SHA-256 of cookie token), `userId`, `activeOrgId?`, `userAgent?`, `ipAddress?`, `createdAt`, `expiresAt`, `lastSeenAt?`, `revokedAt?` |
| `VerificationCode` | `@@index([subject, purpose])`, `@@index([expiresAt])` | `subject` (normalized email or phone key), `userId?`, `purpose` (`"SIGNUP" \| "PASSWORD_RESET" \| "LOGIN_OTP"`, `CodePurpose` type in `lib/auth/store.ts`), `targetEmail?`, `targetPhone?`, `codeHash` (HMAC-SHA256), `payload?` (JSON string holding pending signup data for `SIGNUP`), `attempts` (`0`), `maxAttempts` (`5`), `expiresAt`, `consumedAt?`, `createdAt` |

### Prisma & Database Commands

| Command | Underlying script | What it does |
| --- | --- | --- |
| `pnpm contract:emit` | `prisma contract emit` | Regenerates `prisma/contract.json` and `prisma/contract.d.ts` from `prisma/contract.prisma`. Never hand-edit those two files. |
| `pnpm db:init` | `prisma db init --yes` | Bootstraps a **fresh** database to match the emitted contract (requires `DATABASE_URL`). |
| `pnpm db:update` | `prisma db update --yes` | Syncs an **existing** database schema to the contract (requires `DATABASE_URL`). |
| `pnpm db:verify` | `prisma db verify` | Verifies live database schema matches contract signature. |
| `pnpm db:seed` | `tsx scripts/seed.ts` | Seeds `DEFAULT_ORG` if `Organization` is empty, provisions its demo data, then runs `ensurePlatformBootstrap()` (ensures all 3 demo hospitals + demo domain data, Super Admin, demo users subject to `DEMO_ACCOUNTS_ENABLED`, staff mirrors) and closes `db`. Requires `DATABASE_URL`. |
| `pnpm skills:sync` | `prisma skills sync` | Syncs Prisma 8 agent skills. |
| `pnpm exec next typegen` | Next CLI | Regenerates route `PageProps` types after route changes. |
| `pnpm typecheck` / `pnpm lint` / `pnpm build` | `tsc --noEmit` / `eslint` / `next build` | Type, lint, and production build gates. |

For managed production schema migrations after initial bootstrap, use `pnpm prisma migration plan --name <name>` followed by `pnpm prisma db migrate` (see [AGENTS.md](./AGENTS.md)). Local Docker PostgreSQL 18 is defined in [docker-compose.yml](./docker-compose.yml) (`postgres:18-alpine`, database `lifecare`, user `lifecare`, port `5432`).

---

## 5. Data Access Layer (`DataAdapter`)

`lib/data/adapter.ts` exports `TABLES` (20 names in fixed order), the `DataAdapter` interface, `PrismaAdapter`, and the singleton `adapter`.

### `DataAdapter` Contract

```ts
export interface DataAdapter {
  readonly mode: "postgres" | "demo";
  all<K extends TableName>(table: K): Promise<LifecareState[K]>;
  insert<K extends TableName>(
    table: K,
    row: Omit<LifecareState[K][number], "id">,
  ): Promise<LifecareState[K][number]>;
  patch<K extends TableName>(
    table: K,
    id: string,
    values: Partial<LifecareState[K][number]>,
  ): Promise<LifecareState[K][number] | null>;
  getState(): Promise<LifecareState>;
}
```

Notice what is **not** on `DataAdapter`: there is no `delete`, no generic `where` query, and no cross-table transaction API. Reads use `all(table)` and filter in memory; updates use `patch(table, id, values)` by primary key. This keeps `MemoryAdapter` and `PrismaAdapter` behaviorally symmetric at small-to-medium tenant scale.

### `PrismaAdapter` (`mode: "postgres"`)

- Dynamically resolves the model accessor via `(db.orm.public as ...)[table]`.
- `all(table)` calls `.all()` and converts every `Date` instance to an ISO-8601 string via `normalizeRow` (`value instanceof Date ? value.toISOString() : value`), matching the string-typed date fields in `lib/domain/types.ts`.
- `insert` and `patch` run `decodeValues` before calling `.create(...)` / `.where({ id }).updateFirst(...)`:
  - Skips keys with `value === undefined` and skips `id` (so callers cannot overwrite primary keys and Prisma `@onCreate(cuid(2))` generates IDs on create).
  - For keys in `DATE_FIELDS` (`createdAt`, `updatedAt`, `dateOfBirth`, `arrivedAt`, `dischargedAt`, `scheduledAt`, `recordedAt`, `expiryDate`, `issuedAt`, `submittedAt`, `orderedAt`, `lastSeenAt`, `lastSyncAt`, `subscriptionEndsAt`), converts strings via `new Date(value)` (unparseable strings become `null`).
  - Leaves all other values untouched.
- `patch` returns `null` if `.updateFirst` returns nothing.
- `getState()` fetches all 20 tables concurrently with `Promise.all` and assembles a `LifecareState`. Because each query is independent, callers (`getSnapshot`) filter by `orgId` **immediately after** `getState()` — never treat raw `getState()` as tenant-scoped.

### `MemoryAdapter` (`mode: "demo"`)

- File path: `<cwd>/.lifecare/demo-state.json` (`DEMO_FILE`).
- Starts with `this.state = buildSeedState()` and asynchronously loads `DEMO_FILE` in its constructor (`this.ready` promise awaited by every operation). If the file parses and `parsed.Organization?.length` is truthy, it shallow-merges `parsed` onto seed state and runs `normalizeOrganization` on `Organization` rows; otherwise it keeps the built-in seed.
- **ID generation on insert:** `${table.slice(0, 3).toLowerCase()}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}` (e.g. `pat_a1b2c3d4e5f6`), prepended to `this.state[table]`.
- **Patch behavior:** merges `{ ...row, ...values, id: row.id }` so `id` is immutable; returns `null` when not found.
- **Persistence:** serialized through a `writeQueue` promise chain (`this.writeQueue = this.writeQueue.then(...)`) doing `mkdir(recursive: true)` + `writeFile(JSON.stringify(state, null, 2))`. Write errors are swallowed (best-effort demo persistence).
- **Single-process caveat:** file state is held in process memory and only loaded at construction. Editing `.lifecare/demo-state.json` on disk does not update a running server, and multiple concurrent server processes sharing `.lifecare/` would overwrite each other. Use PostgreSQL for any multi-process or production deployment.

### Singleton Selection

`adapter` is cached on `globalThis.__lifecareAdapter` (`globalForAdapter.__lifecareAdapter ??= process.env.DATABASE_URL ? new PrismaAdapter() : new MemoryAdapter()`) so Next.js hot reloads reuse one instance. **Changing `DATABASE_URL` requires restarting the Node process** — it is evaluated once at adapter construction.

---

## 6. Identity Store (`AuthStore`) and Session Resolution

`lib/auth/store.ts` defines `AuthStore` implemented by `PrismaAuthStore` and `MemoryAuthStore` and exposes `authStore` through a **lazy `Proxy`** (`get` trap calls `getAuthStore()`, which caches an instance on `globalThis.__lifecareAuthStore` chosen by `Boolean(process.env.DATABASE_URL)`).

- **Mutex protection:** both implementations serialize mutations through a `Mutex` (`this.mutex.run(...)`) so read-modify-write sequences (e.g. code `attempts` increments, session pruning) do not interleave within one Node process.
- **Normalization:**
  - Emails are lowercased/trimmed via `normalizeEmail`.
  - `getUserByPhone` and `phoneSearchKey` compare normalized phone keys rather than raw formatting.
  - `getUserByLogin(identifier)` routes strings containing `@` to email lookup, and others to phone lookup with email fallback.
- **Writes & date codecs:** `PrismaAuthStore` converts ISO strings to `Date` for its `DATE_FIELDS` set (including `expiresAt`, `emailVerifiedAt`, `phoneVerifiedAt`, `revokedAt`, `consumedAt`) and converts `Date` back to ISO strings on reads. `create` never writes `id`; `updateUser` / `updateSession` never overwrite `id` or `createdAt`.
- **`MemoryAuthStore` extras:**
  - IDs are `usr_<14hex>` and `ses_<14hex>`.
  - `createUser` rejects duplicate normalized emails with `"An account with this email already exists."` **but does not enforce `phone` uniqueness**.
  - `createSession` prunes sessions that expired more than 24 hours ago to keep `.lifecare/auth-store.json` compact.
- **PostgreSQL `phone` uniqueness caveat:** `AuthUser.phone` is `String @unique` (non-nullable). Callers that omit `phone` store `""`. Postgres allows only **one** `""` value across all rows, whereas `MemoryAuthStore` allows many. Always supply a unique phone in PostgreSQL mode (`signup` already requires a valid phone). See [SECURITY.md](./SECURITY.md).

### Session Lifecycle & Live Viewer Resolution

- Cookie name: `lifecare_session` (`SESSION_COOKIE` in `lib/auth/session.ts`), `httpOnly`, `sameSite: "lax"`, `secure` in production, 7-day expiry.
- Cookie value: a random session token; only its **SHA-256 hex digest** (`tokenHash`) is stored in `AuthSession`.
- **`resolveViewerByToken(token)`** runs on every guarded page/API call and on every 15-second SSE liveness tick:
  1. `ensurePlatformBootstrap()`.
  2. Looks up session by `tokenHash`; returns `null` if missing, `revokedAt` is set, or `expiresAt <= now`.
  3. Loads fresh `AuthUser` (`authStore.getUserById`); returns `null` if missing or `user.status !== "ACTIVE"`.
  4. Loads `Organization` rows:
     - **Super Admin (`user.role === "SUPER_ADMIN"`):** `activeOrgId` = `session.activeOrgId` if that org exists in `Organization`, else `null`.
     - **Non–Super Admin:** finds `homeOrg` by `user.orgId`; returns `null` if `!homeOrg || homeOrg.status !== "ACTIVE" || homeOrg.subscriptionStatus === "SUSPENDED"`. Sets `activeOrgId = homeOrg.id` unconditionally.
  5. Updates `session.lastSeenAt` at most once per 60 seconds.
  6. Returns `Viewer` with fresh `permissions: permissionsForRole(user.role)` and `moduleSlugs: moduleSlugsForRole(user.role)`.

Because `resolveViewerByToken` re-reads `AuthUser` and `Organization` on every request, **role downgrades, account suspension (`SUSPENDED`/`PENDING`), tenant suspension, and session revocation take effect immediately on the next request — even with an old cookie.**

---

## 7. RBAC, Tenant Scoping, and Snapshots

### RBAC Sources of Truth (`lib/auth/permissions.ts`)

- **10 roles** (`lib/auth/roles.ts`): `SUPER_ADMIN`, `HOSPITAL_ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`, `LAB_TECHNICIAN`, `RADIOLOGIST`, `RECEPTIONIST`, `CASHIER`, `ACCOUNTANT`.
- **19 permissions** (`PERMISSIONS`): `platform:manage`, `tenant:manage`, `users:manage`, `roles:view`, `audit:view`, `patients:write`, `visits:write`, `visits:status`, `beds:write`, `appointments:write`, `emr:write`, `orders:create`, `orders:result`, `inventory:write`, `billing:write`, `claims:write`, `procurement:write`, `settings:manage`, `integrations:manage`.
- **`ROLE_PERMISSIONS`:** `SUPER_ADMIN` gets all 19 (including `platform:manage`); `HOSPITAL_ADMIN` gets the other 18 (everything except `platform:manage`). Clinical/operational roles receive subsets (see the Roles section of [README.md](./README.md#multi-tenancy-roles-and-permissions)).
- **`ROLE_MODULES`:** `"*"` for `SUPER_ADMIN` and `HOSPITAL_ADMIN` (all 29 slugs via `moduleSlugsForRole`), explicit slug arrays for the other 8 roles (`canAccessModule` returns `false` for slugs not in `getModule` even if listed).
- **`ROLE_TABLES`:** per-role table allowlists used by `tablesForRole(role)` (fallback `["Organization", "Department", "StaffUser", "RealtimeEvent"]`). Admins get all 20; clinical roles omit billing/claims/PO tables; Cashier omits `ClinicalRecord`/`ClinicalOrder`/`Claim` etc.
- **`ACTION_PERMISSION` & `canPerformAction(role, type)`:** maps each of the 18 `ActionType`s to its required `Permission`. `canPerformAction` delegates to `hasPermission(role, ACTION_PERMISSION[type])`.

### Defense-in-Depth Enforcement Points

| Layer | Mechanism | What it blocks |
| --- | --- | --- |
| Edge `proxy.ts` | Cookie presence check on `/dashboard/*`, `/modules/*` | Casual unauthenticated navigation (redirect to `/login?next=...`). **Not** authorization — forged cookies pass proxy. |
| Page server components | `requireViewer(nextPath)` (`lib/auth/dal.ts`) + `viewerHasPermission` / `viewerCanAccessModule` + `redirect()` / `notFound()` | Unauthenticated or unauthorized direct URL access to guarded pages |
| API route handlers | `requireApiViewer()` → `401` JSON; permission checks → `403` JSON | Unauthorized API calls with JSON `{ ok: false, message }` |
| `POST /api/actions` route | `requireApiViewer()` + `viewer.activeOrgId` non-null check (`400 NO_TENANT_CONTEXT`) | Platform Overview Super Admin attempting hospital mutations without entering a hospital |
| `executeAction` (`service/actions/index.ts`) | `actionSchema.safeParse` → `canPerformAction` → Radiologist `create_order` check (`RADIOLOGY` only) | Invalid payloads (`INVALID_INPUT`) and permission denials (`FORBIDDEN`) |
| Domain services (`service/domains/*`) | `requireTenantOrg(ctx)` + `assertOrgEntity(table, id, ctx.orgId)` on every FK + `canResultOrderType` in `resultOrder` | Cross-tenant foreign-key references, suspended/missing tenants, cross-specialty order result/dispense |
| `getSnapshot(orgId, role)` | Filters all `TABLES` by `orgId` **and** strips tables outside `ROLE_TABLES[role]` to `[]` **before** `buildSnapshot` | Leaking other tenants' rows or unauthorized table data (and KPIs computed from them) in any snapshot response |

### `getSnapshot(orgId?, role?)` Exact Algorithm

Implemented in `service/actions/index.ts`:

1. `await ensurePlatformBootstrap()`.
2. `raw = await adapter.getState()`.
3. Resolve `organization`:
   - `orgs = raw.Organization.map(normalizeOrganization)`.
   - `organization = (orgId ? orgs.find((o) => o.id === orgId) : undefined) ?? orgs.find((o) => o.id === DEFAULT_ORG.id) ?? orgs[0] ?? DEFAULT_ORG`.
   - **Important consequence:** when called with `orgId = null` (Super Admin in Platform Overview), `getSnapshot` falls back to the **default hospital** (`DEFAULT_ORG`, i.e. `KSH-LAGOS` when present) for `snapshot.organization` and its filtered `state`. Platform Overview pages do not use that hospital fallback as platform-wide KPIs — they load SaaS metrics via `getPlatformOverview()` / `listTenants()` (`service/platform`). Always check `viewer.activeOrgId` to know whether a Super Admin is in Platform Overview or inside a hospital.
4. Build `tenantState`:
   - `tenantState.Organization = [organization]` (only the resolved hospital's `Organization` row — never the full hospital list — even for `SUPER_ADMIN` whose `ROLE_TABLES` includes `Organization`).
   - For every other table in `TABLES`, filter `rows.filter((r) => r.orgId === organization.id)`.
5. If `role` is provided: compute `allowed = new Set(tablesForRole(role))` and set `tenantState[table] = []` for every `table` in `TABLES` not in `allowed`. This happens **before** metric computation.
6. Return `buildSnapshot(tenantState, adapter.mode, organization)`.

### What `buildSnapshot` / `computeMetrics` Produce (`service/snapshot/metrics.ts`)

Because `computeMetrics` only sees the already-filtered, already-role-stripped `tenantState`, KPIs and charts inherit both tenant isolation and `ROLE_TABLES` stripping:

- **6 KPIs (`kpis`):**
  1. `Active Patients` — `Visit` rows where `status !== "DISCHARGED"` (detail: admitted count & `EMERGENCY`/`CRITICAL` count; trend: visits arrived today `+N today`).
  2. `Bed Occupancy` — `Math.round(occupiedBeds / Math.max(Bed.length, 1) * 100)%`. For roles whose `ROLE_TABLES` omits `Bed` (e.g. `PHARMACIST`, `CASHIER`), `Bed` is `[]` so occupancy reads `0%` — an expected consequence of role-table stripping before metrics.
  3. `Revenue Billed` — compact money sum of `Invoice.totalCents` (collected = `paidCents` sum; outstanding = `totalCents - paidCents`). For roles without `Invoice` in `ROLE_TABLES` (e.g. `DOCTOR`), this is `0` by construction.
  4. `Open Clinical Orders` — `ClinicalOrder` where `status !== "RESULTED"` (detail: `STAT` count & `IN_PROGRESS` count; trend: `ClinicalRecord` count).
  5. `Inventory Alerts` — `InventoryItem` where `quantity <= reorderLevel` (tone `amber` if any alerts else `emerald`).
  6. `Live Integrations` — `CONNECTED` count over `Integration.length` (detail: `Claim` with `status === "SUBMITTED"` count; trend: `RealtimeEvent.length`).
- **`throughput`:** 7-day rolling array (oldest → today, UTC day keys, weekday label via `en-GB` UTC) with **synthetic display baseline offsets** added to real daily sums in the current formula: `visits + (idx % 3) + 3` and `revenueCents + (idx + 2) * 42_000`. Keep this in mind when interpreting chart values.
- **`occupancy`:** per-ward `{ ward, occupied, total }` from `Bed` grouped by `ward`.
- **`revenueByCategory`:** sums each invoice's `totalCents` into the category of a `Tariff` whose `name` equals the matching `InvoiceLine.description` (falls back to `"Other"`), sorted descending by `amountCents`.
- **`events`:** `state.RealtimeEvent` sorted descending by `createdAt` (ISO string locale compare), top **40**.
- **`state`:** the filtered `tenantState` itself. **`mode`:** `adapter.mode` (`"postgres"` or `"demo"`). **`generatedAt`:** current ISO timestamp.

---

## 8. Domain Workflows and the 18 Action Types

### `DomainContext` and Shared Helpers (`service/domains/context.ts`)

Every domain service function receives `ctx: DomainContext = { orgId: string, actor: string, role: AppRole }` (built by `executeAction` from the verified session context: `orgId = viewer.activeOrgId`, `actor = viewer.name`, `role = viewer.role`).

| Helper | Behavior & exact failure messages |
| --- | --- |
| `requireTenantOrg(ctx)` | Throws `"No hospital tenant context selected."` if `!ctx.orgId`; loads `Organization` rows and throws `"Hospital tenant not found."` if missing; normalizes and throws `"This hospital subscription is suspended or inactive. Contact Lifecare support."` if `org.status !== "ACTIVE"` or `org.subscriptionStatus === "SUSPENDED"`. Returns `Organization`. |
| `assertOrgEntity(table, id, orgId)` | Loads `adapter.all(table)` and finds `r.id === id && r.orgId === orgId`. Throws `"<Table> not found in this hospital."` on missing **or** cross-tenant ID. |
| `nextSequence(rows, key, orgId, prefix, start)` | Scans only `row.orgId === orgId` rows, matches `^<escapedPrefix>(\d+)$` on `row[key]` strings, and returns `<prefix><max(start - 1, maxSeen) + 1>`. Sequences are **per-tenant**. |

Sequence prefixes & starting floors used by workflows:
- `registerPatient` → `mrn` with prefix `MRN-<UTC year>-`, `start = 1001` (e.g. `MRN-2026-1001`).
- `createVisit` → `visitNumber` with prefix `VIS-`, `start = 5000`.
- `createInvoice` → `invoiceNumber` with prefix `INV-<UTC year>-`, `start = 2100`.
- `submitClaim` → `claimNumber` with prefix `CLM-<UTC year>-`, `start = 800`.
- `createPurchaseOrder` → `poNumber` with prefix `PO-<UTC year>-`, `start = 3100`.

### Action Dispatch Pipeline (`executeAction`)

`service/index.ts` re-exports `{ adapter, executeAction, getSnapshot, isActionType, actionSchema }` (plus types and snapshot helpers). `executeAction(input: unknown, context: ActionContext)` runs in strict order:

1. **Context presence check:** if `!context?.orgId || !context?.role`, returns `{ ok: false, code: "UNAUTHORIZED", message: "Authentication and hospital context are required.", snapshot: await getSnapshot(DEFAULT_ORG.id, "CASHIER") }`.
2. **Zod validation (`actionSchema.safeParse(input)`):** `z.discriminatedUnion("type", [...18 schemas])`. Failure returns `{ ok: false, code: "INVALID_INPUT", message: firstIssueMessage, snapshot: await scopedSnapshot() }`. `z.coerce.number()` on numeric fields (`delta`, `amountCents`, `totalCents`) coerces numeric strings.
3. **`canPerformAction(context.role, action.type)`:** failure returns `{ ok: false, code: "FORBIDDEN", message: 'Your role (<Role Label>) is not permitted to perform "<Permission Label>".', snapshot }`.
4. **Radiologist order creation restriction:** `create_order` with `context.role === "RADIOLOGIST"` and `action.orderType.toUpperCase() !== "RADIOLOGY"` returns `code: "FORBIDDEN"`, `message: "Radiologists may only create RADIOLOGY orders."`, and `snapshot`.
5. **Domain dispatch (`try { switch (action.type) ... } catch`)**: runs the matching domain service function with `{ orgId, actor, role }`. Any thrown `Error` is caught and returned as `{ ok: false, code: "ACTION_FAILED", message: error.message, snapshot: await scopedSnapshot() }`.
6. **Event persistence & broadcast (`recordEvent(event)`):** only on domain success. Inserts a `RealtimeEvent` row via `adapter.insert("RealtimeEvent", { orgId, domain, module, action, entityType, entityId, summary, actor, createdAt })` **and then** calls `emitRealtimeEvent(saved)`. Returns `{ ok: true, message: savedEvent.summary, event: savedEvent, snapshot: await scopedSnapshot() }`.
7. **HTTP status mapping in `app/api/actions/route.ts`:** `200` when `result.ok`; `403` when `result.code` is `"FORBIDDEN"` or `"UNAUTHORIZED"`; `400` for `INVALID_INPUT` and `ACTION_FAILED`; response header `Cache-Control: no-store`. Pre-dispatch checks return `401` (unauthenticated via `requireApiViewer`), `400` invalid JSON body (`{ ok: false, message: "Invalid JSON payload" }`, no `code`), and `400 NO_TENANT_CONTEXT` when `!viewer.activeOrgId` (none of these three include `snapshot`).

> **Event persistence vs broadcast:** `recordPlatformEvent` (`lib/data/provisioning.ts`) inserts `RealtimeEvent` audit rows directly via `adapter.insert` **without** broadcasting on `realtimeBus` — clients pick them up on next `refresh()` / page refresh. Only `executeAction` → `recordEvent` (and explicit `emitRealtimeEvent` callers) push live `event` frames. Auth and platform services additionally emit ephemeral `control` messages (`tenant_created`, `tenant_updated`, `access_changed`, `session_revoked` on password reset, `user_updated`) to trigger immediate client `syncViewer()` / `refresh()` / `router.refresh()` behavior.

### Complete Action Reference (All 18 Types)

Roles listed below derive directly from `ROLE_PERMISSIONS` (every role with the mapped permission passes `canPerformAction`). Domain-specific checks (`assertOrgEntity`, `canResultOrderType`, Radiologist restriction) apply in addition.

| `type` | Zod fields (`type` omitted) | Permission (`ACTION_PERMISSION`) | Roles allowed by `ACTION_PERMISSION` | Domain fn (file) & FK / domain checks | Writes & event (`domain` / `module` / `action`) |
| --- | --- | --- | --- | --- | --- |
| `register_patient` | `firstName` (1–80), `lastName` (1–80), `gender` (1–10), `phone` (5–40); opt `dateOfBirth`, `insuranceProvider`, `bloodGroup` | `patients:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `registerPatient` (`patient-administration.ts`); `requireTenantOrg`; per-org MRN `MRN-<yr>-` from 1001; `insuranceProvider` default `"Self-Pay"`, `email: null`, `status: "ACTIVE"` | Insert `Patient`; `patient` / `patient-profile` / `REGISTER_PATIENT` |
| `update_patient` | `patientId`; opt `firstName` (≤80, domain 1–80), `lastName` (≤80, domain 1–80), `gender` (≤10, domain 1–10), `phone` (≤40, domain 5–40), `email` (≤120, valid email or `""`), `dateOfBirth` (≤40, ISO or `""`), `insuranceProvider` (≤120), `bloodGroup` (≤20) | `patients:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `updatePatient` (`patient-administration.ts`); `assertOrgEntity("Patient")` (same hospital); domain validates trimmed lengths/email/DOB; patches only supplied fields (`""` clears nullable email/DOB/payer/blood group) | Patch `Patient`; `patient` / `patient-profile` / `UPDATE_PATIENT` |
| `create_visit` | `patientId`, `visitType`, `department`; opt `chiefComplaint` (≤300), `triageLevel` | `visits:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `createVisit`; `assertOrgEntity("Patient")`; `status` = `"TRIAGE"` if `triageLevel` provided else `"REGISTERED"`; `visitNumber` `VIS-` from 5000 | Insert `Visit` (`arrivedAt` now); `patient` / `registration` / `CREATE_VISIT` |
| `update_visit_status` | `visitId`, `status` | `visits:status` | Super Admin, Hospital Admin, Doctor, Nurse | `updateVisitStatus` (`clinical.ts`); `assertOrgEntity("Visit")`; sets `dischargedAt` to now if `status === "DISCHARGED"` else `null` | Patch `Visit.status`/`dischargedAt`; `clinical` / `emergency` (when visit `visitType` is `EMERGENCY` or `CRITICAL`) or `outpatient` / `UPDATE_VISIT_STATUS` |
| `assign_bed` | `bedId`, `patientId`; opt `visitId` | `beds:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `assignBed`; `assertOrgEntity` on `Bed`, `Patient`, and `Visit` (if `visitId`); sets `status: "OCCUPIED"` | Patch `Bed` (`patientId`, `visitId ?? null`, `updatedAt`); `patient` / `bed-management` / `ASSIGN_BED` |
| `release_bed` | `bedId` | `beds:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `releaseBed`; `assertOrgEntity("Bed")` | Patch `Bed` (`status: "AVAILABLE"`, `patientId: null`, `visitId: null`, `updatedAt`); `patient` / `bed-management` / `RELEASE_BED` |
| `book_appointment` | `department` (1–120), `scheduledAt`; opt `patientId`, `patientName` (≤120), `phone` (≤40), `channel` (≤30, default `"ONLINE"`), `notes` (≤500) | `appointments:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `bookAppointment`; when `patientId` given `assertOrgEntity("Patient")` enforces same-hospital existence and canonical `patientName`/`phone`/`patientId` are stored (full-page booking at `/modules/patient/online-registration/new` always sends `patientId`); legacy `patientName`+`phone` still supported and auto-links a unique same-org phone match; `status: "BOOKED"` | Insert `Appointment`; `patient` / `online-registration` / `BOOK_APPOINTMENT` |
| `confirm_appointment` | `appointmentId` | `appointments:write` | Super Admin, Hospital Admin, Doctor, Nurse, Receptionist | `confirmAppointment`; `assertOrgEntity("Appointment")` | Patch `Appointment.status = "CONFIRMED"`; `patient` / `online-registration` / `CONFIRM_APPOINTMENT` |
| `create_order` | `patientId`, `visitId`, `orderType`, `name`, `orderedBy`; opt `priority` | `orders:create` | Super Admin, Hospital Admin, Doctor, Radiologist *(Radiologist: `orderType` must be `RADIOLOGY`)* | `createOrder`; `assertOrgEntity` `Patient` + `Visit`; `orderType` uppercased; `priority` default `"ROUTINE"`; `status: "ORDERED"`; `orderedBy: ctx.actor \|\| input.orderedBy` | Insert `ClinicalOrder`; `clinical` / `ris-integration` (RADIOLOGY), `pharmacy` (PHARMACY), else `diagnostic-support` / `CREATE_ORDER` |
| `result_order` | `orderId`, `result` | `orders:result` | Super Admin, Hospital Admin, Pharmacist, Lab Technician, Radiologist *(narrowed by `canResultOrderType`)* | `resultOrder`; `assertOrgEntity("ClinicalOrder")`; **`canResultOrderType`**: admins → any; `LAB_TECHNICIAN` → `LAB`; `RADIOLOGIST` → `RADIOLOGY`; `PHARMACIST` → `PHARMACY`; all other roles → `false` (throws inside domain → `400 ACTION_FAILED`) | Patch `ClinicalOrder` (`status: "RESULTED"`, `result`); event `actor` is `ctx.actor` for pharmacist, else `<actor> (RIS)` / `<actor> (LIS)`; `clinical` / `ris-integration`/`pharmacy`/`diagnostic-support` / `RESULT_ORDER` |
| `add_emr_note` | `patientId`, `visitId`, `author`, `recordType`, `diagnosis`; opt `treatmentPlan`, `vitals` | `emr:write` | Super Admin, Hospital Admin, Doctor, Nurse | `addEmrNote`; `assertOrgEntity` `Patient` + `Visit`; `author: ctx.actor \|\| input.author` | Insert `ClinicalRecord` (`recordedAt` now); `clinical` / `electronic-medical-record` / `ADD_EMR_NOTE` |
| `adjust_inventory` | `itemId`, `delta` (`z.coerce.number().int().min(-10000).max(10000)`); opt `reason` (≤120) | `inventory:write` | Super Admin, Hospital Admin, Pharmacist | `adjustInventory`; `assertOrgEntity("InventoryItem")`; new quantity = `Math.max(0, current.quantity + delta)` (clamped at 0, does not throw on over-dispense) | Patch `InventoryItem.quantity`; `patient` / `warehouse-inventory` (if `delta > 0`) or `pharmacy` (`delta <= 0`) / `ADJUST_INVENTORY` |
| `create_invoice` | `patientId`, `tariffId`; opt `visitId`, `payer` | `billing:write` | Super Admin, Hospital Admin, Cashier, Accountant | `createInvoice` (`commercial.ts`); `assertOrgEntity` `Tariff` + `Patient` (+ `Visit` if `visitId`); `totalCents = tariff.priceCents`, `paidCents: 0`, `payer` default `"SELF"`, `status: "ISSUED"` (schema default), `invoiceNumber` `INV-<yr>-` from 2100 | Insert `Invoice` + one `InvoiceLine` (`quantity: 1`, `description: tariff.name`, `unitPriceCents`/`totalCents` from tariff); `commercial` / `cashier-patient-billing` / `CREATE_INVOICE` |
| `record_payment` | `invoiceId`, `amountCents` (`int`, `positive()`) | `billing:write` | Super Admin, Hospital Admin, Cashier, Accountant | `recordPayment`; `assertOrgEntity("Invoice")`; `paidCents = Math.min(invoice.totalCents, current.paidCents + amountCents)` (caps at total); `status` = `"PAID"` if `paidCents >= totalCents` else `"PARTIAL"` | Patch `Invoice.paidCents`/`status`; `commercial` / `cashier-patient-billing` / `RECORD_PAYMENT` |
| `submit_claim` | `invoiceId`, `insurer` | `claims:write` | Super Admin, Hospital Admin, Accountant | `submitClaim`; `assertOrgEntity("Invoice")`; `amountCents = Math.max(0, invoice.totalCents - invoice.paidCents)`; `status: "SUBMITTED"`; `claimNumber` `CLM-<yr>-` from 800 | Insert `Claim`; `commercial` / `claim` / `SUBMIT_CLAIM` |
| `create_purchase_order` | `supplierId`, `totalCents` (`int`, `positive()`) | `procurement:write` | Super Admin, Hospital Admin, Pharmacist, Accountant | `createPurchaseOrder`; `assertOrgEntity("Supplier")`; `status: "DRAFT"`; `poNumber` `PO-<yr>-` from 3100 | Insert `PurchaseOrder`; `commercial` / `purchasing` / `CREATE_PURCHASE_ORDER` |
| `update_setting` | `key`, `value` (≤300) | `settings:manage` | Super Admin, Hospital Admin | `updateSetting` (`it-core.ts`); upserts `ConfigSetting` matching `key` **and** `orgId` (`category: "GENERAL"` on create) | Insert or patch `ConfigSetting`; `it-core` / `configuration` / `UPDATE_SETTING` |
| `sync_integration` | `integrationId` | `integrations:manage` | Super Admin, Hospital Admin, Lab Technician, Radiologist, Accountant | `syncIntegration`; `assertOrgEntity("Integration")`; sets `status: "CONNECTED"`, `lastSyncAt` now | Patch `Integration`; `it-core` / `lis-integration` (`LIS`), `ris-integration` (`RIS`), `financial-integration` (`FINANCIAL`), else `dev-ops` / `SYNC_INTEGRATION` |

**Unwired service helper:** `createCrmLead` exists in `service/domains/patient-administration.ts` (inserts `CrmLead` with `stage: "NEW"`, `owner: ctx.actor`) but is **not** one of the 18 `actionSchema` types and has no route caller today. Adding it as an action requires a Zod branch, `ActionType` entry, `ACTION_PERMISSION` entry, and a `case` in `executeAction`.

### Known Domain Simplifications (Current Behavior)

The domain services perform simple, predictable state updates rather than full hospital state-machine enforcement:

- `update_visit_status` accepts any non-empty `status` string and only sets/clears `dischargedAt` based on `"DISCHARGED"`.
- `assign_bed` does not reject an already-`OCCUPIED` bed or a patient with another active bed — it sets `patientId`/`visitId` and `status: "OCCUPIED"`.
- `adjust_inventory` clamps stock at `0` (`Math.max(0, quantity + delta)`) instead of rejecting negative adjustments larger than on-hand stock.
- `result_order` does not check prior `status` — re-resulting an order overwrites `result` and keeps `status: "RESULTED"`.
- `create_invoice` creates a single-line invoice priced directly from `Tariff.priceCents`; `submit_claim` sets `amountCents` to the invoice's unpaid balance (`totalCents - paidCents`).
- `nextSequence` computes `max + 1` from a read of current rows. Concurrent inserts in separate Node processes can race for the same next number; compound unique constraints (e.g. `@@unique([orgId, mrn])`, `@@unique([orgId, invoiceNumber])`) reject duplicates in PostgreSQL rather than allowing colliding codes.

---

## 9. Seeding, Provisioning, and Bootstrap

### Seed Dataset (`lib/data/seed-data.ts`)

`buildSeedState(organization = DEFAULT_ORG, options: { includeDemoData?: boolean } = {})` builds a `LifecareState` for one organization.

- **`DEFAULT_ORG`:** `{ id: "org_ksatria_01", code: "KSH-LAGOS", name: "Ksatria Lifecare Hospital & Health System", type: "HEALTH_SYSTEM", plan: "ENTERPRISE", maxStaff: 500, subscriptionStatus: "ACTIVE", status: "ACTIVE", autoApproveStaff: true, ... }`.
- **ID namespacing:** when `orgId === DEFAULT_ORG.id`, row IDs have no random prefix; for other organizations, `prefix = crypto.randomUUID().replace(/-/g, "").slice(0, 10)_` is inserted into `rowId` so generated seed IDs never collide with default-org IDs.
- **Master/reference rows (always generated, even when `includeDemoData: false`):**
  - `Department` (from `departments` list)
  - `Bed` (32 beds; `occupied` flag is forced false when `includeDemoData` is false, so all beds start `AVAILABLE`)
  - `InventoryItem` (catalog SKUs), `Tariff` (price catalog), `Supplier`, `Integration`, `ConfigSetting`
- **Demo rows (`includeDemoData: true` only):** `StaffUser` (directory entries), `Patient` (24), `Visit` (28), `Appointment` (14), `CrmLead` (9), `ClinicalRecord` (12), `ClinicalOrder` (16), `Invoice` (18, plus `InvoiceLine` per invoice), `Claim` (8), `PurchaseOrder` (8), and sample `RealtimeEvent` entries.
  - When `includeDemoData: false`, `StaffUser` is `[]` and all transactional/patient tables above are `[]`.
  - `provisionTenantData` computes `includeStaff = options.includeStaff ?? includeDemo` and skips `StaffUser` insertion when `includeStaff` is `false`.

### `provisionTenantData(orgInput, options)` (`lib/data/provisioning.ts`)

Options: `{ includeDemoData?: boolean (default true), includeStaff?: boolean (default includeDemoData) }`.

1. Normalizes `org` and builds `seed = buildSeedState(org, { includeDemoData: includeDemo })` and reads `current = await adapter.getState()`.
2. Iterates **`INSERT_ORDER`** (19 child tables in FK-safe dependency order — `Department`, `StaffUser`, `Patient`, `Visit`, `Bed`, `Appointment`, `CrmLead`, `ClinicalRecord`, `ClinicalOrder`, `InventoryItem`, `Tariff`, `Invoice`, `InvoiceLine`, `Claim`, `Supplier`, `PurchaseOrder`, `Integration`, `ConfigSetting`, `RealtimeEvent`). `Organization` itself is **not** in `INSERT_ORDER` — the caller inserts the `Organization` row first.
3. **Idempotency per table:** if `current[table]` already contains rows with `r.orgId === org.id`, it **skips inserting** that table and records an identity map `id → id` so child FK remaps still resolve to the existing rows.
4. **Fresh inserts:** for each row, copies the template (`{ ...row }`), deletes `id` and `orgId` from the copy, remaps foreign keys listed in **`FK_MAP`** via `idMaps.get(targetTable)` (`Visit.patientId → Patient`; `Bed.patientId/visitId`; `Appointment.patientId`; `ClinicalRecord.patientId/visitId`; `ClinicalOrder.patientId/visitId`; `Invoice.patientId/visitId`; `InvoiceLine.invoiceId → Invoice`; `Claim.invoiceId → Invoice`; `PurchaseOrder.supplierId → Supplier`), remaps `RealtimeEvent.entityId` via `globalMap`, and inserts in **chunks of 8 concurrent inserts** (`Promise.all` over 8-row slices) as `{ ...copy, orgId: org.id }` via `adapter.insert(table, ...)`. Returned `created.id` values populate the per-table `oldId → newId` map.
   - Setting `orgId: org.id` explicitly on insert is essential: every provisioned row is stamped with the target tenant ID (satisfying Postgres `orgId String` non-null columns and the `r.orgId === org.id` tenant filters in `getSnapshot`), and subsequent bootstrap runs see `orgRows.length > 0` / `deptCount > 0` so they skip re-inserting instead of duplicating rows.

> `FK_MAP` applies **only** to provisioning-time cloning of seed templates. Runtime domain actions do not use `FK_MAP`; they validate references at call time with `assertOrgEntity`.

### Tenant Provisioning Entry Points

| Flow | Caller | What is provisioned |
| --- | --- | --- |
| Hospital self-signup (`verifySignupCode` with `payload.kind === "HOSPITAL"`) | `service/auth/index.ts` | `plan = getPlan(payload.plan)` (`PROFESSIONAL` fallback), `code` via `suggestOrgCode` + `generateUniqueOrgCode`, `subscriptionStatus: "TRIAL"`, 14-day `subscriptionEndsAt` (`now + 14 days`), `maxStaff: plan.maxStaff`, `autoApproveStaff: true`. Calls `provisionTenantData(org, { includeDemoData: false, includeStaff: false })` (**clean master data only, no demo patients**). Creates `HOSPITAL_ADMIN` `AuthUser` with `status: "ACTIVE"` and `emailVerifiedAt`/`phoneVerifiedAt`/`lastLoginAt` stamped. Calls `mirrorStaffUser`, records `TENANT_CREATED` + security `recordPlatformEvent` audit rows, emits `tenant_created` and `tenant_updated` control messages, and calls `establishSession(user)` |
| Staff self-signup (`verifySignupCode` with `payload.kind === "STAFF"`) | `service/auth/index.ts` | Looks up hospital by join `code`; creates `AuthUser` with `role` from `SELF_SIGNUP_ROLES` and `status = org.autoApproveStaff ? "ACTIVE" : "PENDING"`. Calls `mirrorStaffUser(user)` and records audit event. `ACTIVE` staff get a session immediately; `PENDING` staff do not (login returns `403 PENDING_APPROVAL` until a Hospital Admin approves) |
| Admin creates tenant (`POST /api/platform/tenants`, `createTenantByOwner`) | `service/platform/index.ts` | Inserts `Organization` with `plan` (`getPlan` defaults `maxStaff` unless overridden) and `autoApproveStaff ?? true`, calls `provisionTenantData(org, { includeDemoData: input.includeDemoData ?? false, includeStaff: false })`, optionally creates an `adminEmail`/`adminName` `HOSPITAL_ADMIN` `AuthUser` with temporary password (returned as `temporaryPassword` only when `NODE_ENV !== "production"`), calls `mirrorStaffUser`, records audit event and emits control messages |
| Demo hospital bootstrap (`runBootstrap`) | `lib/data/provisioning.ts` | Ensures `DEFAULT_ORG` (`KSH-LAGOS`), `MEDIPRIME_ORG` (`MPH-ABUJA`), `STMARY_ORG` (`SMH-PHC`) exist (matched by `id` or case-insensitive `code`); for each with **zero `Department` rows having `d.orgId === org.id`**, calls `provisionTenantData(org, { includeDemoData: true, includeStaff: true })` |

### `mirrorStaffUser(user)` and `recordPlatformEvent`

- **`mirrorStaffUser(user: AuthUserRecord): Promise<string | null>`:** returns `null` immediately for `!user.orgId || user.role === "SUPER_ADMIN"`. Finds an existing `StaffUser` by case-insensitive email or by `user.staffUserId`; updates `name`, `role`, `department`, `status`, `lastSeenAt` if changed (or inserts a new `StaffUser` with `orgId: user.orgId`, lowercase `email`), links `user.staffUserId` via `authStore.updateUser` if not already set, and returns the `StaffUser.id`.
  - **`StaffUser` vs `AuthUser`:** `StaffUser` is the HIS staff directory row (`email @unique` in Prisma), while `AuthUser` is the login credential row. Role/status changes via user management update `AuthUser`, re-mirror to `StaffUser`, record a `recordPlatformEvent` audit row, and emit `access_changed` / `user_updated` control messages.

### `runBootstrap` & `ensurePlatformBootstrap()`

`ensurePlatformBootstrap()` memoizes `runBootstrap()` in `globalThis.__lifecareBootstrapPromise` (resetting to `undefined` on rejection so a failed attempt can retry). It runs once per server process and is invoked from `getSnapshot`, `resolveViewerByToken`, and auth entry points (login, signup, Google login, etc.).

`runBootstrap()` steps:
1. **Demo hospital `Organization` rows (all environments, including production):** ensures `KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC` exist; records `TENANT_SEEDED` via `recordPlatformEvent` for newly created orgs.
2. **Demo domain data (all environments):** any of those 3 orgs with 0 `Department` rows matching `org.id` gets full demo provisioning (`includeDemoData: true, includeStaff: true`).
   - Demo orgs quick facts: `KSH-LAGOS` (`ENTERPRISE`, `maxStaff` 500, `autoApproveStaff: true`), `MPH-ABUJA` (MediPrime Specialist Hospital, `id: "org_mediprime_02"`, `PROFESSIONAL`, `maxStaff` 100, `autoApproveStaff: true`), `SMH-PHC` (St. Mary General & Maternity Hospital, `id: "org_stmary_03"`, `STARTER`, `subscriptionStatus: "TRIAL"`, `maxStaff` 30, `autoApproveStaff: false` — no seeded login accounts).
3. **Super Admin `AuthUser`:** email from `SUPER_ADMIN_EMAIL` (default `superadmin@lifecare.health`), created if not present with `orgId: null`, `role: "SUPER_ADMIN"`, `status: "ACTIVE"`, pre-stamped `emailVerifiedAt`/`phoneVerifiedAt`, phone `SUPER_ADMIN_PHONE` (default `+2348000000001`). Password = `SUPER_ADMIN_PASSWORD` if set; otherwise `"SuperAdmin@2026"` in non-prod, or a generated random temporary password (`generateTemporaryPassword()`) in production that is **printed once to server console** (`[lifecare-bootstrap]`).
4. **12 demo `AuthUser` accounts:** only when `!isProd || process.env.DEMO_ACCOUNTS_ENABLED === "true"`. Uses `DEMO_ADMIN_PASSWORD` (default `Hospital@2026`) for the two hospital admins and `DEMO_ACCOUNT_PASSWORD` (default `Demo@2026`) for the other 10 staff. Checks `phoneTaken` and falls back to `""` phone if taken; calls `mirrorStaffUser(created)` for each new user. (`DEMO_ACCOUNTS_ENABLED` gates **only** these 12 login accounts, **not** the 3 demo hospitals.)
5. **Staff mirror backfill:** for every `AuthUser` that is not `SUPER_ADMIN` and has no `staffUserId`, calls `mirrorStaffUser(user)` (runs for existing users regardless of `DEMO_ACCOUNTS_ENABLED`).

`scripts/seed.ts` (`pnpm db:seed`) additionally:
- Throws if `DATABASE_URL` is unset.
- Uses a fresh `PrismaAdapter()`; if `Organization` has 0 rows, inserts `DEFAULT_ORG` (minus `id`).
- Calls `provisionTenantData(seed.Organization[0], { includeDemoData: true, includeStaff: true })`, then `ensurePlatformBootstrap()`, then `await db.close()`.

---

## 10. Real-Time Architecture

### Message Model (`lib/realtime/event-bus.ts`)

`realtimeBus` is a `RealtimeBus` singleton on `globalThis.__lifecareBus`. It emits `RealtimeMessage`:

| Message `type` | Payload shape | Origin & persistence |
| --- | --- | --- |
| `"event"` | `{ type: "event", event: RealtimeEvent }` | Emitted by `emitRealtimeEvent(event)`. Domain action events are **persisted** to `RealtimeEvent` first (in `recordEvent`). |
| `"control"` | `{ type: "control", control: RealtimeControl }` | Emitted by `emitControlMessage({ action, orgId?, userId?, actor?, message? })` with fresh `id` (`crypto.randomUUID()`) and `at` ISO timestamp. **Ephemeral — never written to `RealtimeEvent`.** |
| `"hello"` | `{ type: "hello", mode: "postgres" \| "demo", at: string }` | Sent immediately on SSE connect (with `adapter.mode`), and broadcast internally when a `pg` LISTEN connection is established. |
| `"heartbeat"` | `{ type: "heartbeat", at: string }` | Sent by the SSE route every **15 seconds** after passing `resolveViewerByToken(token)`. |

`RealtimeControlAction` is one of: `tenant_created`, `tenant_updated`, `access_changed`, `session_revoked`, `user_updated`.

### Local Bus + PostgreSQL `LISTEN/NOTIFY` Fanout

- **In-process delivery:** `realtimeBus.subscribe(listener)` adds a callback to `Set<Listener>` and returns an unsubscribe function. `broadcast` wraps each listener call in `try/catch` (removing throwing listeners).
- **Deduplication:** for `event` and `control` messages, `broadcast` tracks a `seen` key (`message.event.id` or `ctrl:${message.control.id}`) in a `Set` capped at **2000** entries (oldest inserted entry evicted when size exceeds 2000). This prevents an instance that publishes to Postgres from processing its own `pg_notify` echo twice.
- **Publishing to Postgres:** when `source === "local"`, message type is `event` or `control`, and `process.env.DATABASE_URL` is set, `publishToPostgres` runs `SELECT pg_notify($1, $2)` with `$1 = "lifecare_events"` (`REALTIME_CHANNEL`) and `$2 = JSON.stringify({ __lifecare: true, message })` over a dedicated lazy-connected publisher `Client` (`pg`). Publisher errors null out `publisherClient` so the next publish reconnects; local delivery already happened regardless (graceful degradation to single-instance realtime).
- **Listening on Postgres:** when the first listener subscribes and `DATABASE_URL` is set, `ensurePostgresListener()` connects a dedicated `pg.Client` and executes `LISTEN lifecare_events`:
  - On success: sets `connectionMode = "postgres"`, resets `retryDelay = 1_000`, broadcasts `{ type: "hello", mode: "postgres" }` (with `source: "postgres"`, so it is not re-published).
  - Incoming `notification` payloads on `lifecare_events`: parsed as JSON; if `{ __lifecare: true, message }`, broadcasts `parsed.message` with `source: "postgres"` (so it fans out to local SSE clients without re-publishing). Also accepts a bare legacy `RealtimeEvent` payload (wraps in `{ type: "event", event }`). Malformed JSON is ignored.
  - **Reconnect & backoff:** on `error` or `end` of the listener client (or initial connect failure), sets `listenerClient = null`, `connectionMode = "demo"`, and schedules `ensurePostgresListener()` with exponential backoff starting at **1s**, doubling up to **30s max** (`retryTimer.unref?.()` so pending retries never block process exit). Retries are skipped if `listeners.size === 0` or a retry is already scheduled. When all SSE clients unsubscribe, the Postgres `Client` is kept alive for future subscribers.

### SSE Endpoint (`GET /api/realtime/stream`, `app/api/realtime/stream/route.ts`)

- `await connection()`, reads `lifecare_session` from `await cookies()`, calls `resolveViewerByToken(token)`. Returns `401` JSON `{ ok: false, message: "Authentication required." }` if invalid.
- Resolves `initialViewer` **once per connection** and evaluates `shouldDeliver(message, initialViewer)` for every bus broadcast.
- Response headers: `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no` (important behind nginx reverse proxies).
- Frame format: each message is written as `data: <JSON.stringify(message)>\n\n` (default SSE `message` event, consumed by `EventSource.onmessage` — no named `event:` field).
- **15-second heartbeat + liveness re-check:** every 15s, calls `resolveViewerByToken(token)`:
  - If `null` (session revoked/expired, user suspended, or tenant suspended): sends a synthetic `control` `{ action: "session_revoked", userId: initialViewer.userId, message: "Your session is no longer active. Please sign in again." }` directly to that stream and calls `cleanup()` **50 ms** later (closing controller, clearing interval, unsubscribing from bus).
  - Otherwise sends `{ type: "heartbeat", at }`.
- `request.signal.addEventListener("abort", cleanup)` and `ReadableStream.cancel()` both clean up the subscription. Initial send upon `start` is `{ type: "hello", mode: adapter.mode, at }`.

#### Exact `shouldDeliver(message, viewer)` Rules

| Message kind | Delivered to `viewer` iff… |
| --- | --- |
| `hello` / `heartbeat` | Always `true` |
| `event` — Super Admin | `!viewer.activeOrgId` (Platform Overview sees **all** hospital events) **OR** `event.orgId === viewer.activeOrgId` **OR** `event.orgId === "platform"` |
| `event` — non–Super Admin | `event.orgId === viewer.orgId` |
| `control` `tenant_created` | `viewer.isSuperAdmin` only |
| `control` `tenant_updated` | `viewer.isSuperAdmin` **OR** (`c.orgId` truthy and `c.orgId === viewer.orgId`) |
| `control` `session_revoked` | If `c.userId`: `c.userId === viewer.userId`. Else if `c.orgId`: `c.orgId === viewer.orgId \|\| viewer.isSuperAdmin`. Else `false`. |
| `control` `access_changed` / `user_updated` | `(c.userId && c.userId === viewer.userId)` **OR** `viewer.isSuperAdmin` **OR** (`c.orgId && c.orgId === viewer.orgId && viewer.role === "HOSPITAL_ADMIN"`) |
| Any other control action / unknown type | `false` |

`initialViewer` is captured when the stream opens. `LiveProvider`'s `EventSource` effect lists `viewer.activeOrgId` in its dependency array, so after a tenant switch updates `viewer.activeOrgId`, React tears down the old `EventSource` and opens a fresh stream that resolves `initialViewer` with the new `activeOrgId` cookie value.

### Client Consumption (`component/shared/live-provider.tsx`)

`LiveProvider` wraps the authenticated shell inside `ScopedShell` and exposes `useLifecare()` (`{ viewer, setViewer, snapshot, status, lastEvent, busy, toast, showToast, clearToast, runAction, refresh, switchTenant }`).

- **Initial props sync:** uses React's render-phase adjustment pattern (`if (prevViewerProp !== initialViewer) { setPrevViewerProp(initialViewer); setViewer(initialViewer); }`, same for `snapshot`) — **no `useEffect` setState sync**, complying with ESLint `react-hooks/set-state-in-effect`. `viewerRef` is updated inside `useEffect` (never during render), complying with `react-hooks/refs`.
- **`runAction(payload)`:** POSTs `/api/actions`, sets `busy`, on `401` calls `forceLogout(...)` → `/login?reason=session_revoked&message=...`; applies `result.snapshot` directly to `snapshot` state if present (fallback `refresh()`), sets `lastEvent` if `result.event`. Returns `ActionResult` so forms can show error/success toasts.
- **`EventSource` handling (`/api/realtime/stream`):**
  - `onopen` and `hello` → `status = "live"` and `refresh()` (`GET /api/state` — re-runs server-side `getSnapshot` with current viewer scope; `401` triggers `forceLogout`).
  - `heartbeat` → ignored (keep-alive only).
  - `event` → `status = "live"`, updates `lastEvent`, prepends event into `snapshot.events` (dedup by `id`, cap 40) if `event.orgId === currentViewer.activeOrgId || currentViewer.isSuperAdmin`, then schedules a **120 ms debounced** `refresh()` (`clearTimeout` on subsequent rapid events) to pull updated tables/KPIs.
  - `control`:
    - `session_revoked` → checks `c.userId` (ignored if targeted at another user and viewer is not Super Admin), then re-checks `/api/auth/me`; if `401` forces logout, else if `c.userId === currentViewer.userId` calls `syncViewer()`.
    - `access_changed` → if `c.userId === currentViewer.userId`, calls `syncViewer()` (`GET /api/auth/me`), `refresh()`, `router.refresh()`, and shows toast (`"Your role/permissions were updated live."` default); else if `c.orgId === currentViewer.orgId` (or Super Admin) runs `router.refresh()`.
    - `tenant_updated` → `syncViewer()`, `refresh()`, `router.refresh()` for Super Admin or matching org; if message contains `"suspend"` and `c.orgId === currentViewer.orgId`, calls `forceLogout`.
    - `tenant_created` / `user_updated` → `router.refresh()` (plus `refresh()` for `user_updated` when `c.orgId === currentViewer.orgId`).
  - `onerror` → status transitions `live → reconnecting` (or `offline`); browser `EventSource` handles automatic reconnection, and the effect cleanup closes `source` on unmount or `viewer.activeOrgId` change.
- **`switchTenant(orgId)`:** `POST /api/auth/switch-tenant` (`{ orgId }`, where `orgId` is `Organization.id` or `null`), then `syncViewer()` + `refresh()` + `router.refresh()` + toast.

---

## 11. Authentication and Code Delivery Flows

Full HTTP request/response tables live in [README.md](./README.md#api-reference); this section summarizes the service internals in `service/auth/index.ts`.

- **Password hashing:** Node `crypto.scrypt` with `N = 16384, r = 8, p = 1` and random salt; verification uses timing-safe hex comparison. `verifyDummyPassword` runs an equivalent scrypt derivation when an identifier does not exist to reduce timing-based account enumeration.
- **Verification codes (`CodePurpose = "SIGNUP" | "PASSWORD_RESET" | "LOGIN_OTP"`):** 6-digit codes hashed with **HMAC-SHA256** keyed by `AUTH_SECRET` (fallbacks documented in README/SECURITY). `VerificationCode` stores `codeHash`, `subject`, `purpose`, `targetEmail`, `targetPhone`, `payload`, `attempts` (`0`), `maxAttempts` (`5`), `expiresAt` (**10 minutes**), `consumedAt`. State is tracked via columns (there is no `status` column on `VerificationCode`).
  - **Verification & consumption (`consumeOrThrow` → `authStore.consumeCode`):** `consumeOrThrow` strips whitespace and checks `/^\d{6}$/` (else `400 INVALID_CODE_FORMAT`), loads `getLatestCode(subject, purpose)` (missing → `400 CODE_NOT_FOUND`), and calls `authStore.consumeCode(latest.id, hashVerificationCode(code))` under the store mutex. `consumeCode` checks in order: row missing → `NOT_FOUND`; `attempts >= maxAttempts` → `LOCKED`; `consumedAt` set → `CONSUMED`; past `expiresAt` → `EXPIRED`; HMAC mismatch → increments `attempts` and returns `INVALID` with `attemptsRemaining`; match → sets `consumedAt` (also increments `attempts`) and returns `OK`. `consumeOrThrow` maps `OK` → the verified code record, `NOT_FOUND` → `400 CODE_NOT_FOUND`, `CONSUMED` → `400 CODE_USED`, `EXPIRED` → `400 CODE_EXPIRED`, `LOCKED` → `429 CODE_LOCKED`, and `INVALID` → `400 CODE_INVALID` (message reports `attemptsRemaining` while > 0, and `"Too many incorrect attempts. Please request a new code."` on the 5th wrong try — `429 CODE_LOCKED` is returned from the next submission onward once `attempts >= maxAttempts`, checked before expiry/consumption).
  - **Latest-code semantics:** `getLatestCode` selects the newest `VerificationCode` for `(subject, purpose)`, so requesting a newer code supersedes older ones.
  - **Cooldowns:** **60-second** resend cooldown (`429 RESEND_COOLDOWN`) on `login-code` request and `resend-code`. `forgot-password` issues codes directly without that cooldown (it adds ~250 ms delay on unknown/suspended identifiers to reduce enumeration; apply perimeter rate limiting in production).
- **Signup without pre-creating users:** `signup` validates input (hospital mode or staff mode; phone required and validated via `isValidPhone`; email format via `isValidEmail`; password strength; duplicate email/phone; org code valid and accessible; staff `maxStaff` cap → `403 STAFF_LIMIT_REACHED`), hashes the password, and stores the full pending signup JSON in `VerificationCode.payload`. **`AuthUser` is created only inside `verifySignupCode` after code verification succeeds:**
  - Hospital mode: creates `Organization` + master-only provisioning + `HOSPITAL_ADMIN` `AuthUser` (`ACTIVE`) + session + `StaffUser` mirror (details in section 9).
  - Staff mode: creates staff `AuthUser` with `status = org.autoApproveStaff ? "ACTIVE" : "PENDING"`. Self-signup staff roles are limited to `SELF_SIGNUP_ROLES` (`lib/auth/roles.ts` — never admin roles).
  - Delivery report returns which channels succeeded (`DeliveryReport` — email via `lib/mail/mailer.ts` nodemailer, SMS via `lib/sms/sms.ts` Africa's Talking / Twilio / Termii / console). Without provider credentials, messages are simulated to server console and non-production responses include `devCode`.
- **Login methods:**
  - Password login (`login`): `{ identifier, password }` (email or phone) → status/tenant checks → session cookie.
  - OTP login (`login-code` request/verify): for an `ACTIVE` non-suspended account issues `LOGIN_OTP` code to email + SMS; unknown identifiers get generic `{ ok: true, generic: true, message }`. The `/login` page UI renders email+password and Google Sign-In (no OTP tab), while `/api/auth/login-code` provides OTP login programmatically.
  - Google Sign-In (`lib/auth/google.ts` + `loginWithGoogleProfile`): OAuth 2.0 Authorization Code + **PKCE `S256`** + `state` (`timingSafeEqual` compare) + OIDC `nonce` in 10-minute httpOnly cookie `lifecare_google_oauth` (cleared on callback). Verifies `id_token` `aud`/`nonce`/`iss` and fetches `userinfo`. Requires verified Google email matching an **existing** `AuthUser` (`GOOGLE_NO_ACCOUNT` redirects to `/signup?google=no_account&email=...` — no auto-provisioning).
- **Password reset & change:**
  - `reset-password` (`service/auth` lines ~815–850): consumes `PASSWORD_RESET` code, updates `passwordHash` and stamps `emailVerifiedAt`/`phoneVerifiedAt` if unset, revokes **all** sessions via `authStore.revokeUserSessions(user.id)`, emits `session_revoked` control (`userId`, message `"Your password was reset. All previous sessions were signed out."`), records a `PASSWORD_RESET_COMPLETED` security audit row, and sends a password-changed email. Client must sign in again.
  - `changePassword` (`POST /api/account/password`, authenticated): verifies `currentPassword` (`400` `"Your current password is incorrect."` on mismatch), validates new password strength (`isValidPassword` → `PASSWORD_HINT`), updates `passwordHash`, and calls `authStore.revokeUserSessions(user.id, keepCurrentSessionId)` where `keepCurrentSessionId` is the caller's current `viewer.sessionId`. Returns `{ message: "Password updated. Other devices have been signed out." }`. It does **not** broadcast `session_revoked` itself — other devices are signed out on their next request (session row has `revokedAt`) or within **15 seconds** via the SSE liveness re-check.
- **`toSafeAuthUser`:** always serialize `AuthUser` records through `toSafeAuthUser(user, orgName, orgCode)` — it omits `passwordHash` and never exposes internal auth fields.

---

## 12. HTTP and Page Surface Summary

Lifecare API route handlers follow a consistent pattern: parse `Request` / cookies → call `requireApiViewer` or permission guard → delegate to `service/*` → `Response.json(...)`. Page components use `redirect()` / `notFound()` (never `forbidden()`/`unauthorized()` helpers), and protected pages render inside `<ScopedShell>` with `export const instant = false`.

| Surface | Routes / Pages | Primary service / guard |
| --- | --- | --- |
| Public & auth pages | `/` (marketing), `/login`, `/signup`, `/forgot-password` | `app/(auth)/*` forms; `service/auth` via `/api/auth/*` |
| Dashboard pages (9 total) | `/dashboard` (Platform Overview for Super Admin without `activeOrgId`, otherwise hospital dashboard), `/dashboard/hospitals`, `/dashboard/users`, `/dashboard/subscriptions`, `/dashboard/staff`, `/dashboard/roles`, `/dashboard/settings`, `/dashboard/audit`, `/dashboard/account` | `ScopedShell` + per-page `viewerHasPermission` redirects (`hospitals`/`users` → `platform:manage`, `subscriptions` → `platform:manage` or `tenant:manage`, `staff` → `users:manage`, `settings` → `tenant:manage`, `audit` → `audit:view`, `roles`/`account` → any signed-in user) |
| Module pages (29) | `/modules/[domain]/[slug]` | `getModule(slug)` + `moduleDef.domain === domain` (`404`), `viewerCanAccessModule` (`redirect("/dashboard")`), `ModuleWorkspace` |
| Auth API | `/api/auth/signup`, `/verify-code`, `/resend-code`, `/login`, `/login-code`, `/forgot-password`, `/reset-password`, `/logout`, `/me`, `/switch-tenant`, `/google`, `/google/callback` | `service/auth`, `lib/auth/session.ts`, `lib/auth/google.ts` |
| Account API | `/api/account/password` | `changePassword` (`service/auth`) |
| Platform API | `/api/platform/overview`, `/api/platform/tenants` (`GET`, `POST`), `/api/platform/tenants/[id]` (`PATCH`), `/api/platform/users` (`GET`, `POST`), `/api/platform/users/[id]` (`PATCH`) | `service/platform` (`platform:manage`, `users:manage` — see README permission column) |
| Tenant settings & audit API | `/api/tenant/settings`, `/api/tenant/audit` | `service/platform` (`tenant:manage` for settings updates, `audit:view` for audit) |
| HIS state, actions & SSE | `/api/state` (`GET`), `/api/actions` (`POST`), `/api/realtime/stream` (`GET`) | `getSnapshot(viewer.activeOrgId, viewer.role)`, `executeAction`, `realtimeBus` |

See [README.md](./README.md#api-reference) for exact bodies, status codes, and response shapes of every endpoint.

---

## 13. Schema and Feature Change Playbooks

### Adding a Column or Model to the Prisma Contract

1. Edit `prisma/contract.prisma` (keep `// use prisma-8` header and capabilities; tenant-owned domain tables carry `orgId String` and `@@index([orgId])` or appropriate compound unique keys; PK `id String @id @onCreate(cuid(2))`).
2. Run `pnpm contract:emit` to regenerate `prisma/contract.json` and `prisma/contract.d.ts`. **Never hand-edit emitted files.**
3. Sync and verify the database: fresh DB → `pnpm db:init`; existing local DB → `pnpm db:update` + `pnpm db:verify`; managed production changes → `pnpm prisma migration plan --name <name>` + `pnpm prisma db migrate`.
4. Keep TypeScript types in `lib/domain/types.ts` in sync with emitted `contract.d.ts` field names and nullability. Dates are typed `string` / `string | null` in domain row types because `normalizeRow` converts `Date` → ISO string; add new domain date field names to `DATE_FIELDS` in `lib/data/adapter.ts` (and auth date fields to `DATE_FIELDS` in `lib/auth/store.ts`).

### Adding a New Snapshot Domain Table (`TableName`)

In addition to the Prisma steps above:

1. In `lib/domain/types.ts`: add the row interface/type, add the literal name to the `TableName` union, and add `TableName: RowType` to `TableRowMap` (`LifecareState` is a mapped type `{ [K in TableName]: TableRowMap[K][] }` over `TableRowMap`).
2. In `lib/data/adapter.ts`: add the table name to the runtime `TABLES` array (`readonly TableName[]`). Keep `TableName` union and `TABLES` array identical.
3. In `lib/auth/permissions.ts`: add the table to `ROLE_TABLES` (and `ADMIN_TABLES` if admins should see it) for every role permitted to read it. Any role without the table gets `[]` in snapshots, which is fail-safe.
4. In `lib/data/seed-data.ts`: add the table's array to `buildSeedState`'s returned object (TypeScript enforces completeness of `LifecareState` — including `Organization` or org-scoped rows as appropriate).
5. In `lib/data/provisioning.ts`: add non-`Organization` tables to `INSERT_ORDER` in FK-safe position and add their foreign-key fields to `FK_MAP` so tenant cloning remaps IDs and sets `orgId` correctly.
6. `getSnapshot` in `service/actions/index.ts` iterates `TABLES` automatically once added: `Organization` gets `[organization]` and every other table is filtered by `r.orgId === organization.id` — so every non-`Organization` table in `TABLES` must have an `orgId` field on its rows.
7. Keep auth tables in `AuthStore` (`lib/auth/store.ts`), outside `LifecareState`, `TableName`, and `TABLES`.

### Adding a New Action Type (`ActionType`)

1. Add the string literal to `ActionType` in `lib/domain/types.ts` (TypeScript will error until `ACTION_PERMISSION` covers it, because `ACTION_PERMISSION` is `Record<ActionType, Permission>`).
2. Add a `z.object({ type: z.literal("<name>"), ... })` branch to `actionSchema` in `service/actions/index.ts`.
3. Add `"<name>": "<permission>"` to `ACTION_PERMISSION` in `lib/auth/permissions.ts`.
4. Implement the domain function in `service/domains/<area>.ts` following the existing pattern:
   - Start with `const org = await requireTenantOrg(ctx);`.
   - Validate every cross-entity ID reference with `await assertOrgEntity("<Table>", id, org.id)`.
   - Generate org-scoped sequence numbers via `nextSequence(...)` when needed.
   - Mutate via `adapter.insert` / `adapter.patch` with `orgId: org.id`.
   - Return `{ ..., event: makeEvent({ orgId: org.id, domain: "<domainId|system>", module: "<module-slug>", action: "<VERB_NOUN>", entityType: "<Table>", entityId, summary: "<human message>", actor: ctx.actor }) }` — **do not** call `emitRealtimeEvent` inside the domain function; `executeAction` persists and emits once via `recordEvent`.
5. Add the `case "<name>":` branch to the `switch` in `executeAction` (TypeScript narrows exhaustiveness).
6. Wire UI controls in `component/modules/` (`action-forms.tsx`, `module-workspace.tsx`) checking `canPerformAction(viewer.role, "<name>")` for display only — server `executeAction` remains the source of truth — and run `pnpm typecheck && pnpm lint`.
7. If introducing a new permission string, add it to `PERMISSIONS`, `PERMISSION_LABELS`, and `ROLE_PERMISSIONS` in `lib/auth/permissions.ts` and update docs matrices.

### Adding or Renaming a Route or Module Slug

- **Page/API route:** create under `app/`, export `instant = false` on protected pages, wrap in `<ScopedShell>`, guard with `requireViewer` / `viewerHasPermission`, then run `pnpm exec next typegen` so `PageProps<"...">` is generated.
- **Module slug:** add to `moduleSeeds` in `lib/domain/domains.ts` with the correct `domain` and `tables`. Update `ROLE_MODULES` in `lib/auth/permissions.ts` for roles that should access it (`SUPER_ADMIN` and `HOSPITAL_ADMIN` use `"*"` automatically). Sidebar module groups derive from `accessibleDomains(viewer.role)` in `lib/auth/navigation.ts`, so role-filtered links update automatically. Verify `viewerCanAccessModule` and `getSidebarSections` show consistent links and update docs module tables.
