import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, Check, ClipboardList, HeartPulse, Sparkles, Stethoscope } from "lucide-react";

const CARD_CHROME =
  "rounded-xl border border-white bg-[#ffffffeb] shadow-[0_8px_18px_-12px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_41%,var(--theme-ink))_40%,transparent)]";

const ICON_TILE =
  "grid size-[30px] place-items-center rounded-lg bg-[color-mix(in_srgb,var(--theme-primary)_27%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_63%,var(--theme-ink))]";

const PANEL_BASE =
  "relative min-h-[clamp(260px,29vw,410px)] overflow-hidden rounded-[clamp(15px,1.6vw,24px)] border border-[color-mix(in_srgb,var(--theme-primary)_26%,var(--theme-surface))]";

const LINK_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color-mix(in_srgb,var(--theme-primary)_41%,var(--theme-ink))]";

const PERSON_DELAYS = [
  "motion-safe:[animation-delay:550ms]",
  "motion-safe:[animation-delay:900ms]",
];

export function HeroSection({
  title,
  description,
  primaryAction = { label: "Get started", href: "/signup" },
  secondaryAction = { label: "Explore the platform", href: "#features" },
  className = "",
}: {
  title?: ReactNode;
  description?: ReactNode;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  className?: string;
}) {
  return (
    <section id="home" className={`bg-[linear-gradient(180deg,#fafcfe_0%,#f5f9fc_76%,#fff_100%)] px-5 pb-[clamp(36px,5vw,72px)] pt-[clamp(112px,12vw,160px)] text-theme-ink ${className}`}>
      <div className="mx-auto max-w-[1180px]">
        <div className="text-center">
          <p className="inline-flex items-center gap-[7px] text-[0.8rem] font-semibold text-[color-mix(in_srgb,var(--theme-primary)_46%,var(--theme-ink))]"><Activity size={15} aria-hidden="true" className="text-[color-mix(in_srgb,var(--theme-primary)_82%,var(--theme-ink))]" /> Lifecare Hospital Platform</p>
          <h1 className="mt-[15px] text-[clamp(2.8rem,7vw,6.5rem)] font-semibold leading-[0.99] tracking-[-0.065em] max-[480px]:text-[clamp(2.45rem,11vw,3.2rem)]">{title ?? <>Healthcare Built<br />Around Your Teams.</>}</h1>
          <p className="mx-auto mt-5 max-w-[650px] text-[clamp(1rem,1.5vw,1.25rem)] leading-normal text-theme-body">{description ?? "Connect clinical care, hospital operations, and insights in one workspace."}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link href={primaryAction.href} className={`inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] bg-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] px-6 text-sm font-semibold text-white hover:bg-[color-mix(in_srgb,var(--theme-primary)_29%,var(--theme-ink))] ${LINK_FOCUS}`}>{primaryAction.label} <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href={secondaryAction.href} className={`inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_64%,var(--theme-surface))] bg-white px-6 text-sm font-semibold text-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] hover:bg-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] ${LINK_FOCUS}`}>{secondaryAction.label}</Link>
          </div>
        </div>
        <div className="mt-[clamp(32px,4.5vw,64px)] grid grid-cols-3 gap-[clamp(12px,1.5vw,22px)] max-[760px]:grid-cols-2 max-[480px]:grid-cols-1">
          <div className={`${PANEL_BASE} bg-[linear-gradient(145deg,color-mix(in_srgb,var(--theme-primary)_16%,var(--theme-surface)),color-mix(in_srgb,var(--theme-primary)_27%,var(--theme-surface)))] p-[clamp(18px,2.5vw,34px)] max-[480px]:min-h-[250px]`} aria-hidden="true">
            <div>
              <span className="grid size-[38px] place-items-center rounded-[11px] bg-white text-[color-mix(in_srgb,var(--theme-primary)_72%,var(--theme-ink))]"><ClipboardList size={20} /></span>
              <h2 className="mt-3 text-[clamp(1.2rem,2vw,1.75rem)] font-[650] tracking-[-0.045em]">Care at every step</h2>
              <p className="mt-1.5 max-w-[250px] text-sm leading-normal text-theme-body">Keep patient journeys connected from check-in to follow-up.</p>
            </div>
            <div className={`${CARD_CHROME} absolute bottom-[16%] left-[10%] right-[10%] p-[15px] motion-safe:animate-reveal-card motion-safe:[animation-delay:400ms]`}>
              <div className="flex items-center gap-[9px] text-[0.9rem]"><span className={ICON_TILE}><HeartPulse size={17} /></span><strong>Patient record</strong></div>
              <div className="mt-3 flex items-center justify-between gap-[9px] text-[0.7rem] text-theme-body"><span>Visit summary</span><b className="inline-flex items-center gap-[3px] text-[#367b65]"><Check size={12} /> Updated</b></div>
            </div>
            <span className="absolute bottom-[5%] right-[8%] size-2 rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_100%,var(--theme-surface))] shadow-[-13px_0_color-mix(in_srgb,var(--theme-primary)_68%,var(--theme-surface)),-26px_0_color-mix(in_srgb,var(--theme-primary)_44%,var(--theme-surface))] motion-safe:animate-reveal-card motion-safe:[animation-delay:1150ms]" />
          </div>
          <div className={`${PANEL_BASE} bg-[linear-gradient(155deg,color-mix(in_srgb,var(--theme-primary)_16%,var(--theme-surface)),color-mix(in_srgb,var(--theme-primary)_23%,var(--theme-surface)))] max-[480px]:min-h-[250px]`} aria-hidden="true">
            <div className="absolute left-[10%] right-[10%] top-[12%] grid gap-2.5">
              {[{ image: "/images/avatar-doctor-1.jpg", name: "Care team", role: "Clinical workspace" }, { image: "/images/avatar-doctor-2.jpg", name: "Coordinator", role: "Hospital operations" }].map((person, index) => (
                <div className={`${CARD_CHROME} flex items-center gap-[9px] p-2 motion-safe:animate-reveal-card ${PERSON_DELAYS[index]}`} key={person.name}>
                  <span className="relative block size-[43px] flex-none overflow-hidden rounded-[10px]"><Image src={person.image} alt="" fill sizes="48px" className="object-cover object-[center_20%]" /></span>
                  <span><strong className="block text-[0.85rem]">{person.name}</strong><small className="block text-[0.7rem] text-theme-muted">{person.role}</small></span>
                </div>
              ))}
            </div>
            <div className="absolute bottom-[20%] left-1/2 top-[52%] origin-top border-l border-[color-mix(in_srgb,var(--theme-primary)_64%,var(--theme-surface))] motion-safe:animate-reveal-line motion-safe:[animation-delay:1200ms]" />
            <div className={`${CARD_CHROME} absolute bottom-[10%] left-[10%] right-[10%] flex items-center gap-[9px] p-3 text-[0.75rem] text-[color-mix(in_srgb,var(--theme-primary)_50%,var(--theme-ink))] motion-safe:animate-reveal-card motion-safe:[animation-delay:1550ms]`}><CalendarDays size={17} /><span>Appointments synced</span><Check size={15} className="ml-auto text-[#36866b]" /></div>
          </div>
          <div className={`${PANEL_BASE} bg-[color-mix(in_srgb,var(--theme-primary)_30%,var(--theme-surface))] max-[760px]:col-span-full max-[760px]:min-h-[290px] max-[480px]:col-auto max-[480px]:min-h-[250px]`} aria-hidden="true">
            <Image src="/images/hero-doctor.jpg" alt="" fill priority sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-[73%_center] max-[760px]:object-[73%_35%]" />
            <span className="absolute left-[8%] top-[8%] grid size-9 place-items-center rounded-full bg-[#ffffffd9] text-[color-mix(in_srgb,var(--theme-primary)_55%,var(--theme-ink))] motion-safe:animate-reveal-card motion-safe:[animation-delay:450ms]"><Stethoscope size={21} /></span>
            <div className="absolute bottom-[7%] right-[7%] grid w-[min(74%,230px)] gap-[7px] motion-safe:animate-gentle-float">
              <div className={`${CARD_CHROME} flex items-center gap-[9px] px-[13px] py-2.5 motion-safe:animate-reveal-card motion-safe:[animation-delay:950ms]`}><span className={ICON_TILE}><Sparkles size={16} /></span><div><strong className="block text-[0.85rem]">Care overview</strong><small className="block text-[0.7rem] text-theme-muted">Team connected</small></div></div>
              <div className={`${CARD_CHROME} px-[13px] py-2.5 motion-safe:animate-reveal-card motion-safe:[animation-delay:1350ms]`}>
                <div className="flex items-center justify-between text-[0.7rem] text-theme-body"><span>Care plan updated</span><Check size={13} className="text-[#367b65]" /></div>
                <span className="mt-[7px] block h-[5px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_23%,var(--theme-surface))]"><i className="block h-full w-full origin-left rounded-[inherit] bg-[color-mix(in_srgb,var(--theme-primary)_96%,var(--theme-ink))] motion-safe:animate-fill-progress motion-safe:[animation-delay:1700ms]" /></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
