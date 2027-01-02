import { Activity, ArrowUpRight, BarChart3, CalendarDays, Check, ClipboardPlus, HeartPulse, Hospital, Users } from "lucide-react";
import styles from "./features-section.module.css";

export function FeaturesSection() {
  return (
    <section id="features" className={styles.section} aria-labelledby="features-heading">
      <div className={styles.inner}>
        <header className={styles.heading}>
          <span className={styles.eyebrow}><Activity size={14} aria-hidden="true" /> One platform, in step</span>
          <h2 id="features-heading">Everything your teams need<br className="hidden sm:block" /> to move care forward.</h2>
        </header>
        <div className={styles.grid}>
          <article className={`${styles.card} ${styles.clinical}`}>
            <div className={styles.copy}>
              <span className={styles.icon}><HeartPulse size={23} aria-hidden="true" /></span>
              <h3>Clinical care, connected</h3>
              <p>Give care teams a shared view of every patient journey, from first visit through follow-up.</p>
            </div>
            <div className={styles.clinicalVisual} aria-hidden="true">
              <div className={styles.patientPanel}>
                <div className={styles.panelTop}><span className={styles.avatar}><ClipboardPlus size={20} /></span><div><strong>Patient journey</strong><small>Care overview</small></div><span className={styles.status}>Active</span></div>
                <div className={styles.timeline}>
                  {["Check-in", "Consultation", "Follow-up"].map((step, i) => <div key={step}><span className={i < 2 ? styles.done : styles.pending}>{i < 2 ? <Check size={13} /> : <CalendarDays size={13} />}</span><small>{step}</small></div>)}
                </div>
              </div>
            </div>
          </article>
          <article className={`${styles.card} ${styles.operations}`}>
            <div className={styles.copy}>
              <span className={styles.icon}><Hospital size={23} aria-hidden="true" /></span>
              <h3>Hospital operations in sync</h3>
              <p>Coordinate scheduling, beds, diagnostics, pharmacy, and teams from one operating picture.</p>
            </div>
            <div className={styles.smallVisual} aria-hidden="true">
              <div className={styles.queuePanel}>
                <strong><Users size={15} /> Department overview</strong>
                {[["Outpatient", "Ready"], ["Diagnostics", "In progress"], ["Pharmacy", "Ready"]].map(([name, status]) => <div className={styles.queueRow} key={name}><span>{name}</span><b>{status}</b></div>)}
              </div>
            </div>
          </article>
          <article className={`${styles.card} ${styles.insights}`}>
            <div className={styles.copy}>
              <span className={styles.icon}><BarChart3 size={23} aria-hidden="true" /></span>
              <h3>Clearer decisions</h3>
              <p>Turn live operational and financial signals into the next right action for your organization.</p>
            </div>
            <div className={styles.smallVisual} aria-hidden="true">
              <div className={styles.insightPanel}>
                <strong>Activity overview</strong>
                <div className={styles.metric}><span>Visits</span><b>1,248</b><small><ArrowUpRight size={12} /> 12%</small></div>
                <div className={styles.chart}>{[35, 48, 42, 60, 52, 73, 66, 86, 78, 100].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
