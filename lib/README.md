# `lib/`

Infrastructure and shared domain definitions live here. Import concrete modules from their folders; `@/lib` is the public barrel for general use.

- `domain/`: Lifecare entity types and module/domain metadata.
- `data/`: Postgres and demo adapters plus demo seed data. The demo adapter waits for its persisted state to load before serving reads or writes.
- `realtime/`: process-local subscribers plus PostgreSQL `LISTEN`/`NOTIFY` transport. Listener connections retry with bounded backoff and signal connected clients after recovery.
- `utils/`: formatting and display helpers.

In Postgres mode, action services save each event to `RealtimeEvent`, publish it locally, then notify other app processes through PostgreSQL. The SSE route forwards bus messages to browsers. In demo mode, updates are live within the current server process and persisted in `.lifecare/demo-state.json`.
