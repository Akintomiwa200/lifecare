## Summary

<!-- What does this PR change, and why? Keep it concise and link related issues (`Closes #123`). -->

## Type of Change

- [ ] `feat` — new feature or capability
- [ ] `fix` — bug fix
- [ ] `refactor` — code restructuring without behavior change
- [ ] `perf` — performance improvement
- [ ] `docs` — documentation only
- [ ] `test` — tests or verification tooling
- [ ] `chore` — dependencies, build, or configuration

## Multi-Tenancy & RBAC Impact

<!-- Required for any change touching data, pages, modules, actions, or APIs. Write "N/A — docs-only" if not applicable. -->

- **Roles affected:**
- **Hospital context behavior:** <!-- How does it behave for Hospital Admin/staff (`orgId` locked) vs Super Admin in a hospital (`activeOrgId` set) vs Super Admin in Platform Overview (`activeOrgId: null`)? -->
- **Tables / KPIs / modules affected (`ROLE_TABLES`, `ROLE_MODULES`):**
- **Permissions added or changed (`PERMISSIONS`, `ACTION_PERMISSION`):**

## Checklists

### Security and Tenancy
- [ ] All reads/writes are scoped by server-resolved `orgId` (never trusting client `orgId` for non–Super Admins).
- [ ] Cross-record references are validated within the same tenant (`assertOrgEntity` / `requireTenantOrg`).
- [ ] Unauthorized API requests return JSON `401`/`403` and unauthorized pages redirect appropriately (no reliance on `proxy.ts` alone).
- [ ] No `passwordHash`, session token, raw code (in prod), SMTP/SMS secret, or real patient data is exposed or logged.
- [ ] `devCode` / `temporaryPassword` (if touched) remain gated by `process.env.NODE_ENV !== "production"`.
- [ ] Billing fields (`plan`, `subscriptionStatus`, `maxStaff`, `subscriptionEndsAt`) remain restricted to Super Admin.

### Real-Time (if SSE / bus / event changes)
- [ ] New events persist to `RealtimeEvent` and publish via `emitRealtimeEvent`; access/tenant/session signals use `emitControlMessage`.
- [ ] `shouldDeliver` in `app/api/realtime/stream/route.ts` scopes new messages so other tenants/users cannot receive them.
- [ ] 15-second session liveness re-check remains intact.

### Database / Prisma (complete only if schema changed)
- [ ] Edited `prisma/contract.prisma` only (never hand-edited `contract.json` or `contract.d.ts`) and ran `pnpm contract:emit`.
- [ ] Ran schema sync (`pnpm db:init` fresh / `pnpm db:update` existing) and `pnpm db:verify` against a local PostgreSQL instance, or planned migrations (`prisma migration plan` / `prisma db migrate`).
- [ ] If adding a domain table: updated `TABLES`, `adapter.ts`, `ROLE_TABLES`, seed/provisioning order (`INSERT_ORDER`, `FK_MAP`), and `scripts/seed.ts`.
- [ ] Migration / deployment notes are described below.

### Documentation
- [ ] Updated `README.md` (API, env, RBAC, scripts) and/or `LIFECARE.md` where behavior changed.
- [ ] Updated `.env.example` for any new or changed environment variables.
- [ ] Added an entry under `CHANGELOG.md` → `[Unreleased]`.

## Verification Performed

<!-- Paste actual command outcomes — do not check boxes you have not run. -->

- [ ] `pnpm exec next typegen` (if routes/pages/layouts changed)
- [ ] `pnpm typecheck` — passes with 0 errors
- [ ] `pnpm lint` — passes with 0 errors and 0 warnings
- [ ] `pnpm build` — passes

**Manual / E2E verification performed:**

<!-- List the flows you exercised (roles logged in, endpoints called, expected vs observed status codes, multi-browser SSE checks). -->

## Screenshots / Recordings

<!-- For UI changes, include before/after screenshots across relevant roles (Super Admin, Hospital Admin, staff). -->

## Breaking Changes / Migration Notes

<!-- Anything operators or downstream consumers must do when upgrading. Write "None" if none. -->
