import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Clock, Mail, ShieldCheck } from "lucide-react";
import { Navbar } from "@/component/home/navbar";
import { Footer } from "@/component/home/footer";
import { PageHero } from "@/component/home/page-hero";
import { ContactForm } from "@/component/home/contact-form";

export const metadata: Metadata = {
  title: "Contact Us · lifecare",
  description:
    "Talk to the Lifecare team about demos, pricing plans, onboarding, or hospital rollouts — or send us a message directly.",
};

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main className="bg-theme-bg text-theme-ink">
        <PageHero
          eyebrow="Contact Us"
          title={
            <>
              Let&apos;s talk about your{" "}
              <span className="text-theme-accent-strong">hospital&apos;s next chapter.</span>
            </>
          }
          description="Whether you want a live product walkthrough, a custom rollout for multiple branches, or help choosing a plan, our team is ready to help."
        />

        <section className="px-4 pb-20 sm:px-8 sm:pb-24" aria-label="Contact options and form">
          <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
            <div className="space-y-4">
              <div className="rounded-[24px] border border-theme-border-strong bg-theme-surface-soft p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-theme-accent-strong shadow-sm">
                    <Mail size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-theme-ink">Email our team</h2>
                    <a
                      href="mailto:hello@lifecare.health"
                      className="mt-1 inline-block text-base font-semibold text-theme-body underline-offset-4 hover:text-theme-ink hover:underline"
                    >
                      hello@lifecare.health
                    </a>
                    <p className="mt-1.5 text-xs leading-5 text-theme-muted">
                      Sales, demos, partnerships, and general questions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-theme-border-strong bg-white p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-theme-surface-tint text-theme-accent-strong">
                    <Clock size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-theme-ink">Fast response times</h2>
                    <p className="mt-1 text-sm text-theme-body">We typically reply within 1 business day.</p>
                    <p className="mt-1.5 text-xs text-theme-muted">
                      Monday – Friday, with dedicated SLA support on Enterprise plans.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-theme-border-strong bg-white p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-theme-surface-tint text-theme-accent-strong">
                    <CalendarCheck size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-theme-ink">Prefer hands-on exploration?</h2>
                    <p className="mt-1 text-sm leading-6 text-theme-body">
                      You don&apos;t have to wait for a call — start a 14-day free trial and explore all 29 modules in your own isolated hospital workspace.
                    </p>
                    <Link
                      href="/signup"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-theme-ink transition hover:text-theme-accent-strong"
                    >
                      Create your workspace <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] bg-theme-surface-soft p-6">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-theme-muted">What happens after you reach out</h2>
                <ol className="mt-4 space-y-4">
                  {[
                    { step: "1", title: "We review your workflow needs", body: "We look at your departments, staff size, and priorities before we reply." },
                    { step: "2", title: "Tailored walkthrough or quote", body: "We schedule a live demo focused on your use cases, or send plan details." },
                    { step: "3", title: "Guided onboarding", body: "We help configure your hospital tenant, join code, roles, and modules." },
                  ].map((item) => (
                    <li key={item.step} className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-theme-primary text-xs font-bold text-white">
                        {item.step}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-theme-ink">{item.title}</div>
                        <p className="mt-0.5 text-xs leading-5 text-theme-body">{item.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <p className="flex items-start gap-2 px-2 text-[11px] leading-5 text-theme-muted">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-theme-accent-strong" aria-hidden="true" />
                Please do not include real patient health records or sensitive clinical data in your message.
              </p>
            </div>

            <ContactForm />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
