import { z } from "zod";
import { sendEmail } from "@/lib/mail/mailer";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  organization: z.string().trim().max(160).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  topic: z
    .enum(["Book a live demo", "Pricing & plans", "General inquiry", "Technical support", "Partnership"])
    .default("General inquiry"),
  message: z
    .string()
    .trim()
    .min(10, "Please include a short message (at least 10 characters).")
    .max(4000, "Message is too long (maximum 4,000 characters)."),
  website: z.string().max(0).optional().default(""),
});

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  existing.count += 1;
  return existing.count > MAX_PER_WINDOW;
}

function escapeHtml(value: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (ch) => map[ch] ?? ch);
}

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const clientKey = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (isRateLimited(clientKey)) {
    return Response.json(
      { ok: false, message: "Too many messages from this network. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, message: "Invalid request body." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Please check the form fields and try again." },
      { status: 400 },
    );
  }

  const data = parsed.data;
  // Honeypot triggered: pretend success without sending mail.
  if (data.website) {
    return Response.json({ ok: true, message: "Thank you — your message has been received." });
  }

  const to = process.env.CONTACT_TO_EMAIL || "hello@lifecare.health";
  const subject = `[Lifecare Contact] ${data.topic} — ${data.name}${data.organization ? ` (${data.organization})` : ""}`;
  const lines = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Organisation: ${data.organization || "—"}`,
    `Phone: ${data.phone || "—"}`,
    `Topic: ${data.topic}`,
    "",
    data.message,
  ];
  const html = `
    <div style="font-family:Arial,sans-serif;color:#1f242a;line-height:1.6">
      <h2 style="margin:0 0 16px">New Lifecare website enquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
      <p><strong>Organisation:</strong> ${escapeHtml(data.organization || "—")}</p>
      <p><strong>Phone:</strong> ${escapeHtml(data.phone || "—")}</p>
      <p><strong>Topic:</strong> ${escapeHtml(data.topic)}</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0" />
      <p style="white-space:pre-wrap">${escapeHtml(data.message)}</p>
    </div>
  `;

  const status = await sendEmail({
    to,
    subject,
    text: lines.join("\n"),
    html,
    devLabel: "contact-form",
  });

  if (!status.delivered && !status.simulated) {
    return Response.json(
      {
        ok: false,
        message: "We could not send your message right now. Please email hello@lifecare.health directly.",
      },
      { status: 502 },
    );
  }

  return Response.json({
    ok: true,
    simulated: status.simulated,
    message: status.simulated
      ? "Thanks — your enquiry passed validation. Local dev mode simulates email delivery (see the server console log); configure SMTP or email hello@lifecare.health to send live mail."
      : "Thank you for reaching out — your message has been delivered to our team. We typically reply within one business day.",
  });
}
