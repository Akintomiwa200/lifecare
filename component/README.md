# Component library

Use the folders by purpose: `home/` contains marketing pages, `shared/` contains app-wide providers and shell wiring, `ui/` contains design-system pieces, `dashboard/` contains the operational dashboard, and `modules/` contains module workspaces. Import stable, reusable UI pieces from `@/component` or from `@/component/ui`. Components that display live Lifecare data use `LiveProvider` through `AppShell`; the `*View` chart variants accept ordinary data props and can be used in other layouts.

## Shared UI

- `Button` supports primary, secondary, ghost, and danger styles, three sizes, normal button attributes, or a link `href`. `PrimaryButton` and `SecondaryButton` remain available for existing forms.
- `Panel` accepts any title and action content, optional subtitle, header/body classes, padding, and standard section attributes.
- `StatCard` accepts a label, any value/detail/trend content, optional icon, and a class override.
- `Badge` accepts a status value, explicit tone, optional dot, and class override.
- `DataTable` supports custom rendered columns, row keys, compact or comfortable density, stripes, an empty state, and bounded or unbounded height.
- `Field` supports linked labels, required indicators, helper text, and error text. `inputClass` and `textareaClass` provide matching control styles.

## Data and app components

`ThroughputChartView`, `OccupancyView`, and `RevenueMixView` accept data directly plus title, subtitle, and class overrides. Their shorter chart wrappers read current values from `useLifecare`, so render those inside `AppShell`.

`Navbar` and `Footer` accept brand, links, calls to action, descriptions, and layout class overrides. `HeroSection`, `HospitalDashboardPreview`, `ContentSection`, `SectionHeading`, `FeatureCard`, and `ActionBanner` provide composable marketing blocks.

`ActivityFeed`, `DomainHealth`, `ActionForms`, `ExecutiveDashboard`, and `ModuleWorkspace` are application features that depend on Lifecare domain data. They expose focused configuration props where the behavior is meaningful; domain-specific behavior stays in those components rather than being hidden behind an overly generic interface.
