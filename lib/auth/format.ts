export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  const withPlus = cleaned.startsWith("00") ? `+${cleaned.slice(2)}` : cleaned;
  const digits = withPlus.replace(/\D/g, "");
  if (!digits) return "";
  return withPlus.startsWith("+") ? `+${digits}` : digits;
}

export function phoneSearchKey(raw: string | null | undefined): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isValidPhone(raw: string): boolean {
  const key = phoneSearchKey(raw);
  return key.length >= 9 && key.length <= 12;
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export const PASSWORD_HINT = "At least 8 characters, including a letter and a number.";

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain || !local) return "***";
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const key = phoneSearchKey(phone);
  if (!key) return "***";
  return `*** *** ${key.slice(-4)}`;
}

export function normalizeOrgCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
}

export function suggestOrgCode(hospitalName: string, city?: string): string {
  const words = hospitalName
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !["and", "the", "of", "ltd", "limited"].includes(w.toLowerCase()));
  const base = words.slice(0, 3).map((w) => w[0]?.toUpperCase()).join("") || "HSP";
  const cityPart = (city ?? "")
    .trim()
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 5)
    .toUpperCase();
  return cityPart ? `${base}-${cityPart}`.slice(0, 20) : `${base}-01`.slice(0, 20);
}

export function safeRedirectPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
