"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  HeartPulse,
  MapPin,
  Pause,
  Phone,
  Pill,
  Play,
  Plus,
  QrCode,
} from "lucide-react";

const LAB_ITEMS = [
  { id: "cbc", label: "Clinical blood count" },
  { id: "biochemical", label: "Biochemical Blood" },
  { id: "infection", label: "Infection marker" },
] as const;

const NEXT_MONTH_VISITS = [
  { date: "2 November", doctor: "Dr. Emily Anderson" },
  { date: "14 November", doctor: "Dr. Walter White" },
  { date: "28 November", doctor: "Dr. Maya Patel" },
] as const;

const MISSED_CHECKINS = ["06 October", "11 October", "18 October"] as const;

const LATEST_DOCTORS = [
  { src: "/images/avatar-doctor-1.jpg", alt: "Dr. Emily Anderson" },
  { src: "/images/avatar-doctor-2.jpg", alt: "Dr. Walter White" },
  { src: "/images/avatar-doctor-3.jpg", alt: "Dr. Sarah Lin" },
] as const;

const TICK_COUNT = 37;
const MAJOR_TICKS = new Set([3, 9, 20, 32]);

function DoubleArrowIcon({ className = "" }: { className?: string }) {
  return (
    <span className={`relative inline-flex h-5 w-6 items-center justify-center ${className}`} aria-hidden="true">
      <ArrowUpRight className="absolute left-0 top-0.5 h-3.5 w-3.5" strokeWidth={1.6} />
      <ArrowUpRight className="absolute bottom-0 right-0 h-3.5 w-3.5" strokeWidth={1.6} />
    </span>
  );
}

/**
 * Marketing showcase section placed immediately after the hero.
 * Replicates the "Your path to health" care-journey bento layout.
 */
export function HealthPathSection({ className = "" }: { className?: string }) {
  const [activeLab, setActiveLab] = useState<(typeof LAB_ITEMS)[number]["id"]>("biochemical");
  const [nextMonthIdx, setNextMonthIdx] = useState(0);
  const [missedIdx, setMissedIdx] = useState(0);
  const [checkedIn, setCheckedIn] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const activeVisit = NEXT_MONTH_VISITS[nextMonthIdx];
  const progressRatio = (45 - secondsLeft) / 45;

  return (
    <section
      id="health-path"
      aria-labelledby="health-path-heading"
      className={`relative overflow-x-clip bg-theme-bg px-4 py-16 sm:px-8 sm:py-24 lg:py-28 ${className}`}
    >
      <div className="mx-auto max-w-[1220px]">
        <div className="grid gap-10 lg:grid-cols-[296px_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[318px_minmax(0,1fr)] xl:gap-9">
          {/* Column 1: Doctor monitoring arc + Labs + Rehabilitation plan */}
          <div className="flex flex-col justify-between gap-7">
            {/* Circular doctor portrait with monitoring arc gauge */}
            <div className="relative mx-auto flex h-[268px] w-[280px] items-center justify-center sm:h-[282px] sm:w-[296px]">
              <svg
                viewBox="0 0 300 284"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {/* Very faint outer guide ring */}
                <circle
                  cx="148"
                  cy="132"
                  r="116"
                  fill="none"
                  stroke="color-mix(in srgb, var(--theme-primary) 14%, var(--theme-surface))"
                  strokeWidth="1.2"
                />
                {/* Main sky-blue monitoring arc from lower-left around bottom to upper-right */}
                <path
                  d="M 48 190 A 116 116 0 0 0 245 70"
                  fill="none"
                  stroke="color-mix(in srgb, var(--theme-primary) 37%, var(--theme-surface))"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                {/* Stronger active arc segment near monitoring badge */}
                <path
                  d="M 182 243 A 116 116 0 0 0 245 70"
                  fill="none"
                  stroke="color-mix(in srgb, var(--theme-primary) 82%, var(--theme-surface))"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Small tick 1 (lower-left) */}
                <line x1="78" y1="224" x2="72" y2="233" stroke="color-mix(in srgb, var(--theme-primary) 80%, var(--theme-surface))" strokeWidth="1.3" strokeLinecap="round" />
                {/* Small tick 2 (bottom) */}
                <line x1="126" y1="246" x2="124" y2="256" stroke="color-mix(in srgb, var(--theme-primary) 80%, var(--theme-surface))" strokeWidth="1.3" strokeLinecap="round" />
                {/* Extra minor tick marks */}
                <line x1="102" y1="237" x2="99" y2="243" stroke="color-mix(in srgb, var(--theme-primary) 41%, var(--theme-surface))" strokeWidth="1" strokeLinecap="round" />
                <line x1="154" y1="248" x2="155" y2="254" stroke="color-mix(in srgb, var(--theme-primary) 41%, var(--theme-surface))" strokeWidth="1" strokeLinecap="round" />
                {/* Numeric arc labels */}
                <text x="64" y="246" fill="color-mix(in srgb, var(--theme-primary) 84%, var(--theme-surface))" fontSize="11" fontFamily="inherit" textAnchor="middle">
                  1
                </text>
                <text x="122" y="270" fill="color-mix(in srgb, var(--theme-primary) 84%, var(--theme-surface))" fontSize="11" fontFamily="inherit" textAnchor="middle">
                  2
                </text>
                {/* Small connector dot where monitoring pill attaches */}
                <circle cx="212" cy="228" r="3" fill="color-mix(in srgb, var(--theme-primary) 93%, var(--theme-surface))" />
              </svg>

              {/* Circular doctor portrait */}
              <div className="relative h-[206px] w-[206px] overflow-hidden rounded-full bg-white sm:h-[214px] sm:w-[214px]">
                <Image
                  src="/images/health-path-doctor.jpg"
                  alt="Clinician wearing glasses and a surgical mask for ongoing patient monitoring"
                  fill
                  sizes="220px"
                  className="scale-[1.06] object-cover object-[50%_22%]"
                  priority={false}
                />
              </div>

              {/* Monitoring pill badge */}
              <span className="absolute bottom-[36px] right-[0px] inline-flex items-center rounded-full bg-theme-primary px-3.5 py-1.5 text-[12px] font-medium leading-none tracking-[-0.01em] text-white shadow-[0_10px_24px_rgba(120,194,227,0.34)]">
                monitoring
              </span>
            </div>

            {/* Lower-left cards: Labs + Rehabilitation plan */}
            <div className="flex flex-col gap-4 lg:mt-4">
              {/* Labs card */}
              <div className="rounded-[22px] border border-[#f0f4f7] bg-[#fbfdfe] p-4 shadow-[0_16px_44px_rgba(148,175,194,0.12)] sm:p-5">
                <h3 className="px-0.5 text-[16px] font-medium tracking-[-0.02em] text-theme-ink">
                  Labs
                </h3>
                <div className="mt-3.5 grid grid-cols-3 gap-2">
                  {LAB_ITEMS.map((item) => {
                    const isActive = item.id === activeLab;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveLab(item.id)}
                        className={`relative flex min-h-[68px] flex-col items-center justify-center rounded-[14px] px-2 py-2.5 text-center text-[10.5px] font-medium leading-[1.25] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary ${
                          isActive
                            ? "border border-[#ebf1f5] bg-white text-[#232b32] shadow-[0_8px_22px_rgba(148,175,194,0.15)]"
                            : "border border-transparent bg-theme-surface-muted text-[#c2cdd6] hover:bg-white/80 hover:text-[#7c8c99]"
                        }`}
                      >
                        {isActive && (
                          <ArrowUpRight
                            className="absolute right-1.5 top-1.5 h-3 w-3 text-theme-accent-strong"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        )}
                        <span className="max-w-[74px]">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rehabilitation plan + QR square */}
              <div className="flex items-stretch gap-3">
                <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[20px] border border-[#f0f4f7] bg-white px-4 py-3.5 shadow-[0_14px_38px_rgba(148,175,194,0.12)]">
                  <DoubleArrowIcon className="pointer-events-none absolute right-20 top-2 text-[#dceaf2] opacity-80" />
                  <h3 className="text-[15px] font-medium tracking-[-0.02em] text-theme-ink">
                    Rehabilitation plan
                  </h3>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-[#7c8c99]">wrist post surgery</span>
                    <span className="text-[11px] font-medium tabular-nums text-theme-ink">18.09</span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Open rehabilitation plan QR code"
                  className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[18px] bg-theme-primary text-white shadow-[0_12px_28px_rgba(117,191,226,0.34)] transition hover:bg-theme-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2"
                >
                  <QrCode className="h-6 w-6" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          {/* Column 2: Headline + Latest visited (top) | Plan schedule + Wrist flexion (bottom) */}
          <div className="flex min-w-0 flex-col justify-between gap-8 lg:gap-6">
            {/* Top Row: Headline & Latest visited */}
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
              <div className="pt-1 sm:pt-3 lg:pt-4">
                <h2
                  id="health-path-heading"
                  className="text-[3.1rem] font-normal leading-[0.98] tracking-[-0.048em] text-theme-ink sm:text-[4.4rem] lg:text-[4.8rem] xl:text-[5.55rem]"
                >
                  <span className="block">
                    <span>Your</span>{" "}
                    <span className="text-theme-accent">path</span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 sm:mt-1.5 sm:gap-x-4">
                    <span className="text-theme-accent">to</span>
                    <span
                      className="relative inline-flex h-[0.74em] w-[2.05em] translate-y-[-0.02em] items-center overflow-hidden rounded-full bg-theme-accent-soft px-[0.12em] align-middle shadow-[inset_0_1px_2px_rgba(255,255,255,0.45)]"
                      aria-hidden="true"
                    >
                      <span className="absolute bottom-[10%] left-[8%] flex h-[54%] w-[21%] items-center justify-center rounded-full bg-white/85 text-theme-ink shadow-xs">
                        <ArrowUpRight className="h-[62%] w-[62%]" strokeWidth={1.9} />
                      </span>
                      <span className="absolute left-[26%] top-[10%] flex h-[54%] w-[21%] items-center justify-center rounded-full bg-white/90 text-theme-ink shadow-xs">
                        <ArrowUpRight className="h-[62%] w-[62%]" strokeWidth={1.9} />
                      </span>
                      <span className="absolute bottom-[10%] right-[10%] flex h-[78%] w-[30%] items-center justify-center rounded-full bg-white/95 text-theme-ink shadow-xs">
                        <ArrowUpRight className="h-[60%] w-[60%]" strokeWidth={1.8} />
                      </span>
                    </span>
                    <span>health</span>
                  </span>
                </h2>
              </div>

              {/* Latest visited card */}
              <div className="w-[198px] shrink-0 self-start overflow-hidden rounded-[24px] border border-[#f2f6f9] bg-white shadow-[0_18px_46px_rgba(148,175,194,0.15)] md:mt-1">
                <div className="px-4 pb-3 pt-4">
                  <h3 className="text-[15px] font-medium tracking-[-0.02em] text-theme-ink">
                    Latest visited
                  </h3>
                  <p className="mt-0.5 text-[10.5px] text-[#7c8c99]">wrist post surgery</p>
                  <div className="mt-4 flex items-center gap-2.5">
                    {LATEST_DOCTORS.map((doc) => (
                      <div
                        key={doc.src}
                        className="relative h-9 w-9 overflow-hidden rounded-full border border-[#eef3f7] bg-[#f6f9fb] shadow-xs"
                      >
                        <Image
                          src={doc.src}
                          alt={doc.alt}
                          fill
                          sizes="36px"
                          className="object-cover object-top"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-1 flex items-end justify-between pr-4">
                  <button
                    type="button"
                    aria-label="Expand latest visited care team"
                    className="flex h-11 w-11 items-center justify-center rounded-tr-[16px] rounded-bl-[24px] bg-theme-surface-tint text-[#b2d4e6] transition hover:bg-theme-surface-soft hover:text-theme-primary"
                  >
                    <DoubleArrowIcon />
                  </button>
                  <span className="pb-3 text-[10.5px] font-medium text-[#6f7e8a]">
                    › 3 more
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Row: Plan schedule + Wrist flexion */}
            <div className="grid items-end gap-5 xl:grid-cols-[minmax(0,1fr)_236px] lg:grid-cols-[minmax(0,1fr)_210px]">
              {/* Plan schedule with floating mini-cards straddling top edge */}
              <div className="relative min-w-0">
                {/* Floating overlapping top mini-cards */}
                <div className="relative z-20 mb-3 flex flex-wrap items-end justify-end gap-2.5 pr-1 sm:-mb-7 sm:pr-5">
                  {/* Next month card */}
                  <div className="w-[162px] rounded-[16px] border border-[#eff4f7] bg-white p-2.5 shadow-[0_14px_30px_rgba(148,175,194,0.16)]">
                    <div className="flex items-start gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-[#eef2f5] bg-[#fafcfd] text-[#3c4854]">
                        <Calendar className="h-3.5 w-3.5" strokeWidth={1.7} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-medium leading-tight text-theme-ink">
                          Next month
                        </p>
                        <p className="truncate text-[9px] text-[#8997a4]">{activeVisit.doctor}</p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        aria-label="Previous next month visit"
                        onClick={() =>
                          setNextMonthIdx(
                            (prev) => (prev - 1 + NEXT_MONTH_VISITS.length) % NEXT_MONTH_VISITS.length,
                          )
                        }
                        className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f5f8fa] text-[#8494a2] transition hover:bg-[#eaf2f7] hover:text-theme-ink"
                      >
                        <ArrowLeft className="h-2.5 w-2.5" strokeWidth={2} />
                      </button>
                      <span className="text-[10px] font-medium tabular-nums text-[#2c3640]">
                        {activeVisit.date}
                      </span>
                      <button
                        type="button"
                        aria-label="Next visit in next month"
                        onClick={() =>
                          setNextMonthIdx((prev) => (prev + 1) % NEXT_MONTH_VISITS.length)
                        }
                        className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f5f8fa] text-[#8494a2] transition hover:bg-[#eaf2f7] hover:text-theme-ink"
                      >
                        <ArrowRight className="h-2.5 w-2.5" strokeWidth={2} />
                      </button>
                    </div>
                  </div>

                  {/* Missed days card + check square */}
                  <div className="flex items-end gap-1.5">
                    <div className="w-[146px] rounded-[16px] border border-[#eff4f7] bg-white p-2.5 shadow-[0_14px_30px_rgba(148,175,194,0.16)]">
                      <div className="flex items-start gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border border-[#eef2f5] bg-[#fafcfd] text-[#3c4854]">
                          <Calendar className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[11.5px] font-medium leading-tight text-theme-ink">
                            Missed days
                          </p>
                          <p className="truncate text-[9px] text-[#8997a4]">Check in</p>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          aria-label="Previous missed day"
                          onClick={() =>
                            setMissedIdx(
                              (prev) => (prev - 1 + MISSED_CHECKINS.length) % MISSED_CHECKINS.length,
                            )
                          }
                          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f5f8fa] text-[#8494a2] transition hover:bg-[#eaf2f7] hover:text-theme-ink"
                        >
                          <ArrowLeft className="h-2.5 w-2.5" strokeWidth={2} />
                        </button>
                        <span className="text-[10px] font-medium tabular-nums text-[#2c3640]">
                          {MISSED_CHECKINS[missedIdx]}
                        </span>
                        <button
                          type="button"
                          aria-label="Next missed day"
                          onClick={() =>
                            setMissedIdx((prev) => (prev + 1) % MISSED_CHECKINS.length)
                          }
                          className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f5f8fa] text-[#8494a2] transition hover:bg-[#eaf2f7] hover:text-theme-ink"
                        >
                          <ArrowRight className="h-2.5 w-2.5" strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={checkedIn ? "Check-in confirmed" : "Confirm missed day check-in"}
                      aria-pressed={checkedIn}
                      onClick={() => setCheckedIn((prev) => !prev)}
                      className={`mb-1 flex h-8 w-8 items-center justify-center rounded-[10px] border shadow-[0_8px_18px_rgba(148,175,194,0.14)] transition ${
                        checkedIn
                          ? "border-theme-primary bg-theme-primary text-white"
                          : "border-[#e3ebf0] bg-white text-theme-ink hover:border-[#b9dff0]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {/* Main Plan schedule card */}
                <div className="relative z-10 overflow-hidden rounded-[24px] border border-[#f0f4f7] bg-white px-5 pb-3.5 pt-5 shadow-[0_18px_50px_rgba(148,175,194,0.14)] sm:px-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[17px] font-medium tracking-[-0.02em] text-theme-ink">
                      Plan schedule
                    </h3>
                  </div>

                  {/* Timeline scroll wrapper for narrow phones */}
                  <div className="mt-2 overflow-x-auto pb-1">
                    <div className="relative h-[222px] min-w-[520px] sm:min-w-0">
                      {/* Small carousel chevron control above Summarizing */}
                      <div className="absolute right-[13%] top-[36px] z-10 inline-flex items-center gap-0.5 rounded-full border border-[#edf2f6] bg-[#fafcfd] px-1.5 py-0.5 text-[#7f8f9c]">
                        <ChevronLeft className="h-3 w-3" strokeWidth={1.8} />
                        <ChevronRight className="h-3 w-3" strokeWidth={1.8} />
                      </div>

                      {/* Vertical connector lines to bottom timeline ruler */}
                      <div
                        className="absolute bottom-[20px] left-[8.8%] top-[68px] w-px bg-[#e0e8ee]"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute bottom-[20px] left-[25%] top-[128px] w-px bg-[#e0e8ee]"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute bottom-[20px] left-[54.8%] top-[68px] w-px bg-[#e0e8ee]"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute bottom-[20px] left-[87.2%] top-[146px] w-px bg-[#e0e8ee]"
                        aria-hidden="true"
                      />

                      {/* Node 1: Aspirin (15.09) */}
                      <div className="absolute left-[4.2%] top-[44px] z-10 flex items-center gap-2 rounded-full border border-[#eef3f6] bg-[#f6f9fb]/95 p-1 pr-2.5 shadow-[0_8px_20px_rgba(148,175,194,0.12)]">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1f242a] bg-white text-[#1f242a]">
                          <Pill className="h-4 w-4" strokeWidth={1.6} />
                        </span>
                        <div className="min-w-[66px] pr-1">
                          <p className="text-[11.5px] font-medium leading-tight text-theme-ink">
                            Aspirin
                          </p>
                          <p className="text-[8.5px] text-[#7c8c99]">120 mg, Daily</p>
                        </div>
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e5edf2]/80 text-[#9db4c4]"
                          aria-hidden="true"
                        >
                          <EyeOff className="h-3 w-3" strokeWidth={1.7} />
                        </span>
                      </div>

                      {/* Node 2: Screening (23.09) */}
                      <div className="absolute left-[20.4%] top-[104px] z-10 flex items-center gap-2 rounded-full border border-[#eef3f6] bg-[#f6f9fb]/95 p-1 pr-2.5 shadow-[0_8px_20px_rgba(148,175,194,0.12)]">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1f242a] bg-white text-[#1f242a]">
                          <HeartPulse className="h-4 w-4" strokeWidth={1.6} />
                        </span>
                        <div className="min-w-[78px] pr-1">
                          <p className="text-[11.5px] font-medium leading-tight text-theme-ink">
                            Screening
                          </p>
                          <p className="text-[8.5px] text-[#7c8c99]">Dr. Walter White</p>
                        </div>
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e5edf2]/80 text-[#9db4c4]"
                          aria-hidden="true"
                        >
                          <EyeOff className="h-3 w-3" strokeWidth={1.7} />
                        </span>
                      </div>

                      {/* Node 3: Location pin + Add button (06.10) */}
                      <div className="absolute left-[50.5%] top-[44px] z-10 flex items-center gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1f242a] bg-white text-[#1f242a] shadow-[0_6px_16px_rgba(148,175,194,0.14)]">
                          <MapPin className="h-4 w-4" strokeWidth={1.6} />
                        </span>
                        <button
                          type="button"
                          aria-label="Add schedule stop"
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-theme-primary text-white shadow-[0_6px_16px_rgba(117,191,226,0.38)] transition hover:bg-theme-primary-hover"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </button>
                      </div>

                      {/* Node 4: Summarizing card (19.10) */}
                      <div className="absolute right-[1.5%] top-[74px] z-10 w-[198px] rounded-[18px] border border-[#96b2c2]/75 bg-white p-3.5 shadow-[0_14px_30px_rgba(148,175,194,0.15)]">
                        <p className="text-[12.5px] font-medium leading-tight text-theme-ink">
                          Summarizing
                        </p>
                        <p className="mt-0.5 text-[9px] tabular-nums text-[#7c8c99]">
                          15.09 – 19.10
                        </p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="relative h-7 w-7 overflow-hidden rounded-full border border-[#eef3f7]">
                              <Image
                                src="/images/avatar-doctor-2.jpg"
                                alt="Assigned therapist"
                                fill
                                sizes="28px"
                                className="object-cover object-top"
                              />
                            </span>
                            <span className="text-[10px] font-medium text-theme-ink">
                              Therapist
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label="Call therapist"
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#edf2f6] bg-white text-theme-ink shadow-[0_4px_12px_rgba(148,175,194,0.16)] transition hover:border-[#8ecae6] hover:text-[#3d98c4]"
                          >
                            <Phone className="h-3.5 w-3.5" strokeWidth={1.7} />
                          </button>
                        </div>
                      </div>

                      {/* Date labels above ruler */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-[26px] text-[10px] font-medium tabular-nums text-[#3f4b56]">
                        <span className="absolute left-[8.8%] -translate-x-1/2">15.09</span>
                        <span className="absolute left-[25%] -translate-x-1/2">23.09</span>
                        <span className="absolute left-[54.8%] -translate-x-1/2">06.10</span>
                        <span className="absolute left-[87.2%] -translate-x-1/2">19.10</span>
                      </div>

                      {/* Bottom horizontal timeline ruler with tick marks */}
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between border-t border-[#e9eff3] pt-1.5"
                        aria-hidden="true"
                      >
                        {Array.from({ length: TICK_COUNT }).map((_, index) => (
                          <span
                            key={index}
                            className={`w-px rounded-full ${
                              MAJOR_TICKS.has(index)
                                ? "h-2.5 bg-[#9bb6c7]"
                                : "h-1 bg-[#d8e3ea]"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wrist flexion exercise card */}
              <div className="relative h-[304px] w-full overflow-hidden rounded-[26px] bg-[#bed5e2] shadow-[0_18px_46px_rgba(148,175,194,0.2)] sm:h-[320px] lg:h-[296px] xl:h-[304px]">
                {/* Top segmented progress bars */}
                <div className="absolute inset-x-4 top-3.5 z-10 grid grid-cols-3 gap-1.5" aria-hidden="true">
                  <div className="h-[2.5px] overflow-hidden rounded-full bg-white/40">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(68, progressRatio * 300))}%` }}
                    />
                  </div>
                  <div className="h-[2.5px] overflow-hidden rounded-full bg-white/40">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, (progressRatio - 0.33) * 300))}%`,
                      }}
                    />
                  </div>
                  <div className="h-[2.5px] overflow-hidden rounded-full bg-white/40">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(0, (progressRatio - 0.66) * 300))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Hands photo */}
                <Image
                  src="/images/health-path-wrist.jpg"
                  alt="Hands demonstrating a wrist flexion physiotherapy stretch"
                  fill
                  sizes="(max-width: 1024px) 100vw, 240px"
                  className="object-cover object-bottom"
                />

                {/* Soft bottom scrim for legible white text */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#547589]/40 via-[#547589]/10 to-transparent"
                  aria-hidden="true"
                />

                {/* Bottom label and timer controls */}
                <div className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between gap-2">
                  <span className="text-[16px] font-light italic leading-none tracking-[-0.01em] text-white drop-shadow-xs">
                    Wrist flexion
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-8 items-center rounded-full bg-white/92 px-3 text-[10px] font-medium tabular-nums text-[#51616e] shadow-xs backdrop-blur-sm">
                      {secondsLeft} sec
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      aria-label={isPlaying ? "Pause wrist flexion timer" : "Start wrist flexion timer"}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5d7485] shadow-xs transition hover:bg-theme-surface-soft"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5" strokeWidth={2} />
                      ) : (
                        <Play className="h-3.5 w-3.5 translate-x-[0.5px]" strokeWidth={2} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
