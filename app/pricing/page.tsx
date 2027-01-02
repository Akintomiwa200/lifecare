import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { Navbar } from "@/component/home/navbar";
import { Footer } from "@/component/home/footer";
import { PageHero } from "@/component/home/page-hero";
import { ActionBanner } from "@/component/home/primitives";
import { PLANS } from "@/lib/domain/plans";
import { formatMoney } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Pricing · lifecare",
  description:
    "Transparent monthly SaaS plans for clinics, growing hospitals, and health systems. Start with a 14-day full-feature free trial.",
};

const COMPARISON_ROWS: { label: string; values: readonly (string | boolean)[] }[] = [
  { label: "Staff accounts included", values: ["Up to 30", "Up to 100", "Up to 500"] },
  { label: "Hospital branches", values: ["1 hospital", "1 hospital + departments", "Unlimited branches"] },
  { label: "Patient registration & appointments", values: [true, true, true] },
  { label: "Outpatient EMR & basic pharmacy", values: [true, true, true] },
  { label: "Full EMR, IPD, ICU & theatre workflows", values: [false, true, true] },
  { label: "LIS / RIS / PACS interoperability bridges", values: [false, true, true] },
  { label: "Insurance claims, purchasing & supplier modules", values: [false, true, true] },
  { label: "Real-time multi-screen live updates", values: [false, true, true] },
  { label: "Custom integrations, data migration & executive BI", values: [false, false, true] },
  { label: "Dedicated onboarding & uptime SLA", values: [false, false, true] },
  { label: "Support", values: ["Standard support", "Priority support", "Dedicated SLA & security review"] },
];

const FAQS = [
  {
    q: "How does the 14-day free trial work?",
    a: "Every new hospital workspace starts with a 14-day full-feature trial. You register your hospital, verify your email, and can immediately invite staff with your hospital join code and test workflows before committing to a plan.",
  },
  {
    q: "How are staff limits counted?",
    a: "Limits apply to active staff accounts within your hospital tenant (for example 30 on Starter or 100 on Professional). Hospital Administrators manage staff approvals, role assignments, and deactivation directly from the Staff & Approvals page.",
  },
  {
    q: "Can I upgrade or downgrade my plan later?",
    a: "Yes. Plans can be adjusted as your hospital grows. Super Admins and authorised billing administrators manage plan tiers, subscription status, and renewals from the Subscriptions area.",
  },
  {
    q: "Is my hospital's data separated from other hospitals?",
    a: "Yes. Lifecare is multi-tenant with server-side organisation scoping on every read and write, role-based access control (RBAC) for all 10 roles, and cross-entity checks that prevent linking records across hospitals.",
  },
  {
    q: "What currency are prices shown in?",
    a: "Prices are listed in USD per hospital per month. For annual agreements, multi-branch deployments, or local currency invoicing, contact our team through the Contact Us page for a tailored quote.",
  },
];

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main className="bg-theme-bg text-theme-ink">
        <PageHero
          eyebrow="Pricing"
          badge="14-day free trial · No commitment"
          title={
            <>
              Simple plans that grow with{" "}
              <span className="text-theme-accent-strong">your hospital.</span>
            </>
          }
          description="Transparent monthly pricing per hospital tenant. Every plan includes tenant-isolated data, role-based access control, OTP-verified login, and a 14-day full-feature trial."
          primaryAction={{ label: "Start free trial", href: "/signup?plan=PROFESSIONAL" }}
          secondaryAction={{ label: "Talk to our team", href: "/contact" }}
        />

        {/* Plan cards */}
        <section className="px-4 pb-16 sm:px-8 sm:pb-20" aria-label="Subscription plans">
          <div className="mx-auto grid max-w-6xl items-stretch gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const popular = plan.id === "PROFESSIONAL";
              return (
                <article
                  key={plan.id}
                  className={`relative flex flex-col rounded-[28px] border p-7 shadow-[0_20px_50px_-36px_rgba(31,36,42,0.35)] sm:p-8 ${
                    popular
                      ? "border-theme-primary bg-white ring-2 ring-theme-primary/25"
                      : "border-theme-border-strong bg-white"
                  }`}
                >
                  {popular && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-theme-primary px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-sm">
                      Most popular
                    </span>
                  )}

                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-xl font-semibold text-theme-ink">{plan.name}</h2>
                    <span className="rounded-full bg-theme-surface-soft px-3 py-1 text-[11px] font-semibold text-theme-body">
                      Up to {plan.maxStaff} staff
                    </span>
                  </div>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-5xl font-semibold tracking-tight text-theme-ink">
                      {formatMoney(plan.monthlyPriceCents)}
                    </span>
                    <span className="text-sm font-medium text-theme-muted">/ month</span>
                  </div>
                  <p className="mt-1 text-xs text-theme-muted">Per hospital tenant · billed monthly</p>

                  <p className="mt-4 text-sm leading-6 text-theme-body">{plan.description}</p>

                  <ul className="mt-6 flex-1 space-y-3 border-t border-theme-border pt-6 text-sm text-theme-body">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <Check size={17} className="mt-0.5 shrink-0 text-theme-primary" strokeWidth={2.5} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <Link
                      href={`/signup?plan=${plan.id}`}
                      className={`inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 ${
                        popular
                          ? "bg-theme-primary text-white shadow-sm hover:bg-theme-primary-hover"
                          : "border border-theme-border-strong bg-theme-surface-soft text-theme-ink hover:bg-theme-surface-tint"
                      }`}
                    >
                      Start {plan.name} trial
                    </Link>
                    <p className="mt-3 text-center text-[11px] text-theme-muted">
                      14-day free trial included
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Comparison table */}
        <section className="bg-theme-surface-soft px-4 py-16 sm:px-8 sm:py-20" aria-labelledby="compare-plans-heading">
          <div className="mx-auto max-w-5xl">
            <h2 id="compare-plans-heading" className="text-2xl font-semibold tracking-tight text-theme-ink sm:text-3xl">
              Compare plans side by side
            </h2>
            <p className="mt-2 text-sm text-theme-body">All prices in USD per hospital tenant per month.</p>
            <div className="mt-7 overflow-x-auto rounded-[24px] border border-theme-border-strong bg-white shadow-sm">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-theme-border bg-theme-surface-muted/60">
                    <th scope="col" className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-theme-muted">
                      Capability
                    </th>
                    {PLANS.map((plan) => (
                      <th key={plan.id} scope="col" className="px-5 py-4">
                        <div className="text-sm font-semibold text-theme-ink">{plan.name}</div>
                        <div className="mt-0.5 text-xs font-normal text-theme-muted">
                          {formatMoney(plan.monthlyPriceCents)}/mo
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="border-b border-theme-border last:border-b-0">
                      <th scope="row" className="px-5 py-3.5 text-xs font-medium text-theme-body sm:text-sm">
                        {row.label}
                      </th>
                      {row.values.map((value, idx) => (
                        <td key={`${row.label}-${PLANS[idx].id}`} className="px-5 py-3.5 text-xs text-theme-body sm:text-sm">
                          {typeof value === "boolean" ? (
                            value ? (
                              <Check size={17} className="text-theme-primary" strokeWidth={2.6} aria-label="Included" />
                            ) : (
                              <Minus size={16} className="text-slate-300" aria-label="Not included" />
                            )
                          ) : (
                            <span className={idx === 1 ? "font-medium text-theme-ink" : ""}>{value}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-16 sm:px-8 sm:py-20" aria-labelledby="pricing-faq-heading">
          <div className="mx-auto max-w-3xl">
            <h2 id="pricing-faq-heading" className="text-center text-2xl font-semibold tracking-tight text-theme-ink sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 space-y-3">
              {FAQS.map((faq, i) => (
                <details
                  key={faq.q}
                  open={i === 0}
                  className="group rounded-2xl border border-theme-border-strong bg-white px-5 py-4 shadow-[0_8px_24px_-22px_rgba(31,36,42,0.25)]"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-theme-ink sm:text-base">
                    <span>{faq.q}</span>
                    <span aria-hidden="true" className="text-lg font-normal text-theme-muted transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-theme-body">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <ActionBanner
              eyebrow="Need a custom rollout?"
              title="Multi-hospital group or custom integration?"
              description="Tell us your branch count, staff numbers, and integration needs — we will put together a tailored onboarding plan."
              action={{ label: "Contact sales", href: "/contact" }}
            />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
