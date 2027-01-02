"use client";

import { useState } from "react";
import { Bell, Activity } from "lucide-react";
import type { RealtimeEvent } from "@/lib/domain/types";

export function WorkspaceActivity({ events, connection }: { events: RealtimeEvent[]; connection: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-theme-surface text-theme-body transition hover:bg-theme-surface-tint focus-visible:outline-2 focus-visible:outline-theme-primary" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Recent activity" title="Recent activity">
        <Bell size={17} />
      </button>
      {open && <section className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 rounded-2xl border border-theme-border-strong bg-theme-surface p-3 shadow-lg" aria-label="Recent activity">
        <div className="flex items-center justify-between border-b border-theme-border px-1 pb-2">
          <h2 className="text-sm font-semibold text-theme-ink">Recent activity</h2>
          <span className="text-[10px] text-theme-muted">{connection}</span>
        </div>
        {events.length ? <ul className="max-h-72 overflow-y-auto">{events.slice(0, 8).map((event) => <li key={event.id} className="flex items-start gap-2 border-b border-theme-border px-1 py-2 last:border-0">
          <span className="mt-0.5 text-theme-body"><Activity size={15} /></span>
          <span className="text-xs text-theme-body">{event.summary}</span>
        </li>)}</ul> : <p className="px-1 py-4 text-xs text-theme-muted">No recent activity yet.</p>}
      </section>}
    </div>
  );
}
