"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import type { ModuleDefinition } from "@/lib/domain/domains";

export function WorkspaceSearch({ modules, compact = false }: { modules: readonly ModuleDefinition[]; compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = modules.filter((m) => `${m.name} ${m.description}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 7);
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <label className={compact
        ? "flex h-8 items-center gap-1.5 rounded-full bg-theme-surface/85 px-2.5 text-theme-muted focus-within:ring-2 focus-within:ring-theme-primary/40"
        : "flex items-center gap-2 rounded-full border border-theme-border-strong bg-theme-surface-muted px-3 py-2 text-theme-muted focus-within:ring-2 focus-within:ring-theme-primary/40"}>
        <Search size={16} aria-hidden="true" />
        <input type="search" value={query} placeholder="Search workspace" aria-label="Search workspace modules" onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }} className={compact ? "w-16 bg-transparent text-[11px] text-theme-ink outline-none sm:w-28" : "w-28 bg-transparent text-xs text-theme-ink outline-none sm:w-40"} />
      </label>
      {open && query.trim() && <div className={compact ? "absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl border border-theme-border-strong bg-theme-surface p-2 shadow-lg" : "absolute left-0 top-[calc(100%+8px)] z-50 w-64 rounded-2xl border border-theme-border-strong bg-theme-surface p-2 shadow-lg"}>
        {results.length ? results.map((m) => <Link key={m.slug} href={`/modules/${m.domain}/${m.slug}`} onClick={() => { setOpen(false); setQuery(""); }} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-theme-body hover:bg-theme-surface-tint">{m.name}<ArrowUpRight size={14} /></Link>) : <p className="px-3 py-2 text-xs text-theme-muted">No matching modules.</p>}
      </div>}
    </div>
  );
}
