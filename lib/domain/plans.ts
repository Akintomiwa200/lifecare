export type PlanId = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  monthlyPriceCents: number;
  maxStaff: number;
  description: string;
  features: readonly string[];
};

export const PLANS: readonly PlanDefinition[] = [
  {
    id: "STARTER",
    name: "Starter",
    monthlyPriceCents: 9900,
    maxStaff: 30,
    description: "For clinics and small hospitals digitising core workflows.",
    features: [
      "Up to 30 staff accounts",
      "Patient registration & appointments",
      "Outpatient EMR & basic pharmacy",
      "Cashier billing & standard reports",
      "Email + SMS verification codes",
    ],
  },
  {
    id: "PROFESSIONAL",
    name: "Professional",
    monthlyPriceCents: 29900,
    maxStaff: 100,
    description: "For growing multi-department hospitals and diagnostic centres.",
    features: [
      "Up to 100 staff accounts",
      "Full EMR, IPD, ICU & theatre workflows",
      "LIS / RIS / PACS interoperability bridges",
      "Claims, insurance & purchasing modules",
      "Real-time multi-screen live updates",
      "Priority support",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    monthlyPriceCents: 79900,
    maxStaff: 500,
    description: "For hospital groups, teaching hospitals and health systems.",
    features: [
      "Up to 500 staff accounts",
      "Unlimited hospital branches & departments",
      "Custom integrations & data migration",
      "Advanced analytics & executive BI",
      "Dedicated uptime & onboarding SLA",
      "Custom security & audit retention",
    ],
  },
];

export function normalizePlan(value: string | null | undefined): PlanId {
  const upper = (value ?? "").toUpperCase();
  if (upper === "STARTER" || upper === "PROFESSIONAL" || upper === "ENTERPRISE") return upper;
  return "PROFESSIONAL";
}

export function getPlan(value: string | null | undefined): PlanDefinition {
  const id = normalizePlan(value);
  return PLANS.find((p) => p.id === id) ?? PLANS[1];
}
