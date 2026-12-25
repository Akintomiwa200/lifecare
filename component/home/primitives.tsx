import type { ReactNode } from "react";
import type { MouseEventHandler } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type SiteAction = { label: string; href: string; icon?: ReactNode };

/** A link styled as an action. Use `variant` and `size` to fit the surrounding UI. */
export function SiteButton({
  children,
  href,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: {
  children: ReactNode;
  href: string;
  variant?: "primary" | "secondary" | "quiet";
  size?: "sm" | "md" | "lg";
  className?: string;
  target?: "_blank";
  rel?: string;
  ariaLabel?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  const styles = {
    primary: "bg-teal-700 text-white hover:bg-teal-800 shadow-sm",
    secondary: "bg-white text-slate-800 hover:bg-teal-50 shadow-sm",
    quiet: "border border-slate-200 bg-transparent text-slate-700 hover:bg-slate-50",
  };
  const sizes = { sm: "px-4 py-2 text-xs", md: "px-5 py-2.5 text-sm", lg: "px-6 py-3 text-sm" };
  return <Link href={href} target={props.target} rel={props.rel} aria-label={props.ariaLabel} onClick={props.onClick} className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 ${styles[variant]} ${sizes[size]} ${className}`}>{children}</Link>;
}

export function ContentSection({
  id,
  children,
  tone = "white",
  className = "",
  width = "wide",
}: {
  id?: string;
  children: ReactNode;
  tone?: "white" | "soft" | "teal" | "dark";
  className?: string;
  width?: "wide" | "narrow" | "full";
}) {
  const tones = { white: "bg-white", soft: "bg-slate-50", teal: "bg-[#e9f8f7]", dark: "bg-[#102d35] text-white" };
  const widths = { wide: "max-w-6xl", narrow: "max-w-4xl", full: "max-w-none" };
  return <section id={id} className={`${tones[tone]} px-6 py-16 sm:py-20 ${className}`}><div className={`mx-auto ${widths[width]}`}>{children}</div></section>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>{eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">{eyebrow}</p>}<h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">{title}</h2>{description && <p className="mt-3 text-base leading-7 text-slate-600">{description}</p>}</div>;
}

export function FeatureCard({
  icon,
  title,
  description,
  href,
  className = "",
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  href?: string;
  className?: string;
}) {
  const content = <><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">{icon}</span><h3 className="mt-5 text-base font-semibold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>{href && <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">Learn more <ArrowRight size={13} /></span>}</>;
  return href ? <Link href={href} className={`block rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${className}`}>{content}</Link> : <article className={`rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm ${className}`}>{content}</article>;
}

export function ActionBanner({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action: SiteAction;
  className?: string;
}) {
  return <div className={`rounded-[2rem] bg-[#102d35] px-7 py-10 text-white sm:px-12 sm:py-14 ${className}`}><div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center"><div>{eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">{eyebrow}</p>}<h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>{description && <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{description}</p>}</div><SiteButton href={action.href} variant="secondary" className="w-fit">{action.label}{action.icon ?? <ArrowRight size={16} />}</SiteButton></div></div>;
}
