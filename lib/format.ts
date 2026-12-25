const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatMoney(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

export function formatCompactMoney(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(1)}M`;
  if (dollars >= 1_000) return `$${(dollars / 1_000).toFixed(1)}K`;
  return currencyFormatter.format(dollars);
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return `${dateTimeFormatter.format(date)} UTC`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

export function formatClock(date: Date): string {
  return `${clockFormatter.format(date)} UTC`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export type Tone = "teal" | "blue" | "amber" | "violet" | "rose" | "emerald" | "slate";

export function statusTone(status: string): Tone {
  const s = status.toUpperCase();
  if (
    ["ACTIVE", "AVAILABLE", "PAID", "COMPLETED", "CONNECTED", "RESULTED", "APPROVED", "CONFIRMED", "ISSUED"].includes(s)
  ) {
    return "emerald";
  }
  if (["ORDERED", "BOOKED", "SUBMITTED", "DRAFT", "SCHEDULED", "NEW", "REGISTERED"].includes(s)) {
    return "blue";
  }
  if (["IN_PROGRESS", "WAITING", "TRIAGE", "IN_CONSULT", "OCCUPIED", "PARTIAL", "RESERVED", "CLEANING"].includes(s)) {
    return "amber";
  }
  if (["STAT", "URGENT", "OVERDUE", "CRITICAL", "LOW", "EXPIRED", "CANCELLED", "REJECTED"].includes(s)) {
    return "rose";
  }
  if (["ADMITTED", "CLAIMED", "SYNCING", "MIGRATING"].includes(s)) {
    return "violet";
  }
  return "slate";
}
