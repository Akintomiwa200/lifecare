/** Stable application-service API consumed by routes and server components. */
export { adapter, executeAction, getSnapshot, isActionType, actionSchema } from "./actions";
export type { ActionInput } from "./actions";
export { getModule } from "@/lib/domain/domains";
export { computeMetrics, buildSnapshot } from "./snapshot/metrics";
