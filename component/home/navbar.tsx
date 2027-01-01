"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Menu, X } from "lucide-react";
import { SiteButton } from "./primitives";

export type NavigationItem = { label: string; href: string };

export function Navbar({
  brand = "lifecare",
  brandHref = "/",
  items = [
    { label: "Home", href: "#home" },
    { label: "About", href: "#about" },
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Contact Us", href: "#contact" },
  ],
  action = { label: "Sign up", href: "/signup" },
  activeHref = "#home",
  className = "",
}: {
  brand?: string;
  brandHref?: string;
  items?: NavigationItem[];
  action?: NavigationItem;
  activeHref?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return <header className={`fixed inset-x-0 top-0 z-50 px-4 py-3 sm:px-6 ${className}`}>
    <nav aria-label="Main navigation" className={`relative mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/80 px-5 py-2.5 backdrop-blur-md transition-all duration-200 sm:px-7 ${scrolled || open ? "bg-white/95 shadow-[0_10px_32px_rgba(30,60,90,0.1)]" : "bg-white/75 shadow-[0_8px_28px_rgba(30,60,90,0.07)]"}`}>
      <Link href={brandHref} className="flex items-center gap-2 text-lg font-semibold tracking-tight text-theme-ink" aria-label={`${brand} home`}><Activity className="text-theme-primary" size={21} strokeWidth={2.7} /><span>{brand}</span></Link>
      <div className="hidden items-center gap-7 md:flex">{items.map((item) => <a key={item.href} href={item.href} aria-current={item.href === activeHref ? "page" : undefined} className={`flex items-center gap-1.5 text-[13px] transition-colors hover:text-theme-accent-strong ${item.href === activeHref ? "font-medium text-theme-ink" : "text-slate-600"}`}>{item.href === activeHref && <span className="h-1.5 w-1.5 rounded-full bg-theme-primary" />}{item.label}</a>)}</div>
      <div className="flex items-center gap-2"><Link href="/login" className="hidden rounded-full px-3.5 py-2 text-xs font-semibold text-theme-body hover:bg-theme-surface-soft hover:text-theme-ink sm:inline-flex">Log in</Link><div className="hidden sm:block"><SiteButton href={action.href} size="sm">{action.label}</SiteButton></div><button type="button" className="rounded-full p-2 text-slate-700 hover:bg-white md:hidden" aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button></div>
      {open && <div id="mobile-navigation" className="absolute left-0 right-0 top-[calc(100%+8px)] rounded-2xl border border-theme-border bg-theme-surface p-3 shadow-xl md:hidden"><div className="grid gap-1">{items.map((item) => <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-theme-surface-soft hover:text-theme-ink">{item.label}</a>)}<Link href="/login" onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-theme-surface-soft">Log in</Link><SiteButton href={action.href} size="sm" className="mt-1" onClick={() => setOpen(false)}>{action.label}</SiteButton></div></div>}
    </nav>
  </header>;
}
