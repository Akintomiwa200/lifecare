import { Activity, ArrowUpRight, BarChart3, CalendarDays, Check, ClipboardPlus, HeartPulse, Hospital, Users } from "lucide-react";

const CARD_CHROME =
  "overflow-hidden rounded-[22px] border border-[color-mix(in_srgb,var(--theme-primary)_30%,var(--theme-surface))] bg-white shadow-[0_12px_28px_-20px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_53%,var(--theme-ink))_33%,transparent)]";

const ICON_BOX = "grid size-[46px] place-items-center rounded-[14px]";

const PANEL_BOX =
  "w-full rounded-[15px] border border-white bg-white p-[18px] text-[0.8rem] shadow-[0_14px_24px_-14px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_52%,var(--theme-ink))_40%,transparent)]";

export function FeaturesSection() {
  return (
    <section id="features" className="bg-[linear-gradient(180deg,#f8fbfe,color-mix(in_srgb,var(--theme-primary)_13%,var(--theme-surface)))] px-5 py-[clamp(52px,7vw,100px)] text-theme-ink" aria-labelledby="features-heading">
      <div className="mx-auto max-w-[1080px]">
        <header className="mb-[clamp(28px,4vw,52px)] text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--theme-primary)_33%,var(--theme-surface))] bg-[color-mix(in_srgb,var(--theme-primary)_16%,var(--theme-surface))] px-3 py-1.5 text-xs font-semibold text-[color-mix(in_srgb,var(--theme-primary)_46%,var(--theme-ink))]"><Activity size={14} aria-hidden="true" /> One platform, in step</span>
          <h2 id="features-heading" className="mt-[15px] text-[clamp(2rem,3.8vw,3.4rem)] font-[650] leading-[1.08] tracking-[-0.055em]">Everything your teams need<br className="hidden sm:block" /> to move care forward.</h2>
        </header>
        <div className="grid grid-cols-2 gap-[18px] max-[720px]:grid-cols-1">
          <article className={`${CARD_CHROME} col-span-full grid grid-cols-[0.9fr_1.1fr] items-center max-[720px]:col-auto max-[720px]:grid-cols-1`}>
            <div className="p-[clamp(22px,3vw,36px)]">
              <span className={`${ICON_BOX} bg-[color-mix(in_srgb,var(--theme-primary)_19%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_63%,var(--theme-ink))]`}><HeartPulse size={23} aria-hidden="true" /></span>
              <h3 className="mt-[18px] text-[clamp(1.3rem,2.1vw,1.8rem)] font-[650] leading-[1.15] tracking-[-0.04em]">Clinical care, connected</h3>
              <p className="mt-2.5 max-w-[490px] text-[0.95rem] leading-[1.6] text-theme-body">Give care teams a shared view of every patient journey, from first visit through follow-up.</p>
            </div>
            <div className={`grid h-full min-h-[230px] place-items-center bg-[color-mix(in_srgb,var(--theme-primary)_17%,var(--theme-surface))] bg-[radial-gradient(ellipse_at_70%_10%,color-mix(in_srgb,var(--theme-primary)_28%,var(--theme-surface)),transparent_65%),linear-gradient(color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px)] bg-[length:20px_20px] p-6 max-[720px]:min-h-[190px]`} aria-hidden="true">
              <div className={`${PANEL_BOX} max-w-[390px]`}>
                <div className="flex items-center gap-2.5"><span className="grid size-[38px] place-items-center rounded-xl bg-[color-mix(in_srgb,var(--theme-primary)_21%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_66%,var(--theme-ink))]"><ClipboardPlus size={20} /></span><div><strong>Patient journey</strong><small className="block text-theme-muted">Care overview</small></div><span className="ml-auto rounded-full bg-[#e1f4ed] px-2 py-1 text-[0.7rem] text-[#31765e]">Active</span></div>
                <div className="relative mt-6 flex justify-between before:absolute before:left-[12%] before:right-[12%] before:top-3 before:h-0.5 before:bg-[color-mix(in_srgb,var(--theme-primary)_30%,var(--theme-surface))] before:content-['']">
                  {["Check-in", "Consultation", "Follow-up"].map((step, i) => <div key={step} className="relative grid justify-items-center gap-1.5"><span className={`grid size-[26px] place-items-center rounded-full ${i < 2 ? "bg-[color-mix(in_srgb,var(--theme-primary)_27%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_54%,var(--theme-ink))]" : "bg-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_74%,var(--theme-ink))]"}`}>{i < 2 ? <Check size={13} /> : <CalendarDays size={13} />}</span><small className="text-[0.7rem] text-theme-body">{step}</small></div>)}
                </div>
              </div>
            </div>
          </article>
          <article className={CARD_CHROME}>
            <div className="p-[clamp(22px,3vw,36px)]">
              <span className={`${ICON_BOX} bg-[color-mix(in_srgb,var(--theme-primary)_16%,var(--theme-surface))] text-[color-mix(in_srgb,var(--theme-primary)_78%,var(--theme-ink))]`}><Hospital size={23} aria-hidden="true" /></span>
              <h3 className="mt-[18px] text-[clamp(1.3rem,2.1vw,1.8rem)] font-[650] leading-[1.15] tracking-[-0.04em]">Hospital operations in sync</h3>
              <p className="mt-2.5 max-w-[490px] text-[0.95rem] leading-[1.6] text-theme-body">Coordinate scheduling, beds, diagnostics, pharmacy, and teams from one operating picture.</p>
            </div>
            <div className="m-[0_16px_16px] grid min-h-[200px] place-items-center rounded-[15px] bg-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] bg-[linear-gradient(color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px)] bg-[length:20px_20px] p-4" aria-hidden="true">
              <div className={`${PANEL_BOX} max-w-[320px]`}>
                <strong className="mb-[9px] flex items-center gap-[7px]"><Users size={15} /> Department overview</strong>
                {[["Outpatient", "Ready"], ["Diagnostics", "In progress"], ["Pharmacy", "Ready"]].map(([name, status]) => <div className="flex items-center justify-between border-t border-[color-mix(in_srgb,var(--theme-primary)_16%,var(--theme-surface))] py-1.5 text-theme-body" key={name}><span>{name}</span><b className="text-[0.68rem] font-semibold text-[color-mix(in_srgb,var(--theme-primary)_66%,var(--theme-ink))]">{status}</b></div>)}
              </div>
            </div>
          </article>
          <article className={CARD_CHROME}>
            <div className="p-[clamp(22px,3vw,36px)]">
              <span className={`${ICON_BOX} bg-[#e1f3ee] text-[#3e907c]`}><BarChart3 size={23} aria-hidden="true" /></span>
              <h3 className="mt-[18px] text-[clamp(1.3rem,2.1vw,1.8rem)] font-[650] leading-[1.15] tracking-[-0.04em]">Clearer decisions</h3>
              <p className="mt-2.5 max-w-[490px] text-[0.95rem] leading-[1.6] text-theme-body">Turn live operational and financial signals into the next right action for your organization.</p>
            </div>
            <div className="m-[0_16px_16px] grid min-h-[200px] place-items-center rounded-[15px] bg-[#e2f2ee] bg-[linear-gradient(color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_45%,var(--theme-surface))_40%,transparent)_1px,transparent_1px)] bg-[length:20px_20px] p-4" aria-hidden="true">
              <div className={`${PANEL_BOX} max-w-[320px]`}>
                <strong>Activity overview</strong>
                <div className="mt-[7px] flex items-baseline gap-2"><span>Visits</span><b className="text-[1.55rem] leading-none tracking-[-0.05em]">1,248</b><small className="inline-flex items-center text-[#328067]"><ArrowUpRight size={12} /> 12%</small></div>
                <div className="mt-[9px] flex h-[50px] items-end gap-[5px]">{[35, 48, 42, 60, 52, 73, 66, 86, 78, 100].map((h, i) => <i key={i} className="flex-1 rounded-t-[4px] bg-[linear-gradient(#70bda9,#c8e8df)]" style={{ height: `${h}%` }} />)}</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
