# Contributing to Lifecare

Thank you for considering contributing to **Lifecare**, a multi-tenant hospital information system and Healthcare-as-a-Service SaaS platform. Because Lifecare handles multi-tenant healthcare data and authentication, contributions are held to a high standard for tenant isolation, role-based access control (RBAC), and real-time consistency.

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md). For security vulnerabilities, **do not** open a public issue — read the [Security Policy](./SECURITY.md) instead.

---

## Table of Contents

- [Ways to Contribute](#ways-to-contribute)
- [Reporting Bugs and Requesting Features](#reporting-bugs-and-requesting-features)
- [Development Environment Setup](#development-environment-setup)
- [Repository Map and Layering Rules](#repository-map-and-layering-rules)
- [Engineering Standards](#engineering-standards)
  - [Next.js 16 and React 19 Rules](#nextjs-16-and-react-19-rules)
  - [Multi-Tenancy and RBAC Invariants](#multi-tenancy-and-rbac-invariants)
  - [Authentication and Sensitive Data Rules](#authentication-and-sensitive-data-rules)
  - [TypeScript and Component Style](#typescript-and-component-style)
  - [Prisma 8 Schema Changes](#prisma-8-schema-changes)
- [Git Workflow, Branches, and Commits](#git-workflow-branches-and-commits)
- [Pull Request Process](#pull-request-process)
- [Verification Checklist](#verification-checklist)
- [Updating Documentation](#updating-documentation)

---

## Ways to Contribute

- **Bug reports** — reproduction steps, expected vs actual behavior, and exact error messages.
- **Feature proposals** — open an issue describing the use case, affected roles/domains, and tenant-isolation implications before writing large changes.
- **Code contributions** — domain workflows, RBAC refinements, UI improvements, integrations (LIS/RIS/ERP), and tests/tooling.
- **Documentation improvements** — fixes to `README.md`, `LIFECARE.md`, JSDoc, inline comments, or setup guides.
- **Security reviews** — report findings privately per `SECURITY.md` (you may receive credit in release notes if you wish).

---

## Reporting Bugs and Requesting Features

Use the GitHub issue templates in `.github/ISSUE_TEMPLATE/` when available.

A good bug report includes:

1. **Environment** — OS, Node version (`node -v`), pnpm version (`pnpm -v`), and storage mode (`DATABASE_URL` set vs local `.lifecare` JSON demo mode).
2. **Account context** — which role you were logged in as, whether Super Admin was in Platform Overview or inside a hospital workspace (`activeOrgId`), and the hospital join code used (demo codes only — **never** paste real patient data or passwords).
3. **Steps to reproduce** — minimal, deterministic steps (including API request bodies if the issue is in an endpoint).
4. **Expected vs actual result** — HTTP status codes, JSON response `code`/`message`, or screenshots.
5. **Logs** — relevant server console output with secrets and personal data redacted.

---

## Development Environment Setup

1. **Fork and clone** the repository (or clone directly if you are a collaborator):

   ```bash
   git clone <your-fork-url> lifecare
   cd lifecare
   ```

2. **Use the correct toolchain:**
   - Node.js `>=20.9.0` (Next `16.5.3` minimum is `20.9.0`).
   - `pnpm` `12.23.0` (`corepack enable` recommended — `package.json` pins `packageManager: "pnpm@12.23.0"`).

3. **Install dependencies and configure `.env`:**

   ```bash
   pnpm install
   cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
   ```

   - Leave `DATABASE_URL=""` for zero-setup local development (file-backed `.lifecare/` stores + simulated email/SMS + `devCode`).
   - For PostgreSQL work: `docker compose up -d`, set `DATABASE_URL`, then run `pnpm contract:emit && pnpm db:init && pnpm db:seed`.

4. **Generate Next.js route types and start the dev server:**

   ```bash
   pnpm exec next typegen
   pnpm dev
   ```

5. **Before making changes**, verify the tree is clean:

   ```bash
   pnpm typecheck
   pnpm lint
   ```

---

## Repository Map and Layering Rules

| Directory / File | Responsibility | Do / Don't |
| --- | --- | --- |
| `app/` | Pages, layouts, route handlers, `(auth)` group, `dashboard/*` pages, `modules/[domain]/[slug]` | **Do** keep route handlers thin: parse JSON, call `requireApiViewer`, delegate to `service/`, map result to `Response.json`. **Don't** put business rules or raw SQL/Prisma queries in route handlers or pages. |
| `proxy.ts` | Edge cookie-presence redirect guard for `/dashboard/*` and `/modules/*` | **Don't** treat `proxy.ts` as an authorization boundary — it only checks that a cookie exists. |
| `service/auth/` | Signup, login, OTP, verification, reset, password change | **Do** throw `AuthFlowError(message, status, code)` for expected user-facing errors. |
| `service/platform/` | Tenant CRUD, plan/subscription management, user administration, settings, audit | **Do** enforce actor vs target tenant/role rules here so both UI and API share them. |
| `service/actions/` | Zod schema validation, `ACTION_PERMISSION` RBAC check, tenant FK checks, dispatch to domain services | **Do** keep all 17 domain mutations flowing through `executeAction` so events and auditing stay uniform. |
| `service/domains/` | Domain use cases (`clinical`, `commercial`, `it-core`, `patient-administration`) | **Do** accept `ctx: DomainContext` (`orgId`, `actor`, `role`) and scope every insert/patch/read by `ctx.orgId`. |
| `lib/auth/` | Roles, permissions, sessions, password hashing, auth store, `dal.ts`, sidebar navigation | **Do** keep pure RBAC tables client-safe; keep `server-only` imports on session/store/password modules. |
| `lib/data/` | `DataAdapter` implementations (`PrismaAdapter`, `MemoryAdapter`), seed data, tenant provisioning | **Do** keep `PrismaAdapter` and `MemoryAdapter` behavior identical (both persist `.lifecare` or Postgres consistently). |
| `lib/mail/`, `lib/sms/` | Delivery integrations and `DeliveryStatus` reporting | **Do** never log codes/passwords in production — only simulate-log when unconfigured (and document why SMTP/SMS must be set in prod). |
| `lib/realtime/` | Event bus + control messages + PostgreSQL `LISTEN/NOTIFY` | **Do** emit `control` messages via `emitControlMessage` for access/session/tenant changes. |
| `component/` | Client and presentational UI | **Don't** import `server-only` modules or `authStore`/`db` into client components. Use `/api/*` endpoints or server component props. |

---

## Engineering Standards

### Next.js 16 and React 19 Rules

Lifecare runs on **Next.js `16.5.3`** with `cacheComponents: true` and `partialPrefetching: true`. Please check `node_modules/next/dist/docs/` before using unfamiliar Next APIs (see `AGENTS.md`).

- Use `proxy.ts` (`export function proxy`) — do not add a legacy `middleware.ts`.
- `cookies()`, `headers()`, `params`, and `searchParams` are **async** — always `await` them.
- Protected server pages must call `await connection()` (typically via `<ScopedShell>`) and `export const instant = false`.
- Set or clear cookies **only** inside Route Handlers (`app/api/**/route.ts`) or Server Actions.
- Use `redirect(...)` / `notFound()` in server pages and `Response.json({ ok: false, ... }, { status: 401 | 403 })` in route handlers — **do not** use Next's `forbidden()` or `unauthorized()` helpers in this project.
- After adding, renaming, or deleting a page or route, run `pnpm exec next typegen` before `pnpm typecheck` so `PageProps<"...">` and `LayoutProps<"...">` literals stay in sync.

**React hook lint rules enforced as errors (`react-hooks/set-state-in-effect`, `react-hooks/refs`):**
- Never write `useEffect(() => setState(prop), [prop])`. Sync changing props with render-phase adjustment (`const [prev, setPrev] = useState(prop); if (prev !== prop) { setPrev(prop); setState(prop); }`).
- Never write to `ref.current` during render. Update refs in `useEffect` or event handlers.
- Calling `setState` inside event callbacks (`onScroll`, `EventSource.onmessage`, timers, form handlers) registered in `useEffect` is fine and expected.

### Multi-Tenancy and RBAC Invariants

When adding a permission, role capability, table, or domain action, follow all of these:

1. **Permissions & roles live in `lib/auth/permissions.ts` and `lib/auth/roles.ts`.**
   - New permission → add to `PERMISSIONS`, `PERMISSION_LABELS`, and the relevant `ROLE_PERMISSIONS` entries.
   - New domain action type → add to `ActionType` (`lib/domain/types.ts`), `ACTION_PERMISSION`, `actionSchema` (`service/actions/index.ts`), and implement it in the proper `service/domains/*` module.
2. **Never trust `orgId` from the request body for non–Super Admins.**
   - For Hospital Admins and staff, `orgId` is always `viewer.orgId` (or `viewer.activeOrgId` once verified equal to `viewer.orgId`).
   - For Super Admin, resolve `activeOrgId` explicitly and handle the `null` (Platform Overview) case (return `NO_TENANT_CONTEXT` on `/api/actions` or a clear error in services).
3. **Strip tables before aggregating.**
   - `getSnapshot(orgId, role)` removes tables not in `tablesForRole(role)` (`ROLE_TABLES`) **before** calling `buildSnapshot()`. Never compute role-scoped KPIs from the unfiltered state.
4. **Check foreign keys inside the tenant.**
   - Patient, visit, invoice, supplier, and order references must belong to the same `orgId`. Use `assertOrgEntity(table, id, ctx.orgId)` from `service/domains/context.ts` (and `requireTenantOrg(ctx)` to guard hospital status) — cross-tenant IDs must fail with an error, never attach records across hospitals. (`FK_MAP` in `lib/data/provisioning.ts` is only for remapping cloned seed rows during tenant provisioning.)
5. **Module & page access must be gated server-side.**
   - Add module slugs to `ROLE_MODULES` for each allowed role; hide disallowed links in `getSidebarSections`/`getAllowedDomainGroups` and rely on the page-level `viewerCanAccessModule` / `viewerHasPermission` guards (not CSS hiding) for security.
6. **Respect billing ownership separation.**
   - Hospital Admins (`tenant:manage`) may edit hospital profile, join code regeneration, and `autoApproveStaff`, **never** `plan`, `subscriptionStatus`, `maxStaff`, or `subscriptionEndsAt`. Billing/plan changes belong to `platform:manage` (`updateTenantByOwner` or Super Admin branch of `updateTenantSettingsByAdmin`).
7. **Never allow privilege escalation on signup.**
   - Self-signup staff roles must stay restricted to `SELF_SIGNUP_ROLES`. Only Super Admin can grant `SUPER_ADMIN`.

### Authentication and Sensitive Data Rules

- Hash passwords only with `hashPassword` (`scrypt`) in `lib/auth/password.ts` — never introduce MD5/SHA-1/plaintext storage or a second hashing scheme.
- Store verification codes only via `authStore.createCode` (which hashes with HMAC-SHA256) and verify via `consumeCode`. Do not store raw codes in `payload` fields.
- `devCode` and `temporaryPassword` must only be returned when `process.env.NODE_ENV !== "production"`.
- Never return `AuthUserRecord` directly from an API — always pass through `toSafeAuthUser` so `passwordHash` is never serialized.
- Sessions must be created via `createSessionForUser` + `setSessionCookie` (httpOnly, `sameSite: "lax"`, `secure` in production) and revoked server-side in `AuthSession`.
- Do not log verification codes, session tokens, password hashes, or full credentials in `console.log` outside the intentional non-production simulated delivery fallback.

### TypeScript and Component Style

- **TypeScript strict mode is on.** Avoid `any` — use `unknown` with narrowing or explicit interfaces/types. Use `@/` path imports (e.g., `@/lib/auth/permissions`, `@/service/platform`).
- Mark server-only modules with `import "server-only";` at the top so accidental client imports fail at build time.
- Validate external inputs with **Zod** (already a dependency) in `service/actions` and validate auth payloads in `service/auth` / `lib/auth/format.ts`.
- Match the surrounding file style:
  - Compact single-purpose modules, clear named exports (`export function`, `export const`), descriptive names.
  - UI components use Tailwind CSS v4 utility classes and the project's palette (`teal-*`, `slate-*`, `bg-[#dff5f3]`, etc.).
  - Reuse shared primitives from `component/ui`: `Badge` (`tone` one of `"teal" | "blue" | "amber" | "violet" | "rose" | "emerald" | "slate"`), `Panel`, `StatCard`, `DataTable`, `Field`, `Button` — and `SiteButton` in `component/home`.
  - Icons come from `lucide-react`. Check icon availability if using very new icons in the installed version.
- Keep user-facing error messages clear, actionable, and free of internal stack traces or SQL details.

### Prisma 8 Schema Changes

Lifecare uses Prisma ORM 8's contract-based workflow (`prisma/contract.prisma`), **not** `schema.prisma` + classic migrations alone:

1. Edit `prisma/contract.prisma` (add fields, defaults, indexes, or models — keep `orgId` indexed on tenant-owned domain models).
2. Run `pnpm contract:emit` to regenerate `prisma/contract.json` and `prisma/contract.d.ts`. **Never hand-edit** `contract.json` or `contract.d.ts` (they are marked `linguist-generated` and ignored by ESLint).
3. For local Postgres: run `pnpm db:init` (brand-new DB) or `pnpm db:update` (sync existing schema) and `pnpm db:verify`. For production schema changes, use Prisma migration planning (`pnpm prisma migration plan --name <name>` and `pnpm prisma db migrate`).
4. If you add a new model to the shared snapshot state (`LifecareState` / `TABLES`), also update `lib/domain/types.ts`, `lib/data/adapter.ts`, `lib/data/seed-data.ts`, `ROLE_TABLES` in `lib/auth/permissions.ts`, and `scripts/seed.ts` / `INSERT_ORDER` in `lib/data/provisioning.ts`. Keep authentication tables (`AuthUser`, `AuthSession`, `VerificationCode`) in `lib/auth/store.ts` (`AuthStore`), outside `LifecareState`.

---

## Git Workflow, Branches, and Commits

1. **Create a focused branch** off `main` (or the current integration branch):

   | Branch Prefix | Use For | Example |
   | --- | --- | --- |
   | `feat/` | New user-facing functionality | `feat/radiology-worklist-filters` |
   | `fix/` | Bug fixes | `fix/cross-tenant-invoice-fk` |
   | `refactor/` | Internal restructuring without behavior change | `refactor/role-table-filtering` |
   | `docs/` | Documentation-only changes | `docs/update-env-reference` |
   | `test/` | Test or verification scripts/tooling | `test/auth-flow-integration` |
   | `chore/` | Dependencies, build/config maintenance | `chore/update-tailwind` |

2. **Use Conventional Commits** for commit messages:

   ```text
   <type>(<scope>): <imperative summary>

   <optional body explaining why and what changed>

   <optional footer: BREAKING CHANGE, Closes #issue>
   ```

   Common types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `security`.

   Examples:
   - `feat(auth): enforce 60-second cooldown on login OTP requests`
   - `fix(tenancy): scope audit list to activeOrgId for super admin in hospital context`
   - `docs(readme): add PostgreSQL Docker setup and RBAC matrix`

3. **Keep commits clean and safe:**
   - Never commit `.env`, `.lifecare/`, `node_modules/`, `.next/`, API keys, SMTP passwords, or real patient data.
   - Avoid unrelated formatting churn. Keep diffs minimal and reviewable.
   - Commit `AGENTS.md` changes if `next dev` updated its managed block — keep the `BEGIN:nextjs-*` / `END:nextjs-*` markers intact.

---

## Pull Request Process

1. Ensure your branch is rebased/merged with the latest target branch and conflict-free.
2. Run the full [Verification Checklist](#verification-checklist) locally and paste the results in your PR.
3. Fill out `.github/PULL_REQUEST_TEMPLATE.md` completely (summary, type of change, multi-tenant/RBAC impact, verification performed, screenshots for UI changes, breaking changes / migration notes).
4. Keep PRs focused: one logical change per PR makes review and rollback safe.
5. Address review feedback with new commits (or clean fixup commits squashed before merge, following maintainer preference). Do not force-push while reviewers are mid-review without noting it.

### PR Review Criteria

Reviewers will check for:
- Correct tenant isolation and no cross-tenant data leakage in snapshots, SSE, or API responses.
- Proper RBAC enforcement in both UI visibility and server-side handlers.
- No leakage of `passwordHash`, raw codes, session tokens, or secrets.
- Compliance with Next.js 16 conventions and ESLint hook rules (`set-state-in-effect`, `refs`).
- Clear user-facing copy and graceful loading/empty/error states in UI changes.

---

## Verification Checklist

Run all of these from the repository root:

```bash
# 1. Regenerate route types if routes/pages were added, renamed, or removed
pnpm exec next typegen

# 2. Strict TypeScript check — must pass with 0 errors
pnpm typecheck

# 3. ESLint — must pass with 0 errors and 0 warnings
pnpm lint

# 4. Production build (especially required for page/layout/proxy/server-component changes)
pnpm build
```

If you changed Prisma schema files:

```bash
pnpm contract:emit
pnpm db:update     # or pnpm db:init on a fresh Postgres instance
pnpm db:verify
pnpm db:seed
```

Manual runtime verification with `pnpm dev` (local `.env` mode is fine):

- Log in as at least two different roles (e.g., Super Admin and `doctor@ksatria.health`) and confirm sidebar items, dashboard KPIs, and `/api/state` tables differ appropriately.
- Confirm unauthorized API calls return `401` (no session) or `403` (insufficient permission) with JSON `{ ok: false, message }` — never a `500` HTML page.
- For auth flow changes, test the email + SMS code path with `devCode` (or server console codes): wrong code, correct code, reused code, and resend cooldown.
- For real-time changes, open two browser contexts and verify SSE updates arrive (and that a user who should **not** receive a control message does **not** receive it).

---

## Updating Documentation

Documentation is part of done. Please update the relevant file(s) in the same PR when you change behavior:

| If You Change… | Update… |
| --- | --- |
| Routes, API payloads, permissions, demo accounts, or scripts | `README.md` (and `service/README.md` / `component/README.md` if layer responsibilities shift) |
| Environment variables or provider behavior | `.env.example` and the Environment Variables / Email & SMS sections of `README.md` |
| Prisma models, data layer, event bus channels, or domain modules | `LIFECARE.md` and `lib/README.md` |
| Security controls, cookie flags, or vulnerability process | `SECURITY.md` |
| Notable additions, changes, fixes, or breaking changes | `CHANGELOG.md` (`[Unreleased]` section) |
| Architecture conventions or commands for AI coding agents | `AGENTS.md` (below the Next.js managed blocks) |
