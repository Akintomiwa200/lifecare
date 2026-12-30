---
name: Bug report
about: Report a reproducible bug in Lifecare (dashboard, modules, auth, RBAC, multi-tenancy, or realtime)
title: "fix: "
labels: bug
assignees: ""
---

> **Security or cross-tenant data leak?** Do **not** file a public issue for exploitable vulnerabilities — follow the private reporting process in [SECURITY.md](../../SECURITY.md). Never include real patient data (PHI), passwords, session cookies, or API keys in this issue.

## Summary

<!-- A clear, concise description of what the bug is. -->

## Environment

- **OS:** <!-- e.g. Windows 11, macOS 15, Ubuntu 24.04 -->
- **Node.js version:** <!-- output of `node -v` (minimum >=20.9.0) -->
- **pnpm version:** <!-- output of `pnpm -v` -->
- **Storage mode:** <!-- Local demo mode (`.lifecare/*.json`, `DATABASE_URL` unset) OR PostgreSQL (`DATABASE_URL` set) -->
- **Browser (if UI issue):** <!-- e.g. Chrome 131, Firefox 133 -->
- **Commit / branch:** <!-- e.g. main @ a1d345f -->

## Actor and Tenant Context

<!-- These fields are essential for RBAC and multi-tenant bugs. -->

- **Logged-in role:** <!-- SUPER_ADMIN / HOSPITAL_ADMIN / DOCTOR / NURSE / PHARMACIST / LAB_TECHNICIAN / RADIOLOGIST / RECEPTIONIST / CASHIER / ACCOUNTANT -->
- **Account status:** <!-- ACTIVE / PENDING (for approval-flow bugs) -->
- **Tenant context (for Super Admin):** <!-- Platform Overview (`activeOrgId: null`) OR inside a hospital workspace (`activeOrgId` set) -->
- **Hospital join code (demo only):** <!-- e.g. KSH-LAGOS, MPH-ABUJA, SMH-PHC, or a newly created code -->

## Steps to Reproduce

1.
2.
3.

<!-- If the bug is in an API endpoint, paste a minimal curl/HTTP request with secrets redacted: -->
```http
POST /api/...
Cookie: lifecare_session=<redacted>
Content-Type: application/json

{}
```

## Expected Behavior

<!-- What should have happened (HTTP status, redirect target, visible sidebar items, filtered tables/KPIs)? -->

## Actual Behavior

<!-- What actually happened (HTTP status, `code`/`message` in JSON body, wrong redirect, missing/extra data)? -->

## Logs / Screenshots

<details>
<summary>Server or browser console output (redact secrets and PHI)</summary>

```text
(paste logs here)
```

</details>

## Possible Cause / Additional Context

<!-- Optional: suspect files, related permissions (`ACTION_PERMISSION`, `ROLE_MODULES`, `ROLE_TABLES`), or workarounds. -->
