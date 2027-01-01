"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight } from "lucide-react";

export type FooterColumn = { title: string; items: { label: string; href: string }[] };

const defaultColumns: FooterColumn[] = [
  { title: "Platform", items: [{ label: "Features", href: "#features" }, { label: "About", href: "#about" }, { label: "Pricing", href: "#pricing" }] },
  { title: "Explore", items: [{ label: "Live dashboard", href: "/dashboard" }, { label: "Modules", href: "/dashboard" }, { label: "Request a demo", href: "#contact" }] },
  { title: "Get in touch", items: [{ label: "Contact our team", href: "mailto:hello@lifecare.health" }, { label: "Email us", href: "mailto:hello@lifecare.health" }] },
];

const subscribe = () => () => {};
const getClientYear = () => String(new Date().getFullYear());
const getServerYear = () => "2026";

export function Footer({
  brand = "lifecare",
  brandHref = "/",
  description = "Connected hospital operations, clinical care, and business performance in one platform.",
  columns = defaultColumns,
  tagline = "Built for better connected care.",
  className = "",
}: {
  brand?: string;
  brandHref?: string;
  description?: string;
  columns?: FooterColumn[];
  tagline?: string;
  className?: string;
}) {
  // Read the current year only on the client, with a stable server snapshot
  // so prerendering under Cache Components never sees an unstable `new Date()`.
  const year = useSyncExternalStore(subscribe, getClientYear, getServerYear);

  return (
    <footer id="contact" className={`border-t border-theme-border bg-theme-bg ${className}`}>
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Link href={brandHref} className="flex items-center gap-2 text-lg font-semibold text-theme-ink"><Activity size={21} className="text-theme-primary" />{brand}</Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">{description}</p>
        </div>
        {columns.map((group) => <div key={group.title}><h2 className="text-sm font-semibold text-slate-900">{group.title}</h2><ul className="mt-4 space-y-3">{group.items.map(({ label, href }) => <li key={`${label}-${href}`}><a href={href} className="inline-flex items-center gap-1 text-sm text-slate-500 transition hover:text-theme-accent-strong">{label}{href.startsWith("mailto:") && <ArrowUpRight size={13} />}</a></li>)}</ul></div>)}
      </div>
      <div className="border-t border-slate-100"><div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>© {year} {brand}. All rights reserved.</span><span>{tagline}</span></div></div>
    </footer>
  );
}
