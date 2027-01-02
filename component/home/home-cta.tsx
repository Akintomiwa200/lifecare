import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, FlaskConical, HeartPulse, Hospital, Pill, Stethoscope } from "lucide-react";

const TRAIL_ICON_BASE =
  "grid aspect-square w-[clamp(30px,5vw,58px)] place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--theme-primary)_34%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_75%,var(--theme-ink))]";

const TRAIL_ICON_EXTRAS = [
  "opacity-30 max-[640px]:hidden",
  "opacity-60",
  "opacity-60 -translate-y-2 mr-[clamp(72px,10vw,124px)] max-[640px]:mr-[76px]",
  "opacity-60 -translate-y-2",
  "opacity-60",
  "opacity-30 max-[640px]:hidden",
];

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color-mix(in_srgb,var(--theme-primary)_41%,var(--theme-ink))]";

export function HomeCta() {
  return (
    <section id="pricing" className="px-[clamp(16px,6vw,96px)] pt-[clamp(24px,5vw,72px)]" aria-labelledby="home-cta-heading">
      <div className="relative isolate mx-auto max-w-[1280px] overflow-hidden rounded-[clamp(24px,3vw,44px)] border border-[color-mix(in_srgb,var(--theme-primary)_31%,var(--theme-surface))] bg-[radial-gradient(ellipse_at_50%_40%,#ffffff_0%,transparent_60%),linear-gradient(180deg,#f5fafc_0%,color-mix(in_srgb,var(--theme-primary)_21%,var(--theme-surface))_64%,color-mix(in_srgb,var(--theme-primary)_29%,var(--theme-surface))_100%)] px-5 pb-[clamp(28px,5vw,64px)] pt-[clamp(30px,5vw,72px)] shadow-[0_22px_45px_-25px_rgba(29,60,82,0.35)] before:pointer-events-none before:absolute before:bottom-[-45%] before:left-[-28%] before:z-[-1] before:h-[83%] before:w-[78%] before:rotate-12 before:rounded-[50%] before:border before:border-white/70 before:bg-[color-mix(in_srgb,var(--theme-primary)_21%,var(--theme-surface))] before:content-[''] after:pointer-events-none after:absolute after:bottom-[-45%] after:right-[-28%] after:z-[-1] after:h-[83%] after:w-[78%] after:-rotate-12 after:rounded-[50%] after:border after:border-white/70 after:bg-[color-mix(in_srgb,var(--theme-primary)_21%,var(--theme-surface))] after:content-['']">
        <div className="text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_32%,var(--theme-surface))] bg-white px-2.5 py-[5px] text-[0.6875rem] font-semibold text-[color-mix(in_srgb,var(--theme-primary)_35%,var(--theme-ink))] shadow-[0_2px_5px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_24%,var(--theme-ink))_5%,transparent)]"><span className="size-[7px] rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_83%,var(--theme-ink))] shadow-[0_0_0_3px_color-mix(in_srgb,var(--theme-primary)_21%,var(--theme-surface))]" /> Let’s build together</p>
          <h2 id="home-cta-heading" className="mt-4 text-[clamp(2rem,4.5vw,4.5rem)] font-[650] leading-[1.04] tracking-[-0.055em]">The Next Possibility<br /><span className="text-[color-mix(in_srgb,var(--theme-primary)_75%,var(--theme-ink))]">Starts Here.</span></h2>
        </div>
        <div className="relative mx-auto mt-2 grid h-[clamp(100px,12vw,158px)] max-w-[760px] place-items-center" aria-hidden="true">
          <div className="absolute inset-0 flex items-center justify-between">
            {[CalendarDays, Pill, Stethoscope, HeartPulse, FlaskConical, Hospital].map((Icon, index) => (
              <span className={`${TRAIL_ICON_BASE} ${TRAIL_ICON_EXTRAS[index]}`} key={index}><Icon size={22} strokeWidth={2.2} className="max-[640px]:size-[17px]" /></span>
            ))}
          </div>
          <div className="relative grid aspect-square w-[clamp(72px,9vw,112px)] place-items-center rounded-full border-[3px] border-[color-mix(in_srgb,var(--theme-primary)_5%,var(--theme-surface))] bg-[linear-gradient(145deg,color-mix(in_srgb,var(--theme-primary)_7%,var(--theme-surface)),color-mix(in_srgb,var(--theme-primary)_56%,var(--theme-surface)))] text-[color-mix(in_srgb,var(--theme-primary)_69%,var(--theme-ink))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--theme-primary)_81%,var(--theme-surface)),inset_0_0_0_2px_color-mix(in_srgb,var(--theme-primary)_36%,var(--theme-surface)),0_12px_18px_-7px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_58%,var(--theme-ink))_53%,transparent)]"><Activity size={40} strokeWidth={2.6} /></div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a href="mailto:hello@lifecare.health" className={`inline-flex items-center justify-center gap-2.5 rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] px-5 py-[11px] text-[0.8125rem] font-semibold text-white transition-[background-color] duration-[160ms] ease-[ease] hover:bg-[color-mix(in_srgb,var(--theme-primary)_29%,var(--theme-ink))] motion-reduce:transition-none ${FOCUS_RING}`}>Let’s Talk <ArrowRight size={15} /></a>
          <Link href="#features" className={`inline-flex items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_46%,var(--theme-surface))] bg-[#f8fcff] px-[19px] py-2.5 text-[0.8125rem] font-semibold text-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] hover:bg-white ${FOCUS_RING}`}>Explore Our Solutions</Link>
        </div>
        <p className="mt-[18px] text-center text-sm leading-normal text-theme-body">Have a challenge worth solving or an idea worth exploring?<br />Let’s start a conversation.</p>
      </div>
    </section>
  );
}
