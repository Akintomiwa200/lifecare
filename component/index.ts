// Shared design system
export { Badge, Button, DataTable, Field, Panel, PrimaryButton, SecondaryButton, StatCard, inputClass, textareaClass } from "./ui";

// Data driven visualizations. `*View` components accept data directly;
// the shorter wrappers read from the Lifecare live provider.
export { OccupancyPanel, OccupancyView, RevenueMixPanel, RevenueMixView, ThroughputChart, ThroughputChartView, type OccupancyPoint, type RevenueCategory, type ThroughputPoint } from "./dashboard/charts";
export { ActivityFeed, DomainHealth } from "./dashboard/activity-feed";
export { ActionForms } from "./dashboard/action-forms";
export { AppShell } from "./shared/app-shell";
export { ThemeContext, ThemeProvider, useTheme, type ThemeContextValue } from "./shared/theme-provider";
export { ThemeSwitcher } from "./shared/theme-switcher";
export { ThemeSettingsPanel } from "./shared/theme-panel";
export { DashboardShell } from "./dashboard/dashboard-shell";
export { ExecutiveDashboard } from "./dashboard/executive-dashboard";
export { ModuleWorkspace } from "./modules/module-workspace";

// Marketing site components
export * from "./home";
