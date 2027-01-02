import { Activity, BarChart3, CalendarDays, ClipboardList, FlaskConical, HeartPulse, Pill, Stethoscope, Users } from "lucide-react";

const systems = [
  { label: "Scheduling", icon: CalendarDays },
  { label: "Patient care", icon: Stethoscope },
  { label: "Diagnostics", icon: FlaskConical },
  { label: "Pharmacy", icon: Pill },
];

const SYSTEM_POSITIONS = [
  "left-[12.5%] top-[20.5%]",
  "left-[12.5%] top-[75%]",
  "left-[87.5%] top-[20.5%]",
  "left-[87.5%] top-[75%]",
];

const cards = [
  { title: "Connected patient records", description: "Keep patient information available across the care journey.", icon: ClipboardList },
  { title: "Care team coordination", description: "Bring appointments and care tasks into a shared workflow.", icon: Users },
  { title: "Operational visibility", description: "See hospital activity and performance at a glance.", icon: BarChart3 },
];

const CARD_ICON_TONES = [
  "text-[color-mix(in_srgb,var(--theme-primary)_81%,var(--theme-ink))]",
  "text-[color-mix(in_srgb,var(--theme-primary)_95%,var(--theme-ink))]",
  "text-[#58a99e]",
];

const TASK_BAR_COLORS = [
  "bg-[color-mix(in_srgb,var(--theme-primary)_95%,var(--theme-ink))]",
  "bg-[color-mix(in_srgb,var(--theme-primary)_80%,var(--theme-surface))]",
  "bg-[#73bdb6]",
  "bg-[#e0b977]",
];

const ILLUSTRATION_GRID =
  "bg-[linear-gradient(color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_46%,var(--theme-surface))_33%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_46%,var(--theme-surface))_33%,transparent)_1px,transparent_1px)] bg-[length:15px_15px]";

const INNER_CARD =
  "w-[92%] rounded-[10px] border border-white bg-white p-3 text-[0.7rem] shadow-[0_8px_18px_-10px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_49%,var(--theme-ink))_40%,transparent)] max-[600px]:max-w-[260px]";

function CardIllustration({ index }: { index: number }) {
  if (index === 0) return (
    <div className={INNER_CARD}>
      <div className="mb-3 flex items-center gap-2"><span className="grid place-items-center rounded-lg bg-[color-mix(in_srgb,var(--theme-primary)_20%,var(--theme-surface))] p-[7px] text-[color-mix(in_srgb,var(--theme-primary)_65%,var(--theme-ink))]"><HeartPulse size={16} /></span><div><strong>Patient record</strong><small className="block text-theme-muted">Care summary</small></div></div>
      <div className="flex justify-between gap-[5px] border-t border-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] py-1.5 text-theme-body"><span>Visit status</span><b className="font-semibold text-[#398477]">Active</b></div>
      <div className="flex justify-between gap-[5px] border-t border-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] py-1.5 text-theme-body"><span>Care team</span><b className="font-semibold text-[#398477]">Assigned</b></div>
    </div>
  );
  if (index === 1) return (
    <div className={INNER_CARD}>
      <strong>Care workflow</strong>
      {[["Check-in", "100%"], ["Consultation", "76%"], ["Diagnostics", "55%"], ["Follow-up", "32%"]].map(([label, width], i) => (
        <div className="mt-1.5 text-theme-body" key={label}><span>{label}</span><div className="mt-[3px] h-1 rounded-[4px] bg-[color-mix(in_srgb,var(--theme-primary)_19%,var(--theme-surface))]"><i className={`block h-full rounded-[4px] ${TASK_BAR_COLORS[i]}`} style={{ width }} /></div></div>
      ))}
    </div>
  );
  return (
    <div className={INNER_CARD}>
      <strong>Hospital activity</strong>
      <div className="my-2.5 flex h-[57px] items-end gap-[5px]">{[43, 62, 52, 82, 68, 92, 75, 100].map((height, i) => <i key={i} className="flex-1 rounded-t-[3px] bg-[linear-gradient(color-mix(in_srgb,var(--theme-primary)_84%,var(--theme-surface)),color-mix(in_srgb,var(--theme-primary)_53%,var(--theme-surface)))]" style={{ height: `${height}%` }} />)}</div>
      <div className="flex justify-between gap-[5px] border-t border-[color-mix(in_srgb,var(--theme-primary)_15%,var(--theme-surface))] pt-[7px] text-theme-body"><span><b className="block text-[1.1rem] text-theme-ink">84%</b> Bed use</span><span><b className="block text-[1.1rem] text-theme-ink">128</b> Visits</span></div>
    </div>
  );
}

export function ConnectedCareSection() {
  return (
    <section id="about" className="bg-[linear-gradient(145deg,color-mix(in_srgb,var(--theme-primary)_19%,var(--theme-surface)),color-mix(in_srgb,var(--theme-primary)_23%,var(--theme-surface))_55%,color-mix(in_srgb,var(--theme-primary)_17%,var(--theme-surface)))] px-5 py-[clamp(48px,7vw,100px)] text-theme-ink" aria-labelledby="connected-care-heading">
      <div className="mx-auto max-w-[880px]">
        <header className="text-center">
          <h2 id="connected-care-heading" className="text-[clamp(1.8rem,3.4vw,3rem)] font-[650] leading-[1.1] tracking-[-0.055em]">Connect your hospital teams,<br className="hidden sm:block" /> simplify care delivery.</h2>
          <p className="mx-auto mt-3 max-w-[420px] text-[0.9rem] leading-normal text-theme-body">Bring clinical and operational workflows together on one connected platform.</p>
        </header>
        <div className="relative mx-auto mt-6 aspect-[800/210] w-full max-[600px]:aspect-[800/310]" aria-label="Lifecare connects scheduling, patient care, diagnostics and pharmacy">
          <svg className="absolute inset-0 size-full text-[color-mix(in_srgb,var(--theme-primary)_64%,var(--theme-surface))]" viewBox="0 0 800 210" preserveAspectRatio="none" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M145 43 H195 Q220 43 220 68 V85 Q220 105 245 105 H345" />
              <path d="M145 158 H195 Q220 158 220 133 V125 Q220 105 245 105" />
              <path d="M655 43 H605 Q580 43 580 68 V85 Q580 105 555 105 H455" />
              <path d="M655 158 H605 Q580 158 580 133 V125 Q580 105 555 105" />
              <path d="M400 125 V164 Q400 180 380 180 H210 Q190 180 190 205 V210 M400 164 V210 M400 164 Q400 180 420 180 H590 Q610 180 610 205 V210" />
            </g>
          </svg>
          {systems.map(({ label, icon: Icon }, i) => <div key={label} className={`absolute flex w-[18%] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] border border-[#f8fbff] bg-[#f5f8fc] px-1.5 py-[11px] text-[clamp(0.65rem,1.5vw,0.95rem)] font-semibold shadow-[0_8px_16px_-8px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_60%,var(--theme-ink))_33%,transparent)] max-[600px]:w-1/4 max-[600px]:gap-[3px] max-[600px]:px-[3px] max-[600px]:py-2 ${SYSTEM_POSITIONS[i]}`}><Icon size={18} aria-hidden="true" className="shrink-0 text-[color-mix(in_srgb,var(--theme-primary)_76%,var(--theme-ink))] max-[600px]:size-[13px]" />{label}</div>)}
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[color-mix(in_srgb,var(--theme-primary)_12%,var(--theme-ink))] px-[22px] py-3 text-[clamp(1rem,2.2vw,1.5rem)] font-semibold tracking-[-0.04em] text-white shadow-[0_12px_22px_-8px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_39%,var(--theme-ink))_53%,transparent)] max-[600px]:gap-1 max-[600px]:px-3 max-[600px]:py-2"><Activity size={23} aria-hidden="true" className="text-[color-mix(in_srgb,var(--theme-primary)_73%,var(--theme-surface))] max-[600px]:size-[17px]" /> lifecare</div>
        </div>
        <div className="grid grid-cols-3 gap-4 max-[600px]:grid-cols-1">
          {cards.map(({ title, description, icon: Icon }, i) => (
            <article className="overflow-hidden rounded-[15px] border border-white bg-[linear-gradient(165deg,#f8fbff,color-mix(in_srgb,var(--theme-primary)_14%,var(--theme-surface)))] p-[clamp(14px,2vw,22px)] shadow-[0_14px_24px_-16px_color-mix(in_srgb,color-mix(in_srgb,var(--theme-primary)_56%,var(--theme-ink))_33%,transparent)]" key={title}>
              <h3 className="flex items-center gap-2 text-[clamp(0.9rem,1.6vw,1.1rem)] font-[650] tracking-[-0.025em]"><Icon size={17} aria-hidden="true" className={`shrink-0 ${CARD_ICON_TONES[i]}`} />{title}</h3>
              <p className="mt-2 min-h-[3.2em] text-[0.8rem] leading-normal text-theme-body max-[600px]:min-h-0">{description}</p>
              <div className={`relative mx-[-8px] mb-[-8px] mt-[14px] grid min-h-[175px] place-items-center rounded-[10px] bg-[color-mix(in_srgb,var(--theme-primary)_19%,var(--theme-surface))] p-[12px_5px] max-[600px]:min-h-[160px] ${ILLUSTRATION_GRID}`} aria-hidden="true"><CardIllustration index={i} /></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
