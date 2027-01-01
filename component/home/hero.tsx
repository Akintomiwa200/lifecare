import type { CSSProperties, ReactNode } from "react";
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
      className={`relative isolate flex min-h-[105vh] flex-col overflow-hidden bg-theme-bg pt-[140px] sm:pt-[160px] ${className}`}
      style={
        {
          "--hero-g": "max(1rem, calc(25vw - 315px + 1rem))",
          "--hero-imgw": "calc(95vh * 16 / 9)",
          "--hero-img-left": "calc(100vw - var(--hero-g) - var(--hero-imgw) * 0.859)",
        } as CSSProperties
      }
    >
      {/* Continuous backdrop: pure theme canvas on the left under the text, exact photo studio field
          (#e2e9fb + #d6ecfa glow) behind the portrait. The white-to-studio transition spans the exact
          same interval as the portrait's left alpha fade (source 34%–44%), in pure empty background. */}
      <div
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          background: [
            "radial-gradient(ellipse 22% 36% at 96% 24%, rgba(214, 236, 250, 0.9) 0%, rgba(214, 236, 250, 0.45) 55%, rgba(226, 233, 251, 0) 100%)",
            "linear-gradient(to right, var(--theme-bg) 0px, var(--theme-bg) calc(var(--hero-img-left) + var(--hero-imgw) * 0.34), #e2e9fb calc(var(--hero-img-left) + var(--hero-imgw) * 0.44), #e2e9fb 100%)",
          ].join(", "),
        }}
        aria-hidden="true"
      />

      {/* Doctor portrait stage on the right: starts 10vh down inside the 105vh container.
          Rendered at its native 1344:756 ratio (uncropped) so masks never cut the doctor:
          - Doctor's actual right shoulder (source 85.9%) sits exactly one half-gutter G from the right wall,
            mirroring the text block's G from the left wall (the photo's built-in 14.1% right margin absorbs the gutter).
          - All mask fades run over pure studio background: source leftmost body pixel is 45.8% (fades end by 44%),
            rightmost is 85.9% (right fade starts at 88.5%), head top is 5.29% (top fade ends at 4.2%). */}
      <div
        data-hero-portrait=""
        className="pointer-events-none absolute -z-10 hidden lg:block"
        style={{
          top: "10vh",
          height: "95vh",
          aspectRatio: "1344 / 756",
          right: "calc(var(--hero-g) - var(--hero-imgw) * 0.141)",
          maskImage:
            "linear-gradient(to right, transparent 0%, transparent 34%, black 44%, black 88.5%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, transparent 34%, black 44%, black 88.5%, transparent 100%)",
        }}
      >
        <div
          className="relative h-full w-full"
          style={{
            maskImage: "linear-gradient(to bottom, transparent 0%, black 4.2%, black 80%, transparent 99%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 4.2%, black 80%, transparent 99%)",
          }}
        >
          <Image
            src="/images/hero-doctor.jpg"
            alt="Smiling female physician in a white coat and stethoscope"
            fill
            priority
            sizes="169vh"
            className="object-cover"
          />
        </div>
      </div>

      {/* Bottom dissolve into Section 2's theme surface (painted over portrait bottom via DOM order) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[22vh]"
        style={{
          background:
            "linear-gradient(to bottom, rgb(from var(--theme-bg) r g b / 0) 0%, var(--theme-bg) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Main content container */}
      <div className="relative mx-auto grid min-h-[540px] w-full max-w-[1260px] flex-1 items-center gap-10 px-5 sm:px-8 lg:min-h-[600px] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-4 xl:min-h-[640px]">
        {/* Left column: Headline, copy, CTAs, trust bar */}
        <div className="relative z-10 w-full max-w-[540px] pb-4 pt-6 sm:pt-10 lg:w-[600px] lg:max-w-none lg:pb-16 lg:pt-8 lg:-translate-x-[max(1rem,calc(25vw_-_315px_+_1rem))] xl:w-[640px] 2xl:w-[720px]">
          <h1 className="text-[clamp(2.35rem,11.2vw,2.8rem)] font-semibold leading-[1.06] tracking-[-0.036em] text-theme-ink sm:text-[3.75rem] lg:text-[4.25rem] xl:text-[5rem] 2xl:text-[5.25rem]">
            {title ?? (
              <>
                Smart <span className="text-theme-accent">Healthcare</span>
                <br />
                With A Human
              </>
            )}
          </h1>

          <p className="mt-5 max-w-[480px] text-[1.2rem] font-normal leading-[1.45] text-theme-body sm:text-[1.4rem] lg:text-[1.45rem] xl:text-[1.5rem] 2xl:text-[1.625rem]">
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
                className="group inline-flex h-[52px] items-center gap-3.5 rounded-full bg-theme-primary pl-6 pr-2 text-[13.5px] font-medium text-white shadow-[0_14px_30px_rgba(117,191,226,0.32)] transition hover:bg-theme-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2"
              >
                <span>{primaryAction.label}</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-theme-ink transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </span>
              </Link>
            )}
            {secondaryAction && (
              <Link
                href={secondaryAction.href}
                className="inline-flex h-[52px] items-center justify-center rounded-full border border-theme-border-strong bg-theme-surface/70 px-7 text-[13.5px] font-medium text-theme-ink backdrop-blur-sm transition hover:border-theme-accent hover:bg-theme-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2"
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
                  className="relative -ml-2.5 h-10 w-10 overflow-hidden rounded-full ring-2 ring-theme-bg first:ml-0"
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
            <span className="text-[13px] font-medium text-theme-body">{trustLabel}</span>
          </div>
        </div>

        {/* Right column: Mobile portrait + floating consultation cards */}
        <div className="relative min-h-[380px] w-full sm:min-h-[460px] lg:min-h-[580px] lg:self-end xl:min-h-[620px]">
          {/* Mobile / tablet portrait */}
          <div className="relative h-[400px] w-full overflow-hidden rounded-t-[28px] bg-[#e2e9fb] sm:h-[470px] lg:hidden">
            <Image
              src="/images/hero-doctor.jpg"
              alt="Smiling female physician in a white coat and stethoscope"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[72%_10%]"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-theme-bg to-transparent"
              aria-hidden="true"
            />
          </div>

          {/* Floating Card 1: Catch up with your doctor */}
          <div
            data-hero-card="catch-up"
            className="absolute right-2 top-[44%] z-20 flex items-center gap-2.5 rounded-[14px] border border-theme-border bg-theme-surface px-3.5 py-2.5 shadow-[0_14px_34px_rgba(117,191,226,0.16)] sm:right-6 sm:top-[48%] lg:right-[0%] lg:top-[51%]"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-theme-primary text-white shadow-[0_6px_14px_rgba(117,191,226,0.34)]">
              <Mail className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
            <span className="whitespace-nowrap text-[11.5px] font-medium text-theme-ink">
              Catch up with your doctor
            </span>
          </div>

          {/* Floating Card 2: Psychologist consultation card */}
          <div
            data-hero-card="psychologist"
            className="absolute bottom-5 left-1/2 z-20 flex w-[262px] -translate-x-1/2 items-stretch gap-3 rounded-[20px] border border-theme-border bg-theme-surface p-3.5 shadow-[0_16px_38px_rgba(117,191,226,0.16)] sm:bottom-8 sm:left-8 sm:translate-x-0 lg:bottom-14 lg:left-0 xl:bottom-16 xl:-left-14"
          >
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3.5">
              {/* Header */}
              <div className="flex items-center gap-2.5">
                <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-theme-surface-soft ring-2 ring-theme-surface">
                  <Image
                    src="/images/avatar-doctor-1.jpg"
                    alt="Psychologist on duty"
                    fill
                    sizes="40px"
                    className="object-cover object-top"
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium leading-tight tracking-[-0.015em] text-theme-ink">
                    Psychologist
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="flex items-center">
                      <span className="relative h-4 w-4 overflow-hidden rounded-full ring-1 ring-theme-surface">
                        <Image
                          src="/images/avatar-doctor-2.jpg"
                          alt="Doctor"
                          fill
                          sizes="16px"
                          className="object-cover object-top"
                        />
                      </span>
                      <span className="relative -ml-1.5 h-4 w-4 overflow-hidden rounded-full ring-1 ring-theme-surface">
                        <Image
                          src="/images/avatar-doctor-3.jpg"
                          alt="Doctor"
                          fill
                          sizes="16px"
                          className="object-cover object-top"
                        />
                      </span>
                    </span>
                    <span className="text-[10.5px] font-medium text-theme-muted">2+ Doctor</span>
                  </div>
                </div>
              </div>

              {/* Footer time & schedule badge */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-theme-body">
                  <Clock className="h-3.5 w-3.5 text-theme-muted" strokeWidth={1.8} />
                  3:00PM
                </span>
                <span className="inline-flex items-center rounded-full bg-theme-ink px-3 py-1 text-[10px] font-medium text-white">
                  Mon-Fri
                </span>
              </div>
            </div>

            {/* Vertical Consult button */}
            <Link
              href="/dashboard"
              aria-label="Consult a psychologist"
              className="flex w-[34px] shrink-0 items-center justify-center rounded-full bg-theme-primary text-white transition hover:bg-theme-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-1"
            >
              <span className="text-[10.5px] font-medium tracking-[0.04em] [writing-mode:vertical-rl]">
                Consult
              </span>
            </Link>
          </div>
        </div>
      </div>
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
