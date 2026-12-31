# Security Policy

Lifecare is a multi-tenant hospital information system handling authentication credentials, role-based permissions, subscription entitlements, and healthcare operational data. We take security reports seriously and appreciate responsible disclosure.

> **Do not open public GitHub issues, pull requests, or discussion posts for security vulnerabilities.** Public disclosure before a fix is available puts hospitals and their users at risk.

---

## Table of Contents

- [Reporting a Vulnerability](#reporting-a-vulnerability)
- [Response Timeline](#response-timeline)
- [Supported Versions](#supported-versions)
- [Security Architecture](#security-architecture)
  - [Password Hashing](#password-hashing)
  - [Verification Codes (Email + SMS)](#verification-codes-email--sms)
  - [Session Management](#session-management)
  - [Tenant Isolation and Multi-Tenancy](#tenant-isolation-and-multi-tenancy)
  - [Authorization Enforcement Layers](#authorization-enforcement-layers)
  - [Real-Time SSE Stream Security](#real-time-sse-stream-security)
  - [Privilege and Billing Boundaries](#privilege-and-billing-boundaries)
- [Production Security Configuration](#production-security-configuration)
- [Important Security Caveats](#important-security-caveats)
- [Security Scope](#security-scope)
- [Safe Harbor for Security Researchers](#safe-harbor-for-security-researchers)

---

## Reporting a Vulnerability

Please report suspected vulnerabilities through either private channel:

1. **GitHub Private Vulnerability Reporting** (recommended if enabled on the repository): open the repository's **Security → Advisories → Report a vulnerability** page and submit details privately.
2. **Email:** `security@lifecare.health` — encrypt with PGP if you have a key for the maintainer, and avoid including real patient or production data in unencrypted attachments.

> *Maintainer note: replace `security@lifecare.health` with your monitored security inbox (and enable GitHub Private Vulnerability Reporting) before public release.*

### What to Include in a Report

A thorough report helps us reproduce and fix issues quickly. Please include:

- **Vulnerability type** — e.g., cross-tenant data access, IDOR on patient/invoice/user IDs, privilege escalation, session fixation/replay, auth bypass, verification-code brute force, XSS/CSRF in API routes, sensitive data exposure, SSE cross-tenant leakage, or dependency vulnerability.
- **Affected component(s)** — file path(s), route path(s) (e.g., `POST /api/platform/users/[id]`), or UI flow.
- **Affected roles and tenant context** — attacker role (unauthenticated, staff role, Hospital Admin, Super Admin), victim role/tenant, and whether Super Admin was in Platform Overview (`activeOrgId: null`) or inside a hospital workspace.
- **Step-by-step reproduction** — minimal `curl`/HTTP requests (redact cookies/tokens or mark placeholders), expected response vs actual response, and observed impact.
- **Impact assessment** — what confidentiality, integrity, or availability boundary was crossed.

**Please do NOT:**
- Access, download, modify, or delete real patient or third-party user data beyond the minimum proof-of-concept needed to demonstrate the issue.
- Run denial-of-service attacks, spam SMS/email to third-party numbers, or social-engineer project maintainers or users.
- Perform testing against systems you do not own or have explicit written permission to test. Use your own local deployment with synthetic demo data.

---

## Response Timeline

We aim to meet the following targets for valid, reproducible reports:

| Stage | Target Timeframe |
| --- | --- |
| Acknowledgement of receipt | Within **48 hours** |
| Initial triage and severity assessment | Within **7 calendar days** |
| Status updates during remediation | At least every **7 calendar days** |
| Fix & coordinated disclosure window | Typically **30–90 days** depending on complexity and deployment coordination |

We will credit reporters in release notes/advisories upon request (let us know your preferred name or handle, or if you prefer to remain anonymous).

---

## Supported Versions

Until Lifecare reaches a `1.0.0` release, security fixes are applied to the latest development branch and most recent tagged release.

| Version / Branch | Supported |
| --- | --- |
| Latest `main` / current `0.1.x` release | Yes |
| Older pre-release snapshots or unmerged branches | No — please upgrade and retest |

---

## Security Architecture

### Password Hashing

- Implemented in `lib/auth/password.ts` using Node's `crypto.scrypt` with parameters **`N = 16,384`, `r = 8`, `p = 1`**, `keyLen = 64`, `maxmem = 64 MiB`, and a cryptographically random **16-byte salt** (`crypto.randomBytes(16)`).
- Stored hash format: `scrypt$<N>$<r>$<p>$<saltHex>$<derivedHex>`. Verification uses `crypto.timingSafeEqual` to prevent timing side-channels.
- When a login identifier does not match any user, `verifyDummyPassword` still performs an equivalent `scrypt` derivation on a dummy hash so response timing does not reveal whether an account exists.
- Password policy (`isValidPassword` in `lib/auth/format.ts`): 8–128 characters, at least one letter and one number.
- `toSafeAuthUser` strips `passwordHash` (and internal fields) before user objects are returned from any API or service response.

### Verification Codes (Email + SMS)

- **Generation:** 6-digit codes from `crypto.randomInt(0, 1_000_000)` — never `Math.random()`.
- **Storage:** Codes are never stored in plaintext; `VerificationCode.codeHash` stores HMAC-SHA256 (hex) keyed by `AUTH_SECRET`, and `MemoryAuthStore` compares digests with `timingSafeEqual` via `safeEqualHex`.
- **Delivery:** The same code is dispatched in parallel to **email** (nodemailer SMTP) and **SMS** (when a phone number is on file) via the selected SMS provider. APIs return delivery metadata (`delivered`, `simulated`, `provider`, masked destinations) — not the code in production.
- **Expiry & TTL:** 10 minutes (`CODE_TTL_SECONDS = 600`).
- **Attempt limit & lockout:** Maximum **5 attempts** per code (`maxAttempts` column). Each wrong code increments `attempts` and returns `400` (`CODE_INVALID`, with remaining-attempts count in the message) until `attempts` reaches `maxAttempts`; from then on the code is locked (consume status `LOCKED`) and verification returns `429` (`CODE_LOCKED`) even if the correct code is subsequently supplied. (`VerificationCode` tracks state via `attempts`, `maxAttempts`, `expiresAt`, and `consumedAt` columns rather than a status enum.)
- **Single use:** Successful verification sets `consumedAt`; reuse returns `400` (`CODE_USED`). Other consume failures: malformed code → `400 INVALID_CODE_FORMAT`, no code for `(subject, purpose)` → `400 CODE_NOT_FOUND`, expired → `400 CODE_EXPIRED`.
- **Resend cooldown:** **60 seconds** (`RESEND_COOLDOWN_SECONDS = 60`, `assertCooldown`) between code requests for the same account, returning `429 RESEND_COOLDOWN` with seconds remaining. Enforced on `requestLoginCode` (`login-code` request) and `resendCode` (`resend-code`). **`forgotPassword` does not apply this cooldown** — it issues a fresh code directly, so perimeter rate limiting on `/api/auth/forgot-password` is required in production.
- **Code supersession & single-use storage:** `consumeOrThrow` always fetches `getLatestCode(subject, purpose)` and calls `consumeCode(latest.id, ...)` — so **only the newest code** for a given `(subject, purpose)` can ever be accepted; older unconsumed codes for that purpose are automatically superseded even though they are not explicitly marked consumed.
- **Purpose isolation & subject namespacing:** A code issued for `SIGNUP` cannot be used for `PASSWORD_RESET` or `LOGIN_OTP`. Subjects are namespaced by flow: `SIGNUP` codes use the normalized email as `subject` (storing pending signup data in `payload`), while `LOGIN_OTP` and `PASSWORD_RESET` use `user.id` as `subject`.
- **`devCode` gating:** Plaintext `devCode` is attached to API responses **only when `process.env.NODE_ENV !== "production"`** (hard `isProd()` check — there is no separate flag that can accidentally expose it in production). For `forgot-password`, unknown identifiers return a generic success without a `devCode` to prevent account enumeration.

### Google Sign-In (OAuth 2.0 + PKCE)

- **Endpoints:** `GET /api/auth/google` initiates the flow; `GET /api/auth/google/callback` completes it (`lib/auth/google.ts`, `app/api/auth/google/*`).
- **CSRF, replay & interception defenses:** generates random 24-byte `state`, 48-byte PKCE `codeVerifier` (`S256` challenge method), and 24-byte `nonce`. All three (plus `nextPath` and `redirectUri`) are stored in an **httpOnly, `sameSite: "lax"` cookie** `lifecare_google_oauth` (`secure` in production, **10-minute** max age). The cookie is **cleared immediately on callback entry** (one-time transaction). `state` is compared with `crypto.timingSafeEqual` (`statesMatch`).
- **Token & profile verification:** exchanges the authorization code server-side at `https://oauth2.googleapis.com/token` using `client_secret` and `code_verifier`. Decodes `id_token` claims and requires `aud === GOOGLE_CLIENT_ID`, `nonce === tx.nonce`, and `iss` ∈ `{"https://accounts.google.com", "accounts.google.com"}`, then fetches canonical profile from `https://openidconnect.googleapis.com/v1/userinfo` over TLS.
- **No auto-provisioning:** `loginWithGoogleProfile` requires `email_verified === true` from Google and an **already-existing** `AuthUser` with that normalized email. Unknown emails raise `GOOGLE_NO_ACCOUNT` (callback redirects to `/signup?google=no_account&email=...`). Account `PENDING`/`SUSPENDED` status and tenant suspension/inactivity checks run before issuing `lifecare_session`. Successful sign-in stamps `emailVerifiedAt` if unset, records a `LOGIN_GOOGLE` event, and emits a `user_updated` control message.
- **Open-redirect protection:** post-login target paths pass through `safeRedirectPath` (must start with a single `/`, never `//`), falling back to `/dashboard`.

### Session Management

- **Token generation:** 32 random bytes encoded as `base64url` (`crypto.randomBytes(32)` — 256 bits of entropy).
- **Cookie attributes (`lifecare_session`):** `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"`, `maxAge: 604800` (7 days). JavaScript cannot read the session token.
- **Server-side storage:** Only `sha256(token)` is persisted on the `AuthSession` record. A database read-only leak does not expose usable session cookies.
- **Expiration & revocation:** Sessions carry `expiresAt` and `revokedAt`. Expired or revoked sessions fail `resolveViewerByToken`.
- **Revocation triggers:**
  - Logout → revokes current session + clears cookie.
  - Password reset → revokes **all** sessions for the user and sends a "password changed" email notification.
  - Change password while logged in → revokes all **other** sessions (`keepCurrentSessionId`).
  - Tenant suspension/deactivation (`status !== "ACTIVE"` or `subscriptionStatus === "SUSPENDED"`) → revokes all organization sessions (`revokeOrgSessions`) and blocks `resolveViewerByToken` on every request.
  - User `status` set to non-`ACTIVE` (`PENDING` or `SUSPENDED`) → login is refused (`403 PENDING_APPROVAL` / `USER_SUSPENDED`), and session resolution checks user state.

### Tenant Isolation and Multi-Tenancy

- **Immutable home organization:** `Viewer.orgId` is the user's home hospital; `Viewer.activeOrgId` is the hospital context for data access. For non–Super Admins, `resolveViewerByToken` always sets `activeOrgId = user.orgId` regardless of what is stored on the session row.
- **Live tenant status checks:** On every `resolveViewerByToken` call, the tenant's `Organization` record is checked; if `status !== "ACTIVE"` or `subscriptionStatus === "SUSPENDED"`, session resolution returns `null` immediately (before any data is served).
- **Tenant context switching (`POST /api/auth/switch-tenant`):** Only `viewer.isSuperAdmin` may set an arbitrary `activeOrgId` or `null`. Non–Super Admins passing another hospital's `orgId` receive `403`; passing `null` resets to their own `orgId`.
- **Service-level scoping:** Domain services receive a `DomainContext` containing server-resolved `orgId` and filter all table reads/writes by `orgId`.
- **Cross-tenant foreign key checks:** Domain services verify referenced entities (`patientId`, `visitId`, `invoiceId`, `supplierId`, etc.) belong to the same `orgId` using `assertOrgEntity(table, id, orgId)` (`service/domains/context.ts`), which throws `"<Table> not found in this hospital."` if `r.orgId !== orgId`, and `requireTenantOrg(ctx)` re-validates hospital status. Referencing another hospital's record ID is rejected. (Separately, `FK_MAP` in `lib/data/provisioning.ts` remaps foreign keys only when cloning seed rows into a new tenant during provisioning.)
- **Pre-aggregation table stripping:** `getSnapshot(orgId, role)` strips tables outside `tablesForRole(role)` (`ROLE_TABLES`) **before** `buildSnapshot()` computes KPIs and charts, preventing indirect financial/clinical leakage via aggregates.
- **Auth store isolation:** `MemoryAuthStore` (`.lifecare/auth-store.json`) and `PrismaAuthStore` (Postgres `AuthUser`/`AuthSession`/`VerificationCode`) are kept separate from the domain snapshot tables and are never sent to the browser.

### Authorization Enforcement Layers

Security does not rely on a single gate; checks run in layers:

1. **`proxy.ts` (Edge redirect convenience)** — checks for cookie presence on `/dashboard/*` and `/modules/*` and redirects cookieless browsers to `/login?next=...`. It is **not** a security boundary by itself.
2. **Server page guards (`lib/auth/dal.ts` + page-level checks)** — `requireViewer()` redirects missing sessions to `/login`. Pages additionally check `viewerHasPermission(viewer, ...)` or `viewerCanAccessModule(viewer, ...)` and `redirect` unauthorized roles (e.g., `/dashboard` for disallowed modules, or login for missing permission on admin pages).
3. **`ScopedShell` / per-page `tenantState`** — passes role-filtered `getSnapshot(viewer.activeOrgId, viewer.role)` into the shell so child components never receive unfiltered cross-role state.
4. **API route guards (`requireApiViewer`)** — returns JSON `401` when no valid session exists, and `403` when `permission` or `anyPermissions` requirements are not met. Only cookies modified in route handlers (`setSessionCookie`, `clearSessionCookie`) are written.
5. **Domain action RBAC (`executeAction` + domain services)** — `executeAction` enforces `canPerformAction(role, type)` (`ACTION_PERMISSION`, returning `403 FORBIDDEN`) and Radiologist `create_order` restricted to `RADIOLOGY` (`403 FORBIDDEN`). Domain services enforce tenant FK checks (`assertOrgEntity`) and `resultOrder` enforces `canResultOrderType` (Lab/Radiology/Pharmacy order-type isolation) — domain rejections throw inside `executeAction`'s `try/catch` and return HTTP `400` with `code: "ACTION_FAILED"` and a role-scoped `snapshot`.
6. **Platform vs tenant service checks (`service/platform`)** — re-checks `platform:manage` / `users:manage` / `tenant:manage` inside the service functions themselves, not just in route wrappers.

### Real-Time SSE Stream Security

- `GET /api/realtime/stream` requires a valid `lifecare_session` cookie resolved via `resolveViewerByToken`; unauthenticated requests receive `401` JSON.
- **Per-viewer event filtering (`shouldDeliver` in `app/api/realtime/stream/route.ts`)** runs on every broadcast message, evaluated against the `Viewer` snapshot from connection time (plus the 15s liveness re-check below):
  - `hello` and `heartbeat` → all connected clients.
  - `event` → non–Super Admins only when `event.orgId === viewer.orgId`. Super Admins receive all events when `activeOrgId === null`, and `event.orgId === activeOrgId` or `"platform"` when inside a hospital.
  - `control.tenant_created` → Super Admins only.
  - `control.tenant_updated` → all Super Admins, or users with `c.orgId === viewer.orgId`.
  - `control.access_changed` and `control.user_updated` → only the target user (`c.userId === viewer.userId`), Super Admins, or `HOSPITAL_ADMIN` in the same org (`c.orgId === viewer.orgId`). Regular staff in the same hospital **never** receive another staff member's `access_changed` or `user_updated` message.
  - `control.session_revoked` → if `c.userId` is set, only that `userId`; else if `c.orgId` is set, users in that `orgId` plus all Super Admins.
- **Continuous liveness check:** Every **15 seconds** (heartbeat tick) the stream re-resolves the session token via `resolveViewerByToken`. If the session was revoked, the user suspended, or the tenant suspended, it emits `session_revoked` and closes the stream after ~50 ms.

### Privilege and Billing Boundaries

- Self-service staff signup restricts roles to `SELF_SIGNUP_ROLES` (no `HOSPITAL_ADMIN`, no `SUPER_ADMIN`).
- Creating Super Admin users or granting the `SUPER_ADMIN` role requires Super Admin; granting non-hospital roles by a Hospital Admin is rejected.
- Hospital Admins can only manage (`view`, `create`, `patch`) users within `viewer.orgId`; attempting to modify another hospital's user returns `403`/`404`. Passing a foreign `orgId` on user creation is ignored (forced to `viewer.orgId`) for non–Super Admins.
- Users cannot change their own role through user management (`400`).
- `maxStaff` seat limits from the active plan are enforced when provisioning staff (`createManagedUser` checks active user count against `org.maxStaff`).
- Hospital Admins cannot modify `plan`, `subscriptionStatus`, `maxStaff`, `subscriptionEndsAt`, or `code` directly (except via `regenerateCode: true`); those fields are restricted to Super Admin.

---

## Production Security Configuration

Use this checklist for any deployment that handles real users or real hospital data.

### 1. Environment & Secrets

| Variable / Setting | Production Requirement |
| --- | --- |
| `NODE_ENV` | Must be `production` (enables `secure` cookies and disables `devCode` and `temporaryPassword` in responses). |
| `AUTH_SECRET` | **At least 32 random bytes**, hex/base64 encoded (e.g., `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Never use the `.env.example` placeholder. `authSecret()` accepts the value only when `length >= 16`; otherwise it logs a one-time console warning in production and uses `secret \|\| "lifecare-local-dev-secret-change-in-production"` (i.e., a short non-empty secret is still used verbatim, and an unset secret falls back to the hardcoded local dev string). |
| `DATABASE_URL` | Use a real PostgreSQL database with a least-privilege database user, TLS (`?sslmode=require` as required by your provider), and strong password. Rotate credentials regularly. |
| `APP_URL` | Exact public HTTPS origin (e.g., `https://his.yourdomain.com`) so email links cannot be poisoned to an attacker domain. |
| `SUPER_ADMIN_PASSWORD` | Change from the default `SuperAdmin@2026` before first exposure (or set strong `SUPER_ADMIN_*` env vars before seeding). |
| `DEMO_ACCOUNTS_ENABLED` | Set `"false"` for clean production deployments so demo hospital accounts with known passwords are not created. If demo accounts are ever enabled, immediately rotate `DEMO_ADMIN_PASSWORD` and `DEMO_ACCOUNT_PASSWORD`. |
| `.env` & `.lifecare/` | Never commit, never expose via web server static directories, and restrict filesystem permissions (`chmod 600` on `.env`). |

### 2. Delivery Channels Must Be Live (Critical)

- Configure working **SMTP** (`SMTP_HOST` or `SMTP_SERVICE` + credentials) and at least one real **SMS provider** (`Africa's Talking`, `Twilio`, or `Termii`).
- **Why this matters:** when SMTP or SMS credentials are absent, delivery falls back to **console logging of the full message body**, which includes verification codes and, for staff invitations, temporary passwords. In production you must never run on simulated delivery.

### 3. Network, Proxy & Abuse Controls

- Terminate TLS at a modern reverse proxy or load balancer (Nginx, Caddy, ALB) and redirect HTTP → HTTPS. Ensure `X-Forwarded-Proto` is correctly forwarded so Next.js understands the secure origin.
- Configure SSE proxying properly: keep `proxy_buffering off` / honor `X-Accel-Buffering: no` (already set by the stream route), and ensure idle read timeouts exceed the 15-second heartbeat interval.
- Add **edge rate limiting / WAF rules** (per IP and per account identifier) on:
  - `POST /api/auth/login` (credential stuffing and password brute force — code TTL/attempt limits do not throttle password logins at the app layer)
  - `POST /api/auth/signup`, `/api/auth/login-code`, `/api/auth/forgot-password`, `/api/auth/resend-code` (email/SMS pumping and cost-abuse prevention)
- Consider adding defense-in-depth HTTP response headers at your reverse proxy: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), and a tested Content Security Policy.

### 4. Operational Hygiene

- Keep dependencies updated (`pnpm outdated`, `pnpm audit`) and review Next.js security advisories promptly.
- Rotate `AUTH_SECRET` on suspicion of compromise — note that rotating `AUTH_SECRET` immediately invalidates all outstanding verification codes (users simply request new codes; existing session tokens remain valid because they are SHA-256 hashed and independent of `AUTH_SECRET`).
- Restrict `SUPER_ADMIN` accounts to as few humans as possible and monitor `/dashboard/audit` and Postgres logs for unusual cross-tenant or role-change activity.
- Back up PostgreSQL and test restores regularly. Encrypt backups at rest.

---

## Important Security Caveats

These are intentional design properties or current limits of the local setup that operators must understand:

1. **Local demo storage is for development only.** Without `DATABASE_URL`, data and auth records are persisted as JSON in `.lifecare/`. This is single-process, unencrypted-at-rest local storage — do not expose it on a shared/public host.
2. **Password login rate limiting is perimeter-level.** Built-in limits cover verification codes (TTL, attempts, resend cooldown), not password login attempts. Enforce IP/account login throttling at your reverse proxy/WAF.
3. **SMS/email delivery to user-supplied numbers.** Verification endpoints send SMS to the phone number provided during signup. Use WAF rate limits to prevent SMS pumping, and only send to verified/authorized numbers.
4. **`resolveAppRole` legacy mapping.** Legacy `StaffUser.role` strings (e.g., `CONSULTANT`, `SURGEON`) map to `DOCTOR` for display/mirroring, while authoritative authorization always comes from the `AuthUser.role` field on the authenticated session's user record.
5. **Bootstrap seeds demo hospitals in all environments.** `runBootstrap()` (`lib/data/provisioning.ts`, run once per server process via `ensurePlatformBootstrap()` from auth/snapshot entry points) **always** ensures the 3 demo hospital `Organization` rows (`KSH-LAGOS`, `MPH-ABUJA`, `SMH-PHC`) exist and populates each with demo domain data (`includeDemoData: true`) if it has zero departments — including in production. `DEMO_ACCOUNTS_ENABLED` only gates whether the **12 demo `AuthUser` login accounts** are created (`!isProd || DEMO_ACCOUNTS_ENABLED === "true"`). For a clean production database with no demo hospitals, remove those 3 organizations and their rows in PostgreSQL after bootstrap.
6. **Super Admin password generation on production bootstrap.** If no `SUPER_ADMIN_*` account exists yet in production and `SUPER_ADMIN_PASSWORD` is unset/empty, `runBootstrap()` generates a random temporary password and writes it to the server console (`[lifecare-bootstrap]`). Set a strong `SUPER_ADMIN_PASSWORD` before first production boot so credentials never need to be read from logs. Also note `runBootstrap()` creates Super Admin and demo accounts with `emailVerifiedAt`/`phoneVerifiedAt` pre-stamped.
7. **Postgres `@unique` constraint on `AuthUser.phone` with empty strings.** `AuthUser.phone` is `String @unique` in `prisma/contract.prisma` (not nullable), and `AuthStore.createUser` normalizes an omitted phone to `""` (empty string). In **file demo mode** (`MemoryAuthStore`) there is no database unique index on `phone`, so multiple phoneless accounts are fine. In **PostgreSQL mode**, Postgres enforces uniqueness on `""` like any other value — meaning **at most one `AuthUser` can have an empty phone**. Always supply a unique phone number when provisioning users in PostgreSQL mode (self-signup already requires a valid phone). A unique-constraint violation surfaces as a `500` error from `POST /api/platform/users` rather than the friendly `409` email-conflict message.

---

## Security Scope

### In Scope
- Bypassing authentication or session validation (`lifecare_session`, `/api/auth/*`).
- Cross-tenant data reads, writes, or aggregate/KPI leakage (including via `/api/state`, `/api/actions`, module pages, audit APIs, or SSE).
- Privilege escalation (self-assigning `HOSPITAL_ADMIN` / `SUPER_ADMIN`, modifying other tenants' users, bypassing Hospital Admin vs Super Admin billing restrictions).
- Verification code weaknesses (predictability, brute-force bypass of 5-attempt lock, TTL bypass, replay, cross-purpose reuse, `devCode` leakage when `NODE_ENV=production`).
- Password reset / change flaws (session revocation bypass, user enumeration where not intended).
- Stored/reflected XSS, CSRF on state-changing endpoints, SSRF in integration/SMS/mail paths, or SQL injection via Prisma 8 queries.

### Out of Scope (Unless Chained to a Demonstrable Vulnerability)
- Missing HTTP response headers on a localhost development server (though recommended for production).
- Brute-force or volumetric DDoS attacks without a bypass of the 5-attempt code lockout or 60s cooldown.
- Reports based solely on outdated dependencies without a working exploit path in this project.
- Social engineering of maintainers, users, or hosting providers.
- Vulnerabilities in third-party providers themselves (SMTP hosts, SMS aggregators, Next.js/Prisma upstream) — report those upstream, though we appreciate a heads-up if Lifecare is affected and may need configuration changes.

---

## Safe Harbor for Security Researchers

We support good-faith security research conducted in accordance with this policy. When you:

- Make a good-faith effort to avoid privacy violations, data destruction, and service disruption;
- Report findings promptly and privately to the contacts above and give us reasonable time to remediate before public disclosure; and
- Use only synthetic/test data on your own local instance (or minimal non-destructive proofs on systems you are explicitly authorized to test),

we will not pursue or support legal action against you for accidental, good-faith violations of this policy arising from your research. Thank you for helping keep hospitals and patients safe.
