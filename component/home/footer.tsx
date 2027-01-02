"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight } from "lucide-react";
import styles from "./footer.module.css";

export type FooterColumn = { title: string; items: { label: string; href: string }[] };

const defaultColumns: FooterColumn[] = [
  { title: "Platform", items: [{ label: "Features", href: "/features" }, { label: "About", href: "/about" }, { label: "Pricing", href: "/pricing" }] },
  { title: "Explore", items: [{ label: "Home", href: "/" }, { label: "Live dashboard", href: "/dashboard" }, { label: "Request a demo", href: "/contact" }] },
  { title: "Get in touch", items: [{ label: "Contact Us", href: "/contact" }, { label: "Email us", href: "mailto:hello@lifecare.health" }] },
];

const subscribe = () => () => {};
const getClientYear = () => String(new Date().getFullYear());
const getServerYear = () => "2026";

export function Footer({
  brand = "lifecare",
  brandHref = "/",
  description = "Connected hospital operations, clinical care, and business performance in one platform.",
  columns = defaultColumns,
  className = "",
}: {
  brand?: string;
  brandHref?: string;
  description?: string;
  columns?: FooterColumn[];
  className?: string;
}) {
  // Read the current year only on the client, with a stable server snapshot
  // so prerendering under Cache Components never sees an unstable `new Date()`.
  const year = useSyncExternalStore(subscribe, getClientYear, getServerYear);

  return (
    <footer id="contact" className={`${styles.footer} ${className}`}>
      <div className={styles.landscape}>
        <svg className={styles.hills} viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lifecare-footer-back" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="color-mix(in srgb, var(--theme-primary) 71%, var(--theme-surface))" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--theme-primary) 20%, var(--theme-surface))" />
            </linearGradient>
            <linearGradient id="lifecare-footer-front" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="color-mix(in srgb, var(--theme-primary) 42%, var(--theme-surface))" />
              <stop offset="1" stopColor="#f3f6f9" />
            </linearGradient>
          </defs>
          <path d="M0 145 C190 136 310 165 490 148 S790 125 975 112 C1080 102 1120 58 1230 43 S1360 25 1440 18 L1440 220 L0 220Z" fill="url(#lifecare-footer-back)" />
          <path d="M0 149 C180 136 330 160 480 146 S745 99 910 104 C1090 108 1210 161 1440 144 L1440 220 L0 220Z" fill="url(#lifecare-footer-front)" />
        </svg>
        <div className={styles.landscapeContent}>
          <h2>Bring clarity and connection<br /> to your hospital</h2>
          <Link href="/signup" className={styles.start}>Start your workspace</Link>
        </div>
      </div>
      <div className={styles.linksArea}>
        <div className={styles.brandBlock}>
          <Link href={brandHref} className={styles.brand}><Activity size={21} strokeWidth={2.7} aria-hidden="true" />{brand}</Link>
          <p className={styles.description}>{description}</p>
          <p className={styles.copyright}>© {year} {brand}. All rights reserved.</p>
        </div>
        <nav aria-label="Footer navigation" className={styles.columns}>
          {columns.map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>{group.items.map(({ label, href }) => (
                <li key={`${label}-${href}`}>{href.startsWith("mailto:") ? <a href={href}>{label}<ArrowUpRight size={12} aria-hidden="true" /></a> : <Link href={href}>{label}</Link>}</li>
              ))}</ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
