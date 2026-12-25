# lifecare — Ksatria HIS & Healthcare-as-a-Service

A unified, real-time hospital and healthcare-as-a-service platform built with Next.js 16, React 19, and **Prisma ORM 8 + PostgreSQL**. All four domains operate on one shared data contract and one live event bus.

## Root layout

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router: executive dashboard, 30 module routes, SSE + REST API handlers |
| `component/` | Dashboard shell, live SSE provider, charts, tables, action forms, activity stream |
| `lib/` | Domain/module registry, shared types, formatters, Prisma 8 data adapter, real-time bus, seed dataset |
| `service/` | Domain workflows (patient administration, clinical, commercial, IT core), metrics, Zod-validated action dispatcher |
| `prisma/` | Prisma 8 PSL `contract.prisma`, emitted `contract.json` / `contract.d.ts`, typed `db.ts` |
| `scripts/` | PostgreSQL seed script |

## Integrated domains & modules

- **Patient Administration (8):** Patient Profile, Pharmacy, Catalogue, Bed Management, Registration, Warehouse & Inventory, Online Registration, Healthcare CRM
- **Clinical / EMR & Care Delivery (8):** Critical Care, Diagnostic Support, Emergency, Electronic Medical Record, Outpatient, Operating Theatre, Delivery Room, Inpatient
- **IT Core (8):** Analytics, Configuration, Security, Data Migration, Dev Ops, Financial Integration, LIS Integration, RIS Integration
- **Commercial (5 + Dashboard):** Purchasing, Cashier & Patient Billing, Claim, Tariff Management, Dashboard

## Real-time architecture

1. Every mutation goes through `service/index.ts` (`executeAction`), which validates the payload with Zod, persists via `lib/adapter.ts` (Prisma 8 on PostgreSQL), writes a `RealtimeEvent` row, and emits it on `lib/event-bus.ts`.
2. When `DATABASE_URL` is set, the bus publishes events with PostgreSQL `LISTEN/NOTIFY` (`pg_notify('lifecare_events', ...)`), so multiple browser clients and multiple server processes stay in sync.
3. `GET /api/realtime/stream` streams those events over Server-Sent Events (SSE) to the browser. `LiveProvider` updates the live activity feed and refreshes the snapshot from `GET /api/state`.
4. Without `DATABASE_URL`, the app runs in **demo mode** with an in-memory store persisted to `.lifecare/demo-state.json`, so the entire platform is explorable immediately.

## Getting started

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Open `http://localhost:3000`.

### PostgreSQL setup (Prisma 8)

Start PostgreSQL 18 with Docker (or point `DATABASE_URL` at any PostgreSQL >= 15):

```bash
docker compose up -d
pnpm contract:emit
pnpm db:init
pnpm db:seed
pnpm dev
```

Useful commands:

- `pnpm contract:emit` — regenerate `prisma/contract.json` and `prisma/contract.d.ts` after editing `prisma/contract.prisma`
- `pnpm db:init` — bootstrap a fresh database to match the emitted contract
- `pnpm db:update` — update an existing database schema to match the contract
- `pnpm db:verify` — verify the live schema and contract signature
- `pnpm db:seed` — populate all 20 models with demo hospital data (idempotent)
- `pnpm skills:sync` — sync Prisma 8 agent skills

For schema changes after bootstrap, use `pnpm prisma migration plan --name <change>` followed by `pnpm prisma db migrate`.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/state` | Complete live snapshot: KPIs, all 20 tables, events, charts |
| `GET /api/realtime/stream` | SSE event stream (`hello`, `event`, `heartbeat`) |
| `POST /api/actions` | Zod-validated transactional domain actions; persists and broadcasts a real-time event |

Supported action types: `register_patient`, `create_visit`, `update_visit_status`, `assign_bed`, `release_bed`, `book_appointment`, `confirm_appointment`, `create_order`, `result_order`, `add_emr_note`, `adjust_inventory`, `create_invoice`, `record_payment`, `submit_claim`, `create_purchase_order`, `update_setting`, `sync_integration`.
