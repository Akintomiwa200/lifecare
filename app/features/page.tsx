import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BarChart3, HeartPulse, ServerCog, Users } from "lucide-react";
import { Navbar } from "@/component/home/navbar";
import { Footer } from "@/component/home/footer";
import { PageHero } from "@/component/home/page-hero";
import { FeaturesSection } from "@/component/home/features-section";
import { ActionBanner } from "@/component/home/primitives";
import { HospitalDashboardPreview } from "@/component/home/hero";
import { DOMAINS, MODULES, type DomainId } from "@/lib/domain/domains";
import { APP_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Features · lifecare",
  description:
    "Explore 29 hospital modules across patient administration, clinical EMR, IT core, and commercial operations — with 10 role-based workspaces.",
};

const DOMAIN_ICONS: Record<DomainId, typeof Users> = {
  patient: Users,
  clinical: HeartPulse,
  "it-core": ServerCog,
  commercial: BarChart3,
};

export default function FeaturesPage() {
  return (
    <>
      <Navbar />
      <main className="bg-theme-bg text-theme-ink">
        <PageHero
          eyebrow="Features"
          badge={`${MODULES.length} integrated HIS modules`}
          title={
            <>
              Every workflow your hospital runs,{" "}
              <span className="text-theme-accent-strong">in one place.</span>
            </>
          }
          description="From front-desk registration and bedside care to laboratory bridges, pharmacy stock, insurance claims, and executive analytics — Lifecare connects all four hospital domains on one live platform."
          primaryAction={{ label: "Start 14-day free trial", href: "/signup" }}
          secondaryAction={{ label: "View pricing plans", href: "/pricing" }}
        />

        <FeaturesSection />

        {/* Domain & module explorer */}
        <section className="bg-theme-surface-soft px-4 py-16 sm:px-8 sm:py-24" aria-labelledby="modules-explorer-heading">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-theme-accent-strong">Module directory</p>
                <h2 id="modules-explorer-heading" className="mt-3 text-3xl font-semibold tracking-tight text-theme-ink sm:text-4xl">
                  Four domains. {MODULES.length} purpose-built modules.
                </h2>
                <p className="mt-3 text-base leading-7 text-theme-body">
                  Select any module to open it in Lifecare (sign-in required for hospital staff). Module access follows each user&apos;s role permissions automatically.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-theme-border-strong bg-white px-4 py-2 text-xs font-semibold text-theme-ink transition hover:bg-theme-surface-tint"
              >
                Open dashboard <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 space-y-6">
              {DOMAINS.map((domain) => {
                const Icon = DOMAIN_ICONS[domain.id];
                return (
                  <article
                    key={domain.id}
                    className="rounded-[28px] border border-theme-border-strong bg-white p-6 shadow-[0_16px_40px_-32px_rgba(31,36,42,0.3)] sm:p-8"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-theme-surface-tint text-theme-accent-strong">
                          <Icon size={23} aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-theme-muted">
                            {domain.shortName} · {domain.modules.length} modules
                          </p>
                          <h3 className="mt-1 text-xl font-semibold text-theme-ink sm:text-2xl">{domain.name}</h3>
                          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-theme-body">{domain.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {domain.modules.map((mod) => (
                        <Link
                          key={mod.slug}
                          href={`/modules/${mod.domain}/${mod.slug}`}
                          className="group flex items-start justify-between gap-3 rounded-2xl border border-theme-border bg-theme-surface-soft/60 p-4 transition hover:border-theme-primary hover:bg-white hover:shadow-sm"
                        >
                          <div>
                            <div className="text-sm font-semibold text-theme-ink group-hover:text-theme-ink">{mod.name}</div>
                            <p className="mt-1 text-xs leading-5 text-theme-muted">{mod.description}</p>
                          </div>
                          <ArrowUpRight
                            size={15}
                            className="mt-0.5 shrink-0 text-theme-muted transition group-hover:text-theme-accent-strong"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live preview */}
        <section className="px-4 py-16 sm:px-8 sm:py-24" aria-labelledby="live-preview-heading">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-theme-accent-strong">Command center</p>
              <h2 id="live-preview-heading" className="mt-3 text-3xl font-semibold tracking-tight text-theme-ink sm:text-4xl">
                A live operating picture for hospital leaders.
              </h2>
              <p className="mt-4 text-base leading-7 text-theme-body">
                Track appointments, patient flow, occupancy, revenue mix, and throughput in real time. When a receptionist checks in a patient or a cashier posts a payment, authorised screens update immediately.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-theme-body">
                {[
                  "Real-time server-sent updates with tenant-isolated channels",
                  "Audit trail for critical clinical, billing, and admin actions",
                  "Per-role module visibility enforced on server and client",
                ].map((point) => (
                  <li key={point} className="flex items-center gap-3">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-theme-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <HospitalDashboardPreview />
          </div>
        </section>

        {/* Role workspaces */}
        <section className="bg-theme-surface-soft px-4 py-16 sm:px-8 sm:py-20" aria-labelledby="roles-heading">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-theme-accent-strong">Role-based access</p>
              <h2 id="roles-heading" className="mt-3 text-3xl font-semibold tracking-tight text-theme-ink sm:text-4xl">
                {APP_ROLES.length} tailored workspaces — nobody sees what they shouldn&apos;t.
              </h2>
              <p className="mt-3 text-base leading-7 text-theme-body">
                Sidebar menus, dashboard metrics, modules, and server actions adapt to each person&apos;s assigned role inside their hospital.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {APP_ROLES.map((role) => (
                <article
                  key={role}
                  className="rounded-2xl border border-theme-border-strong bg-white p-5 shadow-[0_12px_30px_-28px_rgba(31,36,42,0.25)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-theme-ink">{ROLE_LABELS[role]}</h3>
                    <span className="rounded-full bg-theme-surface-tint px-2.5 py-1 text-[10px] font-semibold text-theme-body">
                      RBAC
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-theme-body">{ROLE_DESCRIPTIONS[role]}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <ActionBanner
              eyebrow="See it in action"
              title="Try every module with a 14-day full-feature trial."
              description="Spin up an isolated hospital workspace in minutes and invite your team with a secure join code."
              action={{ label: "Create hospital account", href: "/signup" }}
            />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
