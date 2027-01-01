"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";

const APPROACH_SLIDES = [
  {
    index: "01",
    title: "Biomaterials",
    description: (
      <>
        Precision-engineered <span className="text-theme-accent-strong">clinical scaffolds</span> formulated
        in sterile cleanrooms to support <span className="text-theme-accent-strong">faster recovery</span>{" "}
        and tissue resilience.
      </>
    ),
    image: "/images/production-microscope.jpg",
    imageAlt: "Laboratory microscope inspecting biomaterial structures",
  },
  {
    index: "02",
    title: "Probiotics",
    description: (
      <>
        They <span className="text-theme-accent-strong">help balance</span> the microbiota in the{" "}
        <span className="text-theme-accent-strong">gut</span> and can improve{" "}
        <span className="text-theme-accent-strong">digestion</span> and the{" "}
        <span className="text-theme-accent-strong">immune system.</span>
      </>
    ),
    image: "/images/approach-probiotics.jpg",
    imageAlt: "3D cluster of pastel mint and sky-blue probiotic cultures",
  },
  {
    index: "03",
    title: "Diagnostics",
    description: (
      <>
        Integrated <span className="text-theme-accent-strong">assay reagents</span> built for rapid{" "}
        <span className="text-theme-accent-strong">turnaround</span> and consistent{" "}
        <span className="text-theme-accent-strong">analytical precision.</span>
      </>
    ),
    image: "/images/production-scientist.jpg",
    imageAlt: "Bioengineering scientist inspecting a diagnostic sample tube",
  },
] as const;

const TEAM_CARDS_LEFT = [
  { specialty: "Podiatrist", avatar: "/images/avatar-doctor-2.jpg", faded: true },
  { specialty: "Therapist", avatar: "/images/avatar-doctor-1.jpg", faded: false },
  { specialty: "Surgeon", avatar: "/images/avatar-doctor-2.jpg", faded: true },
] as const;

const TEAM_CARDS_RIGHT = [
  { specialty: "Allergist", avatar: "/images/avatar-doctor-3.jpg", faded: true },
  { specialty: "Cardiologist", avatar: "/images/avatar-doctor-2.jpg", faded: false },
  { specialty: "Nutritionist", avatar: "/images/avatar-doctor-1.jpg", faded: true },
] as const;

function EyebrowPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-theme-border bg-white px-3.5 py-1 text-[10px] font-medium uppercase tracking-[0.09em] text-[#3c4650]">
      {label}
    </span>
  );
}

/** Section 3: OUR APPROACH — wide frosted carousel showcasing in-house materials. */
export function OurApproachSection({ className = "" }: { className?: string }) {
  const [activeIdx, setActiveIdx] = useState(1);
  const slide = APPROACH_SLIDES[activeIdx];
  const prevSlide = APPROACH_SLIDES[(activeIdx - 1 + APPROACH_SLIDES.length) % APPROACH_SLIDES.length];
  const nextSlide = APPROACH_SLIDES[(activeIdx + 1) % APPROACH_SLIDES.length];

  return (
    <section
      id="approach"
      aria-labelledby="our-approach-heading"
      className={`overflow-x-clip bg-theme-bg py-16 sm:py-24 ${className}`}
    >
      {/* Header */}
      <div className="mx-auto max-w-[1220px] px-4 sm:px-8">
        <div className="grid gap-6 md:grid-cols-[200px_minmax(0,1fr)_auto] md:items-start">
          <div className="pt-2">
            <EyebrowPill label="OUR APPROACH" />
          </div>

          <h2
            id="our-approach-heading"
            className="max-w-[660px] text-[2rem] font-normal leading-[1.09] tracking-[-0.038em] text-theme-ink sm:text-[2.65rem] lg:text-[3.05rem]"
          >
            <span className="text-theme-accent">At Lifecare,</span> we have developed a service using
            in-house manufactured materials.
          </h2>

          {/* Vertical pager controls */}
          <div className="flex flex-row md:flex-col w-fit overflow-hidden rounded-[10px] border border-[#ebf1f5] bg-white shadow-[0_6px_18px_rgba(148,175,194,0.1)] md:mt-6">
            <button
              type="button"
              aria-label="Previous approach material"
              onClick={() =>
                setActiveIdx((prev) => (prev - 1 + APPROACH_SLIDES.length) % APPROACH_SLIDES.length)
              }
              className="flex h-8 w-8 items-center justify-center border-r border-[#eef3f7] text-theme-muted transition hover:bg-[#f4f9fc] hover:text-theme-ink md:border-b md:border-r-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              aria-label="Next approach material"
              onClick={() => setActiveIdx((prev) => (prev + 1) % APPROACH_SLIDES.length)}
              className="flex h-8 w-8 items-center justify-center text-theme-muted transition hover:bg-[#f4f9fc] hover:text-theme-ink"
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </div>

      {/* Peek carousel rail */}
      <div className="relative mt-10 sm:mt-12">
        <div className="mx-auto flex max-w-[1440px] items-stretch gap-4 px-2 sm:gap-5 sm:px-4">
          {/* Left frosted peek card */}
          <button
            type="button"
            aria-label={`View ${prevSlide.title}`}
            onClick={() =>
              setActiveIdx((prev) => (prev - 1 + APPROACH_SLIDES.length) % APPROACH_SLIDES.length)
            }
            className="hidden w-[64px] shrink-0 overflow-hidden rounded-r-[26px] border border-l-0 border-[#f1f5f8] bg-gradient-to-br from-[#f3f8fc] to-[#fafcfe] opacity-75 transition hover:opacity-100 md:block lg:w-[88px]"
          />

          {/* Main active slide card */}
          <div className="relative flex min-h-[340px] flex-1 flex-col justify-between overflow-hidden rounded-[28px] border border-theme-border bg-[radial-gradient(ellipse_at_50%_50%,#ffffff_0%,#f4f9fc_62%,#edf5fa_100%)] p-6 shadow-[0_18px_50px_rgba(148,175,194,0.1)] sm:min-h-[395px] sm:p-9">
            {/* Top-left title block */}
            <div className="relative z-10 max-w-[240px]">
              <p className="text-[10px] font-medium tabular-nums text-theme-muted">{slide.index}</p>
              <h3 className="mt-2 text-[1.55rem] font-light italic leading-tight tracking-[-0.02em] text-theme-ink sm:text-[1.85rem]">
                {slide.title}
              </h3>
            </div>

            {/* Centered visual */}
            <div className="relative mx-auto my-4 h-[200px] w-[220px] sm:absolute sm:left-1/2 sm:top-1/2 sm:my-0 sm:h-[310px] sm:w-[320px] sm:-translate-x-1/2 sm:-translate-y-1/2 lg:h-[338px] lg:w-[356px]">
              <Image
                src={slide.image}
                alt={slide.imageAlt}
                fill
                sizes="(max-width: 640px) 220px, 360px"
                className={
                  slide.index === "02"
                    ? "object-contain mix-blend-multiply"
                    : "rounded-[22px] object-cover shadow-[0_14px_34px_rgba(148,175,194,0.18)]"
                }
              />
            </div>

            {/* Bottom-left description */}
            <p className="relative z-10 max-w-[205px] text-[11px] leading-[1.58] text-theme-body">
              {slide.description}
            </p>

            {/* Right vertical MORE INFO rail */}
            <Link
              href="#production"
              aria-label={`More info about ${slide.title}`}
              className="absolute bottom-6 right-5 top-6 z-10 hidden w-9 items-center justify-center rounded-[12px] border border-[#dce6ed] bg-white/75 text-[#2c3640] transition hover:border-theme-accent hover:bg-white sm:flex"
            >
              <span className="rotate-180 text-[9px] font-medium uppercase tracking-[0.14em] [writing-mode:vertical-rl]">
                MORE INFO
              </span>
            </Link>
          </div>

          {/* Right frosted peek card */}
          <button
            type="button"
            aria-label={`View ${nextSlide.title}`}
            onClick={() => setActiveIdx((prev) => (prev + 1) % APPROACH_SLIDES.length)}
            className="hidden w-[64px] shrink-0 overflow-hidden rounded-l-[26px] border border-r-0 border-[#f1f5f8] bg-gradient-to-bl from-[#f3f8fc] to-[#fafcfe] opacity-75 transition hover:opacity-100 md:block lg:w-[88px]"
          />
        </div>
      </div>
    </section>
  );
}

/** Section 4: Production — laboratory showcase with overlapping butter-yellow badge. */
export function ProductionSection({ className = "" }: { className?: string }) {
  return (
    <section
      id="production"
      aria-labelledby="production-heading"
      className={`overflow-x-clip bg-theme-bg px-4 py-16 sm:px-8 sm:py-24 ${className}`}
    >
      <div className="mx-auto max-w-[1220px]">
        {/* Centered heading + more pill */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <h2
            id="production-heading"
            className="text-[2.6rem] font-normal leading-none tracking-[-0.042em] text-theme-ink sm:text-[3.5rem] lg:text-[4rem]"
          >
            Production
          </h2>
          <Link
            href="/modules/clinical/lab"
            className="inline-flex h-8 items-center rounded-full border border-[#edf2f5] bg-white px-4 text-[11px] font-medium text-theme-accent-strong shadow-[0_6px_18px_rgba(148,175,194,0.13)] transition hover:border-[#b9dff0] hover:text-theme-accent-strong"
          >
            more
          </Link>
        </div>

        {/* Main light blue production showcase panel */}
        <div className="relative mt-10 rounded-[28px] border border-[#ecf3f7] bg-[linear-gradient(125deg,#eef5fb_0%,#f7fafd_58%,#f4f8fc_100%)] p-5 pb-12 sm:mt-12 sm:p-7 sm:pb-12">
          <div className="grid gap-6 lg:grid-cols-[215px_minmax(0,1fr)_225px] lg:items-stretch">
            {/* Left metadata column */}
            <div className="flex flex-col justify-between gap-8 pt-2">
              <div className="flex items-start gap-3">
                {/* Tiny horizontal scale gauge */}
                <div className="flex flex-col gap-[5px] pt-1" aria-hidden="true">
                  <span className="block h-px w-2 bg-[#cbd6df]" />
                  <span className="block h-[1.5px] w-4 bg-[#1f242a]" />
                  <span className="block h-px w-2 bg-[#cbd6df]" />
                  <span className="block h-px w-2 bg-[#cbd6df]" />
                  <span className="block h-px w-2 bg-[#cbd6df]" />
                </div>
                <p className="text-[10.5px] font-medium text-theme-ink">
                  Bioengineering laboratory
                </p>
              </div>

              <p className="max-w-[185px] text-[10.5px] leading-[1.58] text-[#4e5c68]">
                <span className="text-theme-accent-strong">Product manufacturing</span> involves a number of
                steps to ensure <span className="text-theme-accent-strong">high quality</span> and{" "}
                <span className="text-theme-accent-strong">product safety.</span>
              </p>
            </div>

            {/* Center scientist photo + overlapping yellow badge */}
            <div className="relative">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-[#dfe6ea] shadow-[0_14px_34px_rgba(148,175,194,0.14)]">
                <Image
                  src="/images/production-scientist.jpg"
                  alt="Bioengineering laboratory scientist inspecting an amber sample tube"
                  fill
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover object-center"
                />
              </div>

              {/* Butter-yellow overlapping card */}
              <div className="relative z-10 -mt-10 ml-auto mr-2 flex w-[228px] items-stretch justify-between gap-3 rounded-[18px] bg-[#f8f48c] p-4 shadow-[0_16px_38px_rgba(148,175,194,0.18)] sm:absolute sm:-bottom-8 sm:right-[-16px] sm:mt-0 sm:w-[252px] sm:p-5">
                <div className="flex flex-col justify-between">
                  <span className="text-[9.5px] font-medium tabular-nums text-[#5b5a2a]">03</span>
                  <h3 className="mt-4 text-[16px] font-normal leading-[1.15] tracking-[-0.02em] text-theme-ink sm:text-[17px]">
                    Bioengineering
                    <br />
                    laboratory
                  </h3>
                </div>
                <Link
                  href="/modules/clinical/lab"
                  aria-label="More info about Bioengineering laboratory"
                  className="flex items-center justify-center border-l border-[#d8d36f] pl-3 text-[#2a2a1d] transition hover:opacity-70"
                >
                  <span className="rotate-180 text-[8.5px] font-medium uppercase tracking-[0.14em] [writing-mode:vertical-rl]">
                    MORE INFO
                  </span>
                </Link>
              </div>
            </div>

            {/* Right softly faded microscope preview card */}
            <div className="relative hidden overflow-hidden rounded-[22px] bg-[#e9f0f5] lg:block">
              <Image
                src="/images/production-microscope.jpg"
                alt="Optical microscope preview in the next laboratory stage"
                fill
                sizes="230px"
                className="object-cover opacity-55"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(270deg,rgba(244,248,252,0.92)_0%,rgba(244,248,252,0.45)_52%,rgba(244,248,252,0.12)_100%)]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Section 5: OUR GOALS — 3-column connected circular diagram. */
export function OurGoalsSection({ className = "" }: { className?: string }) {
  return (
    <section
      id="goals"
      aria-labelledby="our-goals-heading"
      className={`overflow-x-clip bg-theme-bg px-4 py-16 sm:px-8 sm:py-24 ${className}`}
    >
      <div className="mx-auto max-w-[1220px]">
        {/* Header row */}
        <div className="grid gap-6 md:grid-cols-[200px_minmax(0,1fr)] md:items-start">
          <div className="pt-2">
            <EyebrowPill label="OUR GOALS" />
          </div>
          <h2
            id="our-goals-heading"
            className="max-w-[660px] text-[2rem] font-normal leading-[1.09] tracking-[-0.038em] text-theme-ink sm:text-[2.65rem] lg:text-[3.05rem]"
          >
            Toward a healthy future.
            <br />
            <span className="text-theme-accent">Our goals</span> are your health
            <br />
            and better medicine.
          </h2>
        </div>

        {/* 3-column connected circles */}
        <div className="mx-auto mt-14 grid max-w-[920px] gap-12 md:grid-cols-3 md:gap-8 lg:mr-auto lg:ml-[96px]">
          {/* Goal 1 */}
          <div className="flex flex-col items-center">
            <div className="flex h-[214px] w-[214px] items-center justify-center rounded-full border border-theme-accent bg-white px-8 text-center text-[12px] font-normal leading-[1.38] text-theme-ink sm:h-[224px] sm:w-[224px]">
              Improving accessibility and quality of medical services
            </div>
            <span className="h-[68px] w-px bg-theme-accent" aria-hidden="true" />
            <div className="relative mt-2 flex h-[132px] w-[132px] items-center justify-center">
              <span
                className="pointer-events-none absolute -right-4 -top-2 h-[66px] w-[66px] rounded-full border border-dashed border-[#cad4db]"
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full w-full items-center justify-center rounded-full bg-[#f8f38b] px-5 text-center text-[9.5px] leading-[1.38] text-[#282b1c]">
                Ensuring accessibility of medical care for all segments of the population
              </div>
            </div>
          </div>

          {/* Goal 2 */}
          <div className="flex flex-col items-center">
            <div className="flex h-[214px] w-[214px] items-center justify-center rounded-full border border-dashed border-[#cfd8df] bg-white px-8 text-center text-[12px] font-normal leading-[1.38] text-theme-ink sm:h-[224px] sm:w-[224px]">
              Fostering a healthy and responsible community
            </div>
            <span className="h-[98px] w-px bg-theme-accent" aria-hidden="true" />
            <div className="relative mt-2 flex h-[156px] w-[156px] items-center justify-center">
              <span
                className="pointer-events-none absolute -left-5 bottom-2 h-[72px] w-[72px] rounded-full border border-dashed border-[#cad4db]"
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full w-full items-center justify-center rounded-full bg-[#c5d7ec] px-6 text-center text-[9.5px] leading-[1.38] text-[#1e2c3a]">
                Guaranteeing confidentiality and protection of patient data
              </div>
            </div>
          </div>

          {/* Goal 3 */}
          <div className="flex flex-col items-center">
            <div className="flex h-[214px] w-[214px] items-center justify-center rounded-full border border-[#eceea6] bg-white px-8 text-center text-[12px] font-normal leading-[1.38] text-theme-ink sm:h-[224px] sm:w-[224px]">
              Striving for innovation and development of medical science:
            </div>
            <span className="h-[52px] w-px bg-theme-accent" aria-hidden="true" />
            <div className="relative mt-2 flex h-[132px] w-[132px] items-center justify-center">
              <span
                className="pointer-events-none absolute -left-3 -top-2 h-[54px] w-[54px] rounded-full border border-dashed border-[#cad4db]"
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full w-full items-center justify-center rounded-full bg-theme-primary px-5 text-center text-[9.5px] leading-[1.38] text-white">
                Supporting scientific research and medical discoveries
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Section 6: OUR TEAM — staggered check-in mosaic paired with team editorial copy. */
export function OurTeamSection({ className = "" }: { className?: string }) {
  return (
    <section
      id="team"
      aria-labelledby="our-team-heading"
      className={`overflow-x-clip bg-theme-bg px-4 py-16 sm:px-8 sm:py-24 ${className}`}
    >
      <div className="mx-auto max-w-[1220px]">
        <div className="grid gap-12 lg:grid-cols-[290px_minmax(0,1fr)] lg:items-center lg:gap-16">
          {/* Left column: Eyebrow + softly masked clinician check-in mosaic */}
          <div className="flex flex-col gap-6">
            <div>
              <EyebrowPill label="OUR TEAM" />
            </div>

            <div className="relative mx-auto flex w-full max-w-[260px] items-center justify-center gap-3 overflow-hidden py-6 lg:mx-0">
              {/* Thin vertical accent rail with chevron */}
              <div
                className="absolute left-0 top-10 bottom-10 flex flex-col items-center justify-center border-l border-[#d8eaf3] pl-1 text-theme-accent"
                aria-hidden="true"
              >
                <ChevronUp className="h-2.5 w-2.5" strokeWidth={2} />
                <ChevronDown className="h-2.5 w-2.5" strokeWidth={2} />
              </div>

              {/* Staggered card columns */}
              <div className="ml-3 grid w-full grid-cols-2 gap-3">
                <div className="flex flex-col gap-3">
                  {TEAM_CARDS_LEFT.map((doc) => (
                    <div
                      key={doc.specialty}
                      className={`flex flex-col items-center rounded-[16px] border border-[#f2f6f9] bg-white px-2.5 py-3 shadow-[0_8px_22px_rgba(148,175,194,0.1)] transition ${
                        doc.faded ? "opacity-35" : "opacity-100"
                      }`}
                    >
                      <span className="relative h-9 w-9 overflow-hidden rounded-full bg-[#f4f8fb]">
                        <Image
                          src={doc.avatar}
                          alt={doc.specialty}
                          fill
                          sizes="36px"
                          className="object-cover object-top"
                        />
                      </span>
                      <span className="mt-1.5 text-[8.5px] font-medium text-[#2c3640]">
                        {doc.specialty}
                      </span>
                      <span className="mt-1.5 inline-flex w-full items-center justify-center rounded-full bg-theme-primary px-2 py-1 text-[7.5px] font-medium uppercase tracking-[0.06em] text-white">
                        CHECK IN
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-col gap-3">
                  {TEAM_CARDS_RIGHT.map((doc) => (
                    <div
                      key={doc.specialty}
                      className={`flex flex-col items-center rounded-[16px] border border-[#f2f6f9] bg-white px-2.5 py-3 shadow-[0_8px_22px_rgba(148,175,194,0.1)] transition ${
                        doc.faded ? "opacity-35" : "opacity-100"
                      }`}
                    >
                      <span className="relative h-9 w-9 overflow-hidden rounded-full bg-[#f4f8fb]">
                        <Image
                          src={doc.avatar}
                          alt={doc.specialty}
                          fill
                          sizes="36px"
                          className="object-cover object-top"
                        />
                      </span>
                      <span className="mt-1.5 text-[8.5px] font-medium text-[#2c3640]">
                        {doc.specialty}
                      </span>
                      <span className="mt-1.5 inline-flex w-full items-center justify-center rounded-full bg-theme-primary px-2 py-1 text-[7.5px] font-medium uppercase tracking-[0.06em] text-white">
                        CHECK IN
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top and bottom ethereal white fade masks */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white via-white/80 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/80 to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Right column: Editorial headline & CTA links */}
          <div className="max-w-[700px]">
            <h2
              id="our-team-heading"
              className="text-[2.15rem] font-normal leading-[1.09] tracking-[-0.038em] text-theme-ink sm:text-[2.85rem] lg:text-[3.3rem]"
            >
              <span className="text-theme-accent">At Lifecare Hospital,</span> our success is driven
              by the expertise and commitment of our medical team.
            </h2>

            <p className="mt-6 max-w-[390px] text-[13.5px] leading-[1.6] text-[#55616d]">
              Our doctors are not just healthcare professionals; they are compassionate healers and
              dedicated advocates for your well-being.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link
                href="/dashboard/staff"
                className="inline-flex items-center gap-3 rounded-full border border-[#ecf1f5] bg-[#f4f7f9] py-2 pl-5 pr-2 text-[12px] font-medium text-theme-ink transition hover:border-[#b9dff0] hover:bg-[#edf6fb]"
              >
                <span>Our team</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-theme-accent-strong shadow-xs">
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
              </Link>

              <Link
                href="/modules/clinical/lab"
                className="text-[12px] font-medium text-[#6f7e8a] underline decoration-[#c6d1d9] underline-offset-4 transition hover:text-theme-ink hover:decoration-[#78bfe0]"
              >
                Labs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
