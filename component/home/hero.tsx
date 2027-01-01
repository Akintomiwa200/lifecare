import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  Clock,
  Mail,
  Search,
  Sun,
} from "lucide-react";

const TRUST_AVATARS = [
  { src: "/images/avatar-doctor-3.jpg", alt: "Healthcare specialist" },
  { src: "/images/avatar-doctor-2.jpg", alt: "Attending physician" },
  { src: "/images/avatar-doctor-1.jpg", alt: "Care coordinator" },
] as const;

export function HeroSection({
  title,
  description,
  primaryAction = { label: "Get Started Today", href: "/dashboard" },
  secondaryAction = { label: "Learn More", href: "#health-path" },
  trustLabel = "Trusted by 136K+ users",
  className = "",
}: {
  title?: ReactNode;
  description?: ReactNode;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  trustLabel?: string;
  preview?: ReactNode;
  className?: string;
}) {
  return (
    <section
      id="home"
      className={`relative isolate flex min-h-[105vh] flex-col overflow-hidden bg-[#f1f4fe] pt-[140px] sm:pt-[160px] ${className}`}
    >
      {/* Ethereal pale periwinkle / sky gradient backdrop */}
      <div
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background:
            "radial-gradient(ellipse 68% 85% at 82% 24%, rgba(190, 208, 255, 0.85) 0%, rgba(224, 232, 255, 0.42) 48%, rgba(244, 246, 255, 0) 78%), linear-gradient(125deg, #f3f5fc 0%, #eef2fd 52%, #e6ecfc 100%)",
        }}
        aria-hidden="true"
      />

      {/* Doctor portrait on the right: moved down 10vh from the top of the 105vh container,
          with half the left text gutter as its space from the right wall */}
      <div
        className="pointer-events-none hidden lg:absolute lg:bottom-0 lg:left-[44%] lg:top-[10vh] lg:-z-10 lg:right-[max(1rem,calc(25vw_-_315px_+_1rem))] lg:block"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 14%, black 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 14%, black 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%)",
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      >
        <Image
          src="/images/hero-doctor.jpg"
          alt="Smiling female physician in a white coat and stethoscope"
          fill
          priority
          sizes="52vw"
          className="object-cover object-[81%_16%]"
        />
        {/* Subtle bottom white blend into the next pure white section */}
        <div
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/30 to-transparent"
          aria-hidden="true"
        />
      </div>

      {/* Main content container */}
      <div className="relative mx-auto grid min-h-[540px] w-full max-w-[1260px] flex-1 items-center gap-10 px-5 sm:px-8 lg:min-h-[600px] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-4 xl:min-h-[640px]">
        {/* Left column: Headline, copy, CTAs, trust bar */}
        <div className="relative z-10 max-w-[540px] pb-4 pt-6 sm:pt-10 lg:pb-16 lg:pt-8 lg:-translate-x-[max(1rem,calc(25vw_-_315px_+_1rem))]">
          <h1 className="text-[2.7rem] font-semibold leading-[1.06] tracking-[-0.036em] text-[#0c1118] sm:text-[3.5rem] lg:text-[4.05rem] xl:text-[4.35rem]">
            {title ?? (
              <>
                Smart <span className="text-[#2367c7]">Healthcare</span>
                <br />
                With A Human
              </>
            )}
          </h1>

          <p className="mt-5 max-w-[400px] text-[1.05rem] font-normal leading-[1.45] text-[#4d5666] sm:text-[1.22rem]">
            {description ?? (
              <>
                Trusted Care for Every Step of
                <br />
                Your Health Journey
              </>
            )}
          </p>

          {/* CTA pills */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5 sm:mt-9">
            {primaryAction && (
              <Link
                href={primaryAction.href}
                className="group inline-flex h-[52px] items-center gap-3.5 rounded-full bg-[#0f75f5] pl-6 pr-2 text-[13.5px] font-medium text-white shadow-[0_14px_30px_rgba(15,117,245,0.28)] transition hover:bg-[#0c65d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f75f5] focus-visible:ring-offset-2"
              >
                <span>{primaryAction.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1f2937] transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </span>
              </Link>
            )}
            {secondaryAction && (
              <Link
                href={secondaryAction.href}
                className="inline-flex h-[52px] items-center justify-center rounded-full border border-[#d6deeb] bg-white/45 px-7 text-[13.5px] font-medium text-[#1b2430] backdrop-blur-sm transition hover:border-[#b7c8e6] hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2367c7] focus-visible:ring-offset-2"
              >
                {secondaryAction.label}
              </Link>
            )}
          </div>

          {/* Trust bar */}
          <div className="mt-12 flex items-center gap-3.5 sm:mt-16">
            <div className="flex items-center">
              {TRUST_AVATARS.map((avatar) => (
                <span
                  key={avatar.src}
                  className="relative -ml-2.5 h-10 w-10 overflow-hidden rounded-full ring-2 ring-white first:ml-0"
                >
                  <Image
                    src={avatar.src}
                    alt={avatar.alt}
                    fill
                    sizes="40px"
                    className="object-cover object-top"
                  />
                </span>
              ))}
            </div>
            <span className="text-[13px] font-medium text-[#374151]">{trustLabel}</span>
          </div>
        </div>

        {/* Right column: Mobile portrait + floating consultation cards */}
        <div className="relative min-h-[380px] w-full sm:min-h-[460px] lg:min-h-[580px] lg:self-end xl:min-h-[620px]">
          {/* Mobile / tablet portrait */}
          <div className="relative h-[400px] w-full overflow-hidden rounded-t-[28px] sm:h-[470px] lg:hidden">
            <Image
              src="/images/hero-doctor.jpg"
              alt="Smiling female physician in a white coat and stethoscope"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[72%_10%]"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/35 to-transparent"
              aria-hidden="true"
            />
          </div>

          {/* Floating Card 1: Catch up with your doctor */}
          <div className="absolute right-2 top-[44%] z-20 flex items-center gap-2.5 rounded-[14px] border border-white/90 bg-white px-3.5 py-2.5 shadow-[0_14px_34px_rgba(30,58,138,0.1)] sm:right-6 sm:top-[48%] lg:right-[0%] lg:top-[51%]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#5c6be8] text-white shadow-[0_6px_14px_rgba(92,107,232,0.3)]">
              <Mail className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
            <span className="whitespace-nowrap text-[11.5px] font-medium text-[#1e242a]">
              Catch up with your doctor
            </span>
          </div>

          {/* Floating Card 2: Psychologist consultation card */}
          <div className="absolute bottom-5 left-1/2 z-20 flex w-[262px] -translate-x-1/2 items-stretch gap-3 rounded-[20px] border border-white/95 bg-white p-3.5 shadow-[0_22px_54px_rgba(30,58,138,0.12)] sm:bottom-8 sm:left-8 sm:translate-x-0 lg:bottom-10 lg:-left-10 xl:-left-14">
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3.5">
              {/* Header */}
              <div className="flex items-center gap-2.5">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#eff4ff] ring-2 ring-white">
                  <Image
                    src="/images/avatar-doctor-1.jpg"
                    alt="Psychologist on duty"
                    fill
                    sizes="40px"
                    className="object-cover object-top"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium leading-tight tracking-[-0.015em] text-[#111827]">
                    Psychologist
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="flex items-center">
                      <span className="relative h-4 w-4 overflow-hidden rounded-full ring-1 ring-white">
                        <Image
                          src="/images/avatar-doctor-2.jpg"
                          alt="Doctor"
                          fill
                          sizes="16px"
                          className="object-cover object-top"
                        />
                      </span>
                      <span className="relative -ml-1.5 h-4 w-4 overflow-hidden rounded-full ring-1 ring-white">
                        <Image
                          src="/images/avatar-doctor-3.jpg"
                          alt="Doctor"
                          fill
                          sizes="16px"
                          className="object-cover object-top"
                        />
                      </span>
                    </span>
                    <span className="text-[10.5px] font-medium text-[#4b5563]">2+ Doctor</span>
                  </div>
                </div>
              </div>

              {/* Footer time & schedule badge */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-[#374151]">
                  <Clock className="h-3.5 w-3.5 text-[#6b7280]" strokeWidth={1.8} />
                  3:00PM
                </span>
                <span className="inline-flex items-center rounded-full bg-[#191d22] px-3 py-1 text-[10px] font-medium text-white">
                  Mon-Fri
                </span>
              </div>
            </div>

            {/* Vertical Consult button */}
            <Link
              href="/dashboard"
              aria-label="Consult a psychologist"
              className="flex w-[34px] shrink-0 items-center justify-center rounded-full bg-[#0f75f5] text-white transition hover:bg-[#0c65d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f75f5] focus-visible:ring-offset-1"
            >
              <span className="text-[10.5px] font-medium tracking-[0.04em] [writing-mode:vertical-rl]">
                Consult
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom white blend across full width */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-14 bg-gradient-to-t from-white to-transparent"
        aria-hidden="true"
      />
    </section>
  );
}

/** Static product preview for marketing pages. Pass dashboard data through props to customize it. */
export function HospitalDashboardPreview({
  brand = "Lifecare",
  title = "Hospital Command Dashboard",
  subtitle = "Executive overview of hospital operations",
  metrics = [
    { label: "Today’s Appointments", value: "248", note: "↗ 12% vs last week" },
    { label: "In Progress", value: "42", note: "↗ 8% vs last week" },
    { label: "Waiting", value: "15", note: "↘ 4% vs last week" },
    { label: "Completed", value: "191", note: "↗ 12% vs last week" },
  ],
  className = "",
}: {
  brand?: string;
  title?: string;
  subtitle?: string;
  metrics?: { label: string; value: string; note?: string }[];
  className?: string;
}) {
  return <div className={`flex min-h-[440px] overflow-hidden rounded-[18px] bg-[#f8fafb] text-left sm:min-h-[530px] ${className}`}>
    <aside className="hidden w-[170px] shrink-0 border-r border-slate-100 bg-white px-3 py-4 sm:block"><div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-900"><Activity size={15} className="text-teal-600" />{brand}</div><div className="mt-5 rounded-md bg-teal-50 px-2 py-2 text-[9px] font-semibold text-teal-800">▦ &nbsp; Dashboard</div><p className="mt-4 px-2 text-[8px] text-slate-400">Clinical</p>{["OPD", "IPD & Beds", "EMR / EHR", "Operation Theatre"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌁ &nbsp; {item}</div>)}<p className="mt-4 px-2 text-[8px] text-slate-400">Diagnostics</p>{["Laboratory", "Radiology", "Pharmacy"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌗ &nbsp; {item}</div>)}<p className="mt-4 px-2 text-[8px] text-slate-400">Operations</p>{["Patients", "Staff", "Inventory", "Billing"].map((item) => <div key={item} className="mt-2 px-2 text-[9px] text-slate-600">⌁ &nbsp; {item}</div>)}</aside>
    <div className="min-w-0 flex-1"><div className="flex h-12 items-center justify-between border-b border-slate-100 bg-white px-3 sm:px-5"><div className="flex w-[55%] items-center gap-2 text-[9px] text-slate-400"><Search size={12} />Search patients, appointments, records...</div><div className="flex items-center gap-3 text-slate-400"><Sun size={12} /><span className="text-xs">♧</span><CircleUserRound size={20} className="text-teal-700" /><span className="hidden text-[8px] text-slate-700 sm:block">Dr. A. Rahman<br /><span className="text-slate-400">Administrator</span></span><ChevronDown size={10} /></div></div>
      <div className="p-3 sm:p-5"><div className="mb-3"><h2 className="text-sm font-semibold text-slate-900 sm:text-base">{title}</h2><p className="mt-0.5 text-[9px] text-slate-500">{subtitle}</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{metrics.map((metric, i) => <div key={`${metric.label}-${i}`} className="rounded-xl border border-slate-100 bg-white p-3 shadow-[0_4px_16px_rgba(15,23,42,.03)]"><p className="flex items-center gap-1 text-[8px] text-slate-500"><CalendarDays size={10} />{metric.label}</p><p className="mt-2 text-xl font-semibold text-slate-900">{metric.value}</p>{metric.note && <p className={`mt-1 text-[8px] ${metric.note.startsWith("↘") ? "text-amber-600" : "text-emerald-600"}`}>{metric.note}</p>}</div>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1.25fr_0.75fr]"><div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"><div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold text-slate-800">Revenue Trend</h3><span className="flex items-center gap-1 text-[8px] text-slate-400">Month <ChevronDown size={9} /></span></div><div className="relative mt-3 h-40 overflow-hidden border-b border-slate-100 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_38px,#f1f5f9_39px)]"><div className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-teal-100/80 to-transparent" style={{ clipPath: "polygon(0 76%,8% 66%,16% 75%,24% 52%,32% 61%,40% 43%,48% 60%,56% 55%,64% 65%,72% 39%,80% 50%,88% 24%,94% 35%,100% 0,100% 100%,0 100%)" }} /><svg className="absolute inset-0 h-full w-full" viewBox="0 0 500 150" preserveAspectRatio="none" aria-label="Revenue trend chart"><polyline points="0,110 40,95 80,108 120,72 160,86 200,61 240,84 280,78 320,91 360,52 400,69 440,28 470,42 500,8" fill="none" stroke="#2ba9a3" strokeWidth="2" /></svg><div className="absolute left-[48%] top-8 rounded-lg bg-white p-2 text-[8px] shadow-md"><span className="text-slate-400">April 2025</span><br /><b className="text-slate-800">65K</b> Revenue</div></div><div className="mt-2 flex justify-between text-[8px] text-slate-400"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span></div></div><div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"><div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold text-slate-800">Patient Flow</h3><span className="flex items-center gap-1 text-[8px] text-slate-400">Week <ChevronDown size={9} /></span></div><div className="mt-7 flex h-32 items-end justify-around gap-2">{[45,68,54,86,63,73,49].map((height, i) => <div key={i} className="flex h-full flex-1 items-end"><div className={`w-full rounded-t-md ${i === 3 ? "bg-teal-500" : "bg-slate-100"}`} style={{ height: `${height}%` }} /></div>)}</div><div className="mt-2 flex justify-around text-[8px] text-slate-400"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div></div></div></div>
    </div>
  </div>;
}
