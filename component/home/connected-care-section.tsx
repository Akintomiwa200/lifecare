import { Activity, BarChart3, CalendarDays, ClipboardList, FlaskConical, HeartPulse, Pill, Stethoscope, Users } from "lucide-react";
import styles from "./connected-care-section.module.css";

const systems = [
  { label: "Scheduling", icon: CalendarDays },
  { label: "Patient care", icon: Stethoscope },
  { label: "Diagnostics", icon: FlaskConical },
  { label: "Pharmacy", icon: Pill },
];

const cards = [
  { title: "Connected patient records", description: "Keep patient information available across the care journey.", icon: ClipboardList },
  { title: "Care team coordination", description: "Bring appointments and care tasks into a shared workflow.", icon: Users },
  { title: "Operational visibility", description: "See hospital activity and performance at a glance.", icon: BarChart3 },
];

function CardIllustration({ index }: { index: number }) {
  if (index === 0) return (
    <div className={styles.record}>
      <div className={styles.recordHeader}><span><HeartPulse size={16} /></span><div><strong>Patient record</strong><small>Care summary</small></div></div>
      <div className={styles.recordLine}><span>Visit status</span><b>Active</b></div>
      <div className={styles.recordLine}><span>Care team</span><b>Assigned</b></div>
    </div>
  );
  if (index === 1) return (
    <div className={styles.taskPanel}>
      <strong>Care workflow</strong>
      {[["Check-in", "100%"], ["Consultation", "76%"], ["Diagnostics", "55%"], ["Follow-up", "32%"]].map(([label, width], i) => (
        <div className={styles.task} key={label}><span>{label}</span><div><i style={{ width, background: ["color-mix(in srgb, var(--theme-primary) 95%, var(--theme-ink))", "color-mix(in srgb, var(--theme-primary) 80%, var(--theme-surface))", "#73bdb6", "#e0b977"][i] }} /></div></div>
      ))}
    </div>
  );
  return (
    <div className={styles.metrics}>
      <strong>Hospital activity</strong>
      <div className={styles.bars}>{[43, 62, 52, 82, 68, 92, 75, 100].map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}</div>
      <div className={styles.metricRow}><span><b>84%</b> Bed use</span><span><b>128</b> Visits</span></div>
    </div>
  );
}

export function ConnectedCareSection() {
  return (
    <section id="about" className={styles.section} aria-labelledby="connected-care-heading">
      <div className={styles.inner}>
        <header className={styles.heading}>
          <h2 id="connected-care-heading">Connect your hospital teams,<br className="hidden sm:block" /> simplify care delivery.</h2>
          <p>Bring clinical and operational workflows together on one connected platform.</p>
        </header>
        <div className={styles.diagram} aria-label="Lifecare connects scheduling, patient care, diagnostics and pharmacy">
          <svg className={styles.connections} viewBox="0 0 800 210" preserveAspectRatio="none" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M145 43 H195 Q220 43 220 68 V85 Q220 105 245 105 H345" />
              <path d="M145 158 H195 Q220 158 220 133 V125 Q220 105 245 105" />
              <path d="M655 43 H605 Q580 43 580 68 V85 Q580 105 555 105 H455" />
              <path d="M655 158 H605 Q580 158 580 133 V125 Q580 105 555 105" />
              <path d="M400 125 V164 Q400 180 380 180 H210 Q190 180 190 205 V210 M400 164 V210 M400 164 Q400 180 420 180 H590 Q610 180 610 205 V210" />
            </g>
          </svg>
          {systems.map(({ label, icon: Icon }, i) => <div key={label} className={`${styles.system} ${styles[`system${i}`]}`}><Icon size={18} aria-hidden="true" />{label}</div>)}
          <div className={styles.hub}><Activity size={23} aria-hidden="true" /> lifecare</div>
        </div>
        <div className={styles.cards}>
          {cards.map(({ title, description, icon: Icon }, i) => (
            <article className={styles.card} key={title}>
              <h3><Icon size={17} aria-hidden="true" />{title}</h3>
              <p>{description}</p>
              <div className={styles.illustration} aria-hidden="true"><CardIllustration index={i} /></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
