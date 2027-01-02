"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

export type WorkspaceMessage = {
  id: string;
  sender: string;
  preview: string;
  unread: boolean;
};

export function WorkspaceMessages({ messages = [], onRead }: {
  messages?: readonly WorkspaceMessage[];
  onRead?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const unread = messages.filter((message) => message.unread).length;
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <button
        type="button"
        className={`relative grid h-9 w-9 place-items-center rounded-full transition hover:bg-theme-surface-tint focus-visible:outline-2 focus-visible:outline-theme-primary ${open || unread > 0 ? "bg-theme-surface-tint text-theme-ink" : "bg-theme-surface text-theme-body"}`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
        title="Messages"
      >
        <MessageCircle size={17} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && <section className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 rounded-2xl border border-theme-border-strong bg-theme-surface p-3 shadow-lg" aria-label="Messages">
        <div className="flex items-center justify-between border-b border-theme-border px-1 pb-2">
          <h2 className="text-sm font-semibold text-theme-ink">Messages</h2>
          {unread > 0 && <span className="text-[10px] font-semibold text-theme-body">{unread} unread</span>}
        </div>
        {messages.length ? <ul className="max-h-72 overflow-y-auto">{messages.map((message) => <li key={message.id} className="border-b border-theme-border last:border-0">
          <button type="button" onClick={() => onRead?.(message.id)} className={`w-full rounded-lg px-2 py-2 text-left hover:bg-theme-surface-muted ${message.unread ? "bg-theme-surface-tint" : ""}`}>
            <strong className="block text-xs text-theme-ink">{message.sender}</strong>
            <span className="mt-1 block truncate text-xs text-theme-muted">{message.preview}</span>
          </button>
        </li>)}</ul> : <p className="px-1 py-4 text-xs text-theme-muted">No messages yet.</p>}
      </section>}
    </div>
  );
}
