"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, FileText, LayoutList, Search, Table2 } from "lucide-react";
import { DataTable, type DataTableColumn } from "../ui";

const SWITCHER_BUTTON =
  "flex cursor-pointer items-center gap-[5px] rounded-lg px-[9px] py-1.5 text-[0.72rem] text-theme-body aria-pressed:bg-theme-surface aria-pressed:text-theme-ink aria-pressed:shadow-[0_1px_4px_#00000014]";

export function RecordBrowser({ rows, columns, hrefForRow }: {
  rows: Record<string, unknown>[];
  columns: DataTableColumn[];
  hrefForRow?: (row: Record<string, unknown>) => string | null;
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [expanded, setExpanded] = useState<string | null>(null);
  const filtered = rows.filter((row) => columns.some((col) => String(row[col.key] ?? "").toLowerCase().includes(query.toLowerCase())));
  const statusColumn = columns.find((col) => col.key === "status" || col.key === "stage" || col.key === "priority");
  const mainColumns = columns.filter((col) => col !== statusColumn).slice(0, 3);
  const render = (col: DataTableColumn, row: Record<string, unknown>) => col.render ? col.render(row) : String(row[col.key] ?? "—");
  const tableColumns: DataTableColumn[] = hrefForRow
    ? [
        ...columns,
        {
          key: "__open",
          label: "",
          render: (row) => {
            const href = hrefForRow(row);
            return href ? (
              <Link href={href} className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline">
                Open record <ArrowUpRight size={12} />
              </Link>
            ) : null;
          },
        },
      ]
    : columns;

  return (
    <div className="grid gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <label className="flex items-center gap-2 rounded-xl border border-theme-border-strong bg-theme-surface-muted px-3 py-[9px] text-theme-muted focus-within:outline-2 focus-within:outline-theme-primary-hover"><Search size={16} /><input className="min-w-0 bg-transparent text-[0.8rem] text-theme-ink outline-none" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search records" aria-label="Search records" /></label>
        <div className="flex gap-[3px] rounded-[10px] bg-theme-surface-tint p-[3px]">
          <button type="button" className={SWITCHER_BUTTON} aria-pressed={view === "cards"} onClick={() => setView("cards")}><LayoutList size={15} /> Cards</button>
          <button type="button" className={SWITCHER_BUTTON} aria-pressed={view === "table"} onClick={() => setView("table")}><Table2 size={15} /> Table</button>
        </div>
      </div>
      {!filtered.length ? <div className="rounded-xl border border-dashed border-theme-border-strong p-[30px] text-center text-[0.8rem] text-theme-muted">No matching records.</div> : view === "table" ? <DataTable rows={filtered.slice(0, 100)} columns={tableColumns} /> :
        <div className="grid gap-2">{filtered.slice(0, 100).map((row, index) => {
          const id = String(row.id ?? index);
          const href = hrefForRow?.(row) ?? null;
          if (href) {
            return (
              <article className="overflow-hidden rounded-[14px] border border-theme-border-strong bg-theme-surface-muted transition hover:border-theme-primary" key={id}>
                <Link href={href} className="flex w-full items-center gap-2.5 px-3 py-[11px] text-left hover:bg-theme-surface-tint">
                  <span className="grid size-9 flex-none place-items-center rounded-[11px] bg-theme-surface-tint text-theme-body"><FileText size={18} /></span>
                  <span className="min-w-0 flex-1"><strong className="block text-[0.85rem] text-theme-ink">{mainColumns[0] && render(mainColumns[0], row)}</strong><small className="mt-[3px] flex flex-wrap gap-2 text-[0.7rem] text-theme-muted">{mainColumns.slice(1).map((col) => <span key={col.key}>{render(col, row)}</span>)}</small></span>
                  {statusColumn && <span className="rounded-full bg-theme-surface-tint px-2 py-1 text-[0.65rem] font-semibold text-theme-body">{String(row[statusColumn.key] ?? "—").replaceAll("_", " ")}</span>}
                  <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-theme-body">Open <ArrowUpRight size={14} /></span>
                </Link>
              </article>
            );
          }
          const isOpen = expanded === id;
          return <article className="overflow-hidden rounded-[14px] border border-theme-border-strong bg-theme-surface-muted" key={id}>
            <button type="button" className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-[11px] text-left hover:bg-theme-surface-tint" onClick={() => setExpanded(isOpen ? null : id)} aria-expanded={isOpen}>
              <span className="grid size-9 flex-none place-items-center rounded-[11px] bg-theme-surface-tint text-theme-body"><FileText size={18} /></span>
              <span className="min-w-0 flex-1"><strong className="block text-[0.85rem] text-theme-ink">{mainColumns[0] && render(mainColumns[0], row)}</strong><small className="mt-[3px] flex flex-wrap gap-2 text-[0.7rem] text-theme-muted">{mainColumns.slice(1).map((col) => <span key={col.key}>{render(col, row)}</span>)}</small></span>
              {statusColumn && <span className="rounded-full bg-theme-surface-tint px-2 py-1 text-[0.65rem] font-semibold text-theme-body">{String(row[statusColumn.key] ?? "—").replaceAll("_", " ")}</span>}
              <ChevronDown size={16} className={isOpen ? "rotate-180" : ""} />
            </button>
            {isOpen && <dl className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3 border-t border-theme-border-strong p-3">{columns.map((col) => <div key={col.key}><dt className="text-[0.68rem] text-theme-muted">{col.label}</dt><dd className="text-[0.78rem] text-theme-ink [overflow-wrap:anywhere]">{render(col, row)}</dd></div>)}</dl>}
          </article>;
        })}</div>}
      {filtered.length > 100 && <p className="text-[0.72rem] text-theme-muted">Showing 100 of {filtered.length} matching records. Refine your search to narrow the list.</p>}
    </div>
  );
}
