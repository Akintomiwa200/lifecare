"use client";

import { useState } from "react";
import { ChevronDown, FileText, LayoutList, Search, Table2 } from "lucide-react";
import { DataTable, type DataTableColumn } from "../ui";
import styles from "./record-browser.module.css";

export function RecordBrowser({ rows, columns }: { rows: Record<string, unknown>[]; columns: DataTableColumn[] }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [expanded, setExpanded] = useState<string | null>(null);
  const filtered = rows.filter((row) => columns.some((col) => String(row[col.key] ?? "").toLowerCase().includes(query.toLowerCase())));
  const statusColumn = columns.find((col) => col.key === "status" || col.key === "stage" || col.key === "priority");
  const mainColumns = columns.filter((col) => col !== statusColumn).slice(0, 3);
  const render = (col: DataTableColumn, row: Record<string, unknown>) => col.render ? col.render(row) : String(row[col.key] ?? "—");
  return (
    <div className={styles.browser}>
      <div className={styles.toolbar}>
        <label className={styles.search}><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search records" aria-label="Search records" /></label>
        <div className={styles.switcher}>
          <button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")}><LayoutList size={15} /> Cards</button>
          <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}><Table2 size={15} /> Table</button>
        </div>
      </div>
      {!filtered.length ? <div className={styles.empty}>No matching records.</div> : view === "table" ? <DataTable rows={filtered.slice(0, 100)} columns={columns} /> :
        <div className={styles.list}>{filtered.slice(0, 100).map((row, index) => {
          const id = String(row.id ?? index);
          const isOpen = expanded === id;
          return <article className={styles.record} key={id}>
            <button type="button" className={styles.recordButton} onClick={() => setExpanded(isOpen ? null : id)} aria-expanded={isOpen}>
              <span className={styles.icon}><FileText size={18} /></span>
              <span className={styles.summary}><strong>{mainColumns[0] && render(mainColumns[0], row)}</strong><small>{mainColumns.slice(1).map((col) => <span key={col.key}>{render(col, row)}</span>)}</small></span>
              {statusColumn && <span className={styles.status}>{String(row[statusColumn.key] ?? "—").replaceAll("_", " ")}</span>}
              <ChevronDown size={16} className={isOpen ? styles.rotated : ""} />
            </button>
            {isOpen && <dl className={styles.details}>{columns.map((col) => <div key={col.key}><dt>{col.label}</dt><dd>{render(col, row)}</dd></div>)}</dl>}
          </article>;
        })}</div>}
      {filtered.length > 100 && <p className={styles.count}>Showing 100 of {filtered.length} matching records. Refine your search to narrow the list.</p>}
    </div>
  );
}
