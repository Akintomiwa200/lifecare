# `service/`

`service/index.ts` is the stable server API used by route handlers and server components.

- `actions/`: validates an action request, dispatches it to the correct domain service, records its realtime event, and returns the updated snapshot.
- `domains/`: patient administration, clinical, commercial, and IT core use cases.
- `snapshot/`: KPI and chart data derived from persisted state.

Keep HTTP request and response handling in `app/api/*/route.ts`. Keep live transport details in `lib/realtime/`; domain actions should emit typed events through that shared infrastructure after their data write succeeds.
