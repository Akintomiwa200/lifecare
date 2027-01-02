import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, FlaskConical, HeartPulse, Hospital, Pill, Stethoscope } from "lucide-react";
import styles from "./home-cta.module.css";

export function HomeCta() {
  return (
    <section id="pricing" className={styles.ctaWrap} aria-labelledby="home-cta-heading">
      <div className={styles.ctaCard}>
        <div className={styles.callout}>
          <p className={styles.eyebrow}><span /> Let’s build together</p>
          <h2 id="home-cta-heading">The Next Possibility<br /><span>Starts Here.</span></h2>
        </div>
        <div className={styles.iconScene} aria-hidden="true">
          <div className={styles.iconTrail}>
            {[CalendarDays, Pill, Stethoscope, HeartPulse, FlaskConical, Hospital].map((Icon, index) => (
              <span className={styles.trailIcon} key={index}><Icon size={22} strokeWidth={2.2} /></span>
            ))}
          </div>
          <div className={styles.emblem}><Activity size={40} strokeWidth={2.6} /></div>
        </div>
        <div className={styles.actions}>
          <a href="mailto:hello@lifecare.health" className={styles.cta}>Let’s Talk <ArrowRight size={15} /></a>
          <Link href="#features" className={styles.secondary}>Explore Our Solutions</Link>
        </div>
        <p className={styles.prompt}>Have a challenge worth solving or an idea worth exploring?<br />Let’s start a conversation.</p>
      </div>
    </section>
  );
}
