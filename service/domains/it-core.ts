import { adapter, getOrganization } from "@/lib/data/adapter";
import { makeEvent } from "@/lib/realtime/event-bus";
import type { Integration, RealtimeEvent } from "@/lib/domain/types";

export async function updateSetting(
  key: string,
  value: string,
): Promise<{ event: RealtimeEvent }> {
  const org = await getOrganization();
  const settings = await adapter.all("ConfigSetting");
  const existing = settings.find((s) => s.key === key);
  if (existing) {
    await adapter.patch("ConfigSetting", existing.id, {
      value,
      updatedAt: new Date().toISOString(),
    });
  } else {
    await adapter.insert("ConfigSetting", {
      orgId: org.id,
      key,
      value,
      category: "GENERAL",
      updatedAt: new Date().toISOString(),
    });
  }
  return {
    event: makeEvent({
      orgId: org.id,
      domain: "it-core",
      module: "configuration",
      action: "UPDATE_SETTING",
      entityType: "ConfigSetting",
      entityId: existing?.id ?? key,
      summary: `Setting ${key} updated to "${value}"`,
      actor: "System Administrator",
    }),
  };
}

export async function syncIntegration(
  integrationId: string,
): Promise<{ integration: Integration; event: RealtimeEvent }> {
  const org = await getOrganization();
  const integration = await adapter.patch("Integration", integrationId, {
    status: "CONNECTED",
    lastSyncAt: new Date().toISOString(),
  });
  if (!integration) throw new Error("Integration not found");
  return {
    integration,
    event: makeEvent({
      orgId: org.id,
      domain: "it-core",
      module:
        integration.type === "LIS"
          ? "lis-integration"
          : integration.type === "RIS"
            ? "ris-integration"
            : integration.type === "FINANCIAL"
              ? "financial-integration"
              : "dev-ops",
      action: "SYNC_INTEGRATION",
      entityType: "Integration",
      entityId: integration.id,
      summary: `${integration.name} synchronized and healthy`,
      actor: "lifecare-core",
    }),
  };
}
