import type { ReactNode } from "react";

export type DataTableColumn = { key: string; label: string; render?: (row: Record<string, unknown>) => ReactNode; className?: string; headerClassName?: string };

export function DataTable({ columns, rows, empty = "No records in this view yet.", maxHeight = "max-h-[420px]", rowKey, density = "comfortable", striped = false, className = "", tableClassName = "" }: {
  columns: DataTableColumn[];
  rows: Record<string, unknown>[];
  empty?: ReactNode;
  maxHeight?: string | null;
  rowKey?: (row: Record<string, unknown>, index: number) => string | number;
  density?: "compact" | "comfortable";
  striped?: boolean;
  className?: string;
  tableClassName?: string;
}) {
  if (!rows.length) return <div className={`rounded-lg border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 ${className}`}>{empty}</div>;
  return <div className={`overflow-auto ${maxHeight ?? ""} ${className}`}><table className={`w-full border-collapse text-left text-xs ${tableClassName}`}><thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur"><tr>{columns.map((col) => <th key={col.key} className={`whitespace-nowrap border-b border-slate-200 px-3 ${density === "compact" ? "py-1.5" : "py-2.5"} font-semibold uppercase tracking-wider text-slate-500 ${col.headerClassName ?? ""}`}>{col.label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row, idx) => <tr key={String(rowKey?.(row, idx) ?? row.id ?? idx)} className={`${striped && idx % 2 ? "bg-slate-50/50" : ""} hover:bg-slate-50/70`}>{columns.map((col) => <td key={col.key} className={`whitespace-nowrap px-3 ${density === "compact" ? "py-1.5" : "py-2.5"} text-slate-700 ${col.className ?? ""}`}>{col.render ? col.render(row) : String(row[col.key] ?? "—")}</td>)}</tr>)}</tbody></table></div>;
}
