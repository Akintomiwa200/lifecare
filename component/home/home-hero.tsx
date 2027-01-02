import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, Check, ClipboardList, HeartPulse, Sparkles, Stethoscope } from "lucide-react";
import styles from "./home-hero.module.css";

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
    <section id="home" className={`${styles.hero} ${className}`}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.badge}><Activity size={15} aria-hidden="true" /> Lifecare Hospital Platform</p>
          <h1>{title ?? <>Healthcare Built<br />Around Your Teams.</>}</h1>
          <p className={styles.description}>{description ?? "Connect clinical care, hospital operations, and insights in one workspace."}</p>
          <div className={styles.actions}>
            <Link href={primaryAction.href} className={styles.primary}>{primaryAction.label} <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href={secondaryAction.href} className={styles.secondary}>{secondaryAction.label}</Link>
          </div>
        </div>
        <div className={styles.panels}>
          <div className={`${styles.panel} ${styles.workflow}`} aria-hidden="true">
            <div className={styles.panelCopy}>
              <span className={styles.tileIcon}><ClipboardList size={20} /></span>
              <h2>Care at every step</h2>
              <p>Keep patient journeys connected from check-in to follow-up.</p>
            </div>
            <div className={styles.workflowCard}>
              <div className={styles.cardTitle}><span><HeartPulse size={17} /></span><strong>Patient record</strong></div>
              <div className={styles.cardRow}><span>Visit summary</span><b><Check size={12} /> Updated</b></div>
            </div>
            <span className={styles.decorDot} />
          </div>
          <div className={`${styles.panel} ${styles.team}`} aria-hidden="true">
            <div className={styles.teamCards}>
              {[{ image: "/images/avatar-doctor-1.jpg", name: "Care team", role: "Clinical workspace" }, { image: "/images/avatar-doctor-2.jpg", name: "Coordinator", role: "Hospital operations" }].map((person) => (
                <div className={styles.person} key={person.name}>
                  <span className={styles.avatar}><Image src={person.image} alt="" fill sizes="48px" /></span>
                  <span><strong>{person.name}</strong><small>{person.role}</small></span>
                </div>
              ))}
            </div>
            <div className={styles.connector} />
            <div className={styles.teamStatus}><CalendarDays size={17} /><span>Appointments synced</span><Check size={15} /></div>
          </div>
          <div className={`${styles.panel} ${styles.portrait}`} aria-hidden="true">
            <Image src="/images/hero-doctor.jpg" alt="" fill priority sizes="(min-width: 768px) 33vw, 100vw" className={styles.photo} />
            <span className={styles.portraitMark}><Stethoscope size={21} /></span>
            <div className={styles.portraitDetails}>
              <div className={styles.floatCard}><span><Sparkles size={16} /></span><div><strong>Care overview</strong><small>Team connected</small></div></div>
              <div className={styles.progressCard}>
                <div><span>Care plan updated</span><Check size={13} /></div>
                <span className={styles.progressTrack}><i /></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
