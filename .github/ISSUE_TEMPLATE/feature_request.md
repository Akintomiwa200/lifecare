---
name: Feature request
about: Propose a new capability, module workflow, integration, or RBAC/SaaS enhancement
title: "feat: "
labels: enhancement
assignees: ""
---

> Please **do not** include real patient health information, credentials, or private tenant data.

## Problem Statement

<!-- What hospital workflow, SaaS operational need, or developer pain point does this solve? Who experiences it? -->

## Proposed Solution

<!-- Describe the behavior, screens, API endpoints, or data model changes you envision. -->

## Affected Roles and Permissions

<!-- Check all roles whose experience or permissions would change. -->

- [ ] `SUPER_ADMIN` (SaaS Owner / Platform Overview)
- [ ] `HOSPITAL_ADMIN` (hospital-scoped admin)
- [ ] Clinical roles (`DOCTOR`, `NURSE`)
- [ ] Diagnostic / pharmacy roles (`PHARMACIST`, `LAB_TECHNICIAN`, `RADIOLOGIST`)
- [ ] Front office / finance roles (`RECEPTIONIST`, `CASHIER`, `ACCOUNTANT`)

<!-- List any new permissions (`lib/auth/permissions.ts`), `ROLE_MODULES` slugs, `ROLE_TABLES` visibility, or `ACTION_PERMISSION` entries required. -->

## Multi-Tenancy and Isolation Considerations

<!-- How must data and events stay isolated per hospital (`orgId`)? Any cross-tenant Super Admin visibility needed? Any SSE `control` or `event` messages involved? -->

## Domain and Module Placement

<!-- Which domain does this belong to (`patient`, `clinical`, `it-core`, `commercial`) and which module slug (or new module)?
If it adds a domain action, describe its Zod fields and which domain service (`service/domains/*`) should own it. -->

## Database / Prisma Impact

- [ ] No schema change
- [ ] New or modified model/field in `prisma/contract.prisma` (requires `pnpm contract:emit` and schema update/migration)
- [ ] New `LifecareState` table (also touches `adapter.ts`, `ROLE_TABLES`, `seed-data.ts`, provisioning)

## Alternatives Considered

<!-- What workarounds or alternative designs exist, and why is this proposal preferable? -->

## Additional Context

<!-- Mockups, external interoperability standards (HL7/FHIR/DICOM/SSO), references, or links. -->
