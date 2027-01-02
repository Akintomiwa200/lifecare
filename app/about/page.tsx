import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HeartHandshake, Lock, ShieldCheck, Users, Wifi } from "lucide-react";
import { Navbar } from "@/component/home/navbar";
import { Footer } from "@/component/home/footer";
import { PageHero } from "@/component/home/page-hero";
import { ConnectedCareSection } from "@/component/home/connected-care-section";
import { ActionBanner } from "@/component/home/primitives";
import { DOMAINS, MODULES } from "@/lib/domain/domains";
import { APP_ROLES } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "About Us · lifecare",
  description:
    "Learn how Lifecare connects patient administration, clinical EMR, IT core, and hospital operations in one secure, real-time SaaS platform.",
};

const STATS = [
  { value: `${MODULES.length}`, label: "HIS modules" },
  { value: `${DOMAINS.length}`, label: "Connected care domains" },
  { value: `${APP_ROLES.length}`, label: "Role-scoped workspaces" },
  { value: "14 days", label: "Free full-feature trial" },
];

const VALUES = [
  {
    icon: HeartHandshake,
    title: "Care comes first",
    description:
      "Every workflow is designed around the patient journey — from front-desk registration to consultation, diagnostics, pharmacy, and follow-up.",
  },
  {
    icon: Users,
    title: "Built for whole hospital teams",
    description:
      "Doctors, nurses, pharmacists, lab scientists, radiologists, receptionists, cashiers, and administrators each get a focused workspace.",
  },
  {
    icon: Lock,
    title: "Tenant isolation & trust",
    description:
      "Every hospital runs in its own isolated tenant boundary with server-side RBAC, audited actions, and protected patient records.",
  },
  {
    icon: Wifi,
    title: "Live by default",
    description:
      "Schedules, beds, orders, results, and billing updates stream in real time so every desk works from the same current picture.",
  },
];

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main className="bg-theme-bg text-theme-ink">
        <PageHero
          eyebrow="About Lifecare"
          badge="Healthcare-as-a-Service"
          title={
            <>
              Technology that brings hospitals and{" "}
              <span className="text-theme-accent-strong">human care</span> closer.
            </>
          }
          description="Lifecare is a multi-tenant Hospital Information System that unifies clinical care, hospital administration, and financial operations on one connected platform — so care teams spend less time switching tools and more time with patients."
          primaryAction={{ label: "Start your workspace", href: "/signup" }}
          secondaryAction={{ label: "Explore features", href: "/features" }}
        >
          <div className="mx-auto grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-theme-border-strong bg-white/85 px-4 py-4 shadow-[0_10px_30px_-24px_rgba(31,36,42,0.3)] backdrop-blur"
              >
                <div className="text-2xl font-semibold tracking-tight text-theme-ink sm:text-3xl">{stat.value}</div>
                <div className="mt-1 text-xs font-medium text-theme-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        </PageHero>

        {/* Mission & story */}
        <section className="px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="about-mission-heading">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-theme-border-strong bg-theme-surface-soft shadow-[0_24px_60px_-36px_rgba(31,36,42,0.35)]">
                <Image
                  src="/images/health-path-doctor.jpg"
                  alt="Clinician using connected digital tools during patient care"
                  fill
                  sizes="(max-width: 1024px) 100vw, 540px"
                  className="object-cover"
                />
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-theme-border bg-theme-surface-soft px-4 py-3 text-xs font-medium text-theme-body sm:absolute sm:-bottom-5 sm:left-6 sm:mt-0 sm:max-w-xs sm:bg-white/95 sm:shadow-lg">
                <ShieldCheck size={20} className="shrink-0 text-theme-accent-strong" aria-hidden="true" />
                <span>Role-based permissions and hospital-level data isolation built into every request.</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-theme-accent-strong">Our mission</p>
              <h2 id="about-mission-heading" className="mt-3 text-3xl font-semibold tracking-tight text-theme-ink sm:text-4xl">
                One source of truth for every department in your hospital.
              </h2>
              <p className="mt-4 text-base leading-7 text-theme-body">
                Hospitals rarely struggle because of a lack of effort — they struggle because scheduling, medical records, laboratory orders, pharmacy stock, and billing live in disconnected systems. Lifecare brings those workflows together on a single real-time platform built on the Ksatria HIS domain model.
              </p>
              <p className="mt-4 text-base leading-7 text-theme-body">
                Whether you run a focused outpatient clinic or a multi-department teaching hospital, Lifecare scales with your staff seats, modules, and subscription plan — with onboarding and configuration managed directly by your hospital administrators.
              </p>
              <ul className="mt-6 space-y-3 text-sm font-medium text-theme-body">
                {[
                  "Patient identity, registration, beds, CRM, and front-desk workflows",
                  "Outpatient & inpatient EMR, lab, radiology, theatre, and pharmacy",
                  "Cashier billing, tariffs, insurance claims, purchasing, and ERP sync",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-theme-primary" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/features"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-theme-ink transition hover:text-theme-accent-strong"
              >
                See everything included in the platform <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-theme-surface-soft px-4 py-14 sm:px-8 sm:py-20" aria-labelledby="about-values-heading">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-theme-accent-strong">What guides us</p>
              <h2 id="about-values-heading" className="mt-3 text-3xl font-semibold tracking-tight text-theme-ink sm:text-4xl">
                Designed around the realities of hospital work.
              </h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-[24px] border border-theme-border-strong bg-white p-6 shadow-[0_14px_34px_-28px_rgba(31,36,42,0.25)]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-theme-surface-tint text-theme-accent-strong">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-theme-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-theme-body">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <ConnectedCareSection />

        <section className="px-4 pb-20 pt-6 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <ActionBanner
              eyebrow="Join Lifecare"
              title="Ready to connect your hospital on one platform?"
              description="Start a 14-day free trial for your hospital, or talk to our team about a guided walkthrough of the modules that matter most to you."
              action={{ label: "Create your hospital workspace", href: "/signup" }}
            />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
