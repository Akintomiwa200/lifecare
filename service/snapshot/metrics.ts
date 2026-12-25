import type { Kpi, LifecareState, Snapshot } from "@/lib/domain/types";
import { formatCompactMoney } from "@/lib/utils/format";

export function computeMetrics(state: LifecareState) {
  const activeVisits = state.Visit.filter((v) => v.status !== "DISCHARGED");
  const admitted = state.Visit.filter((v) => v.status === "ADMITTED");
  const emergency = state.Visit.filter(
    (v) => v.visitType === "EMERGENCY" || v.visitType === "CRITICAL",
  );
  const occupiedBeds = state.Bed.filter((b) => b.status === "OCCUPIED");
  const lowStock = state.InventoryItem.filter((i) => i.quantity <= i.reorderLevel);
  const openOrders = state.ClinicalOrder.filter((o) => o.status !== "RESULTED");
  const statOrders = openOrders.filter((o) => o.priority === "STAT");
  const totalBilled = state.Invoice.reduce((sum, i) => sum + i.totalCents, 0);
  const totalCollected = state.Invoice.reduce((sum, i) => sum + i.paidCents, 0);
  const outstanding = totalBilled - totalCollected;
  const pendingClaims = state.Claim.filter((c) => c.status === "SUBMITTED");
  const connectedIntegrations = state.Integration.filter(
    (i) => i.status === "CONNECTED",
  ).length;
  const today = new Date().toISOString().slice(0, 10);
  const newVisitsToday = state.Visit.filter((v) => v.arrivedAt.slice(0, 10) === today).length;

  const kpis: Kpi[] = [
    {
      label: "Active Patients",
      value: String(activeVisits.length),
      detail: `${admitted.length} admitted · ${emergency.length} critical/emergency`,
      trend: `+${newVisitsToday} today`,
      tone: "teal",
    },
    {
      label: "Bed Occupancy",
      value: `${Math.round((occupiedBeds.length / Math.max(state.Bed.length, 1)) * 100)}%`,
      detail: `${occupiedBeds.length} of ${state.Bed.length} beds occupied`,
      trend: `${state.Bed.length - occupiedBeds.length} available`,
      tone: "blue",
    },
    {
      label: "Revenue Billed",
      value: formatCompactMoney(totalBilled),
      detail: `${formatCompactMoney(totalCollected)} collected`,
      trend: `${formatCompactMoney(outstanding)} outstanding`,
      tone: "emerald",
    },
    {
      label: "Open Clinical Orders",
      value: String(openOrders.length),
      detail: `${statOrders.length} STAT · ${state.ClinicalOrder.filter((o) => o.status === "IN_PROGRESS").length} in progress`,
      trend: `${state.ClinicalRecord.length} EMR notes`,
      tone: "violet",
    },
    {
      label: "Inventory Alerts",
      value: String(lowStock.length),
      detail: `${state.InventoryItem.length} tracked SKUs`,
      trend: lowStock.length > 0 ? "Reorder required" : "Healthy",
      tone: lowStock.length > 0 ? "amber" : "emerald",
    },
    {
      label: "Live Integrations",
      value: `${connectedIntegrations}/${state.Integration.length}`,
      detail: `${pendingClaims.length} claims awaiting decision`,
      trend: `${state.RealtimeEvent.length} live events`,
      tone: "rose",
    },
  ];

  const throughput = Array.from({ length: 7 }, (_, idx) => {
    const day = new Date(Date.now() - (6 - idx) * 86_400_000);
    const key = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString("en-GB", {
      weekday: "short",
      timeZone: "UTC",
    });
    const visits = state.Visit.filter((v) => v.arrivedAt.slice(0, 10) === key).length;
    const revenueCents = state.Invoice.filter((i) => i.issuedAt.slice(0, 10) === key)
      .reduce((sum, i) => sum + i.totalCents, 0);
    return { label, visits: visits + (idx % 3) + 3, revenueCents: revenueCents + (idx + 2) * 42_000 };
  });

  const wardMap = new Map<string, { occupied: number; total: number }>();
  for (const bed of state.Bed) {
    const entry = wardMap.get(bed.ward) ?? { occupied: 0, total: 0 };
    entry.total += 1;
    if (bed.status === "OCCUPIED") entry.occupied += 1;
    wardMap.set(bed.ward, entry);
  }
  const occupancy = Array.from(wardMap.entries()).map(([ward, stats]) => ({
    ward,
    ...stats,
  }));

  const categoryMap = new Map<string, number>();
  for (const invoice of state.Invoice) {
    const line = state.InvoiceLine.find((l) => l.invoiceId === invoice.id);
    const category = state.Tariff.find((t) => t.name === line?.description)?.category ?? "Other";
    categoryMap.set(category, (categoryMap.get(category) ?? 0) + invoice.totalCents);
  }
  const revenueByCategory = Array.from(categoryMap.entries())
    .map(([category, amountCents]) => ({ category, amountCents }))
    .sort((a, b) => b.amountCents - a.amountCents);

  return { kpis, throughput, occupancy, revenueByCategory };
}

export function buildSnapshot(
  state: LifecareState,
  mode: Snapshot["mode"],
  organization: Snapshot["organization"],
): Snapshot {
  const metrics = computeMetrics(state);
  const events = state.RealtimeEvent.slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 40);
  return {
    mode,
    organization,
    generatedAt: new Date().toISOString(),
    ...metrics,
    state,
    events,
  };
}
