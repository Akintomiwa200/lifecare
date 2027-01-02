# Lifecare — AI Agent & Engineering Guide

> Multi-tenant hospital SaaS and Hospital Information System (built on the Ksatria HIS domain model) on **Next.js 16.5.3, React 19.3.1, TypeScript strict, Tailwind CSS 4, Prisma ORM 8, and PostgreSQL**.
>
> Documentation map: [README](./README.md) (setup, env, RBAC, full API reference) · [LIFECARE.md](./LIFECARE.md) (HIS architecture & Prisma deep dive) · [CONTRIBUTING.md](./CONTRIBUTING.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [CHANGELOG.md](./CHANGELOG.md) · [.env.example](./.env.example).

The two blocks below are maintained automatically by Next.js CLI (`next dev` / `next build`). Do not delete or edit text inside `BEGIN:nextjs-*` / `END:nextjs-*` markers — custom instructions belong outside them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## Commands

| Task | Command | Notes |
| --- | --- | --- |
| Dev server | `pnpm dev` | Turbopack on port `3000` (`pnpm dev -p 3001` to avoid port conflicts). Do not kill or restart a user's running dev server. |
| Route type generation | `pnpm exec next typegen` | Run after adding/renaming/deleting any route, page, or layout so `PageProps<"...">` literals are current. |
| Type check | `pnpm typecheck` | Alias for `tsc --noEmit` (`strict: true`). Must pass with 0 errors. |
| Lint | `pnpm lint` | ESLint flat config. Must pass with 0 errors and 0 warnings. |
| Production build | `pnpm build` | `next build` — run to validate Cache Components / server-client boundaries. |
| Prisma contract emit | `pnpm contract:emit` | Regenerates `prisma/contract.json` and `prisma/contract.d.ts` from `prisma/contract.prisma`. Never hand-edit emitted files. |
| DB schema init / sync / verify | `pnpm db:init` / `pnpm db:update` / `pnpm db:verify` | `db:init` is for a fresh database; `db:update` syncs an existing one. Requires `DATABASE_URL`. |
| Seed PostgreSQL | `pnpm db:seed` | Runs `tsx scripts/seed.ts` (idempotent; requires `DATABASE_URL`). |

## Architecture & Directory Map

- **`app/`** — Next.js App Router. Public marketing `/`, `app/(auth)/` (`login`, `signup`, `forgot-password`), `app/dashboard/` (`page.tsx` + 8 child pages = 9 pages), `app/modules/[domain]/[slug]/` (29 module routes), `app/api/**/route.ts` (thin HTTP handlers). Route handlers parse JSON/cookies, call guards, delegate to `service/`, return `Response.json`.
- **`proxy.ts`** — Root edge guard (`export function proxy`, matcher `["/dashboard/:path*", "/modules/:path*"]`). Checks **cookie presence only**; redirects to `/login?next=...`. Never rely on it for authorization.
- **`service/`**
  - `auth/index.ts` — signup (hospital & staff via code payload in `VerificationCode`), `verifySignupCode`, password & OTP login, resend, forgot/reset password, change password, logout, `AuthFlowError(message, status, code)`, `toSafeAuthUser`.
  - `platform/index.ts` — tenant CRUD (`listTenants`, `createTenantByOwner`, `updateTenantByOwner`), `getPlatformOverview`, user management (`listManagedUsers`, `createManagedUser`, `updateManagedUser`), `updateTenantSettingsByAdmin`, `listAuditEvents`.
  - `actions/index.ts` — Zod `actionSchema` (18 `ActionType`s), `ACTION_PERMISSION` + fine-grained order checks, domain dispatch, `getSnapshot(orgId, role)` (filters by `orgId` and strips `ROLE_TABLES` **before** `buildSnapshot()`).
  - `domains/` — use cases scoped by `DomainContext` (`{ orgId, actor, role }`) using `requireTenantOrg(ctx)` and `assertOrgEntity(table, id, ctx.orgId)` for same-tenant FK checks.
  - `snapshot/metrics.ts` — KPI/chart derivation from the already-filtered `tenantState`.
- **`lib/`**
  - `auth/` — `roles.ts` (10 roles, `SELF_SIGNUP_ROLES`), `permissions.ts` (19 permissions, `ROLE_PERMISSIONS`, `ROLE_MODULES`, `ROLE_TABLES`, `ACTION_PERMISSION`, `canResultOrderType`), `session.ts` (`lifecare_session` httpOnly cookie, SHA-256 token hash), `password.ts` (`scrypt`, HMAC codes, `safeEqualHex`, `devCode` helpers), `store.ts` (`AuthStore`: `PrismaAuthStore` or `MemoryAuthStore` JSON at `.lifecare/auth-store.json`), `dal.ts` (`requireViewer`, `requireApiViewer`, `viewerHasPermission`, `viewerCanAccessModule`), `navigation.ts` (sidebar/domain groups).
  - `data/` — `adapter.ts` (`DataAdapter`: `PrismaAdapter` or `MemoryAdapter` at `.lifecare/demo-state.json`, chosen by `Boolean(process.env.DATABASE_URL)`), `seed-data.ts`, `provisioning.ts` (`ensurePlatformBootstrap`, `provisionTenantData`, `mirrorStaffUser`, `recordPlatformEvent`).
  - `mail/mailer.ts` (nodemailer), `sms/sms.ts` (Africa's Talking, Twilio, Termii, console fallback), `realtime/event-bus.ts` (`event` + `control` messages, `pg_notify` channel `lifecare_events` with dedup + reconnect backoff).
- **`component/`** — `shared/` (`scoped-shell.tsx` server wrapper with `await connection()` + role-scoped `getSnapshot`; `app-shell.tsx`; `live-provider.tsx` SSE client), `auth/`, `dashboard/`, `platform/`, `modules/`, `home/` (marketing navbar/hero/footer — transparent header over hero by default), `ui/` (`Badge`, `Panel`, `StatCard`, `DataTable`, `Field`, charts). Read each folder's `README.md` for local conventions.
- **`prisma/`** — `contract.prisma` (23 models: 20 domain `TABLES` models + `AuthUser`, `AuthSession`, `VerificationCode`; PSL header `// use prisma-8` and primary keys `id String @id @onCreate(cuid(2))`), emitted `contract.json`/`contract.d.ts`, `prisma.config.ts` at repo root (`@prisma/orm-postgres/config` pointing to `./prisma/contract.prisma` and `process.env.DATABASE_URL`).

## Non-Negotiable Invariants

1. **Tenant isolation is server-side and everywhere.**
   - Non–Super Admins always have `viewer.activeOrgId === viewer.orgId`. Never trust an `orgId` from a request body/query for them.
   - Super Admin in Platform Overview has `activeOrgId === null`. Hospital domain actions (`POST /api/actions`) require a non-null `activeOrgId` (`400 NO_TENANT_CONTEXT` otherwise).
   - Every domain read/write is scoped by `ctx.orgId`; cross-entity references must pass `assertOrgEntity` (same `orgId`).
   - Never compute KPIs or return tables for roles that lack them — strip via `ROLE_TABLES` before `buildSnapshot()`.
2. **Billing vs hospital administration boundary.**
   - Only Super Admin (`platform:manage`) can change `plan`, `subscriptionStatus`, `maxStaff`, `subscriptionEndsAt`, `status`, or arbitrary `code`.
   - Hospital Admins (`tenant:manage`) may edit hospital profile fields, `autoApproveStaff`, and `regenerateCode: true`, plus manage staff (`users:manage`) within their own `orgId`.
3. **Auth and privilege safety.**
   - Self-signup staff roles are limited to `SELF_SIGNUP_ROLES` (never admin roles).
   - Only Super Admin can create/grant `SUPER_ADMIN`. Nobody can change their own role via user management.
   - `devCode` and `temporaryPassword` may only be returned when `process.env.NODE_ENV !== "production"`.
   - Always serialize users through `toSafeAuthUser` — never leak `passwordHash`.
   - Signup stores pending signup data in `VerificationCode.payload`; `AuthUser` rows are only created on code verification (`ACTIVE` or `PENDING` for `autoApproveStaff: false`).
4. **Realtime security.**
   - Emit domain changes through `executeAction`/domain services (persist `RealtimeEvent` then `emitRealtimeEvent`) and access/tenant/session changes through `emitControlMessage`.
   - Keep `shouldDeliver` in `app/api/realtime/stream/route.ts` restrictive: per-viewer org matching and targeted `userId`/admin-only control delivery. Do not weaken the 15-second `resolveViewerByToken` liveness re-check.

## Next.js 16 and React 19 Lint Rules

- Read relevant docs in `node_modules/next/dist/docs/` before using unfamiliar Next APIs.
- `cookies()`, `headers()`, `params`, `searchParams` are async — `await` them. Set cookies only in Route Handlers or Server Actions.
- Protected pages export `export const instant = false` and render inside `<ScopedShell>` (`await connection()`). Run `pnpm exec next typegen` after route changes.
- Use `redirect()` / `notFound()` in server pages and JSON `{ ok: false, message }` with `401`/`403` in API routes — do not use `forbidden()`/`unauthorized()` helpers here.
- **`react-hooks/set-state-in-effect` and `react-hooks/refs` are ESLint errors:**
  - Sync props to state via render-phase adjustment (`const [prev, setPrev] = useState(prop); if (prev !== prop) { setPrev(prop); setValue(prop); }`), not `useEffect(() => setValue(prop), [prop])`.
  - Never write `ref.current` during render — update refs inside `useEffect` or event callbacks.
  - `setState` inside event callbacks (`onScroll`, `EventSource.onmessage`, timers) registered in `useEffect` is allowed.

## Prisma 8 Schema Changes

1. Edit `prisma/contract.prisma` (tenant-owned models carry `orgId` and appropriate indexes).
2. Run `pnpm contract:emit` to regenerate `contract.json` and `contract.d.ts`.
3. Sync local DB (`pnpm db:init` on fresh DB, `pnpm db:update` on existing DB, `pnpm db:verify`); for managed production changes use `pnpm prisma migration plan --name <name>` + `pnpm prisma db migrate`.
4. If adding a snapshot domain model, update `TableName`/`TableRowMap` (`lib/domain/types.ts`), `TABLES` (`lib/data/adapter.ts`), `ROLE_TABLES` (`lib/auth/permissions.ts`), seed/provisioning (`lib/data/seed-data.ts`, `lib/data/provisioning.ts` `INSERT_ORDER` & `FK_MAP`), and `scripts/seed.ts`. Keep auth tables in `AuthStore` (`lib/auth/store.ts`), outside `LifecareState`.

## Environment & Local Workflow Notes

- `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`). Without `DATABASE_URL`, the app runs immediately using `.lifecare/demo-state.json` and `.lifecare/auth-store.json`, with simulated console email/SMS and non-production `devCode` returned in API responses.
- `pnpm db:seed` and `scripts/seed.ts` require `DATABASE_URL`; local JSON demo mode seeds automatically via `ensurePlatformBootstrap()`.
- `.env` and `.lifecare/` are gitignored; `.env.example` is tracked (`!.env.example`). Never commit secrets, `.env`, or real patient data.
- On Windows PowerShell, `grep` is not on `PATH` (use `Select-String` or ripgrep-based tools), `node -e '...'` single quotes lose inner double quotes (write a temporary `.cjs` script in `C:\Users\LATITUDE 7410\AppData\Local\Temp\opencode\` for complex scripts), and prefer `write`/`edit` tools over PowerShell `Set-Content` to preserve UTF-8 encoding without BOM.
