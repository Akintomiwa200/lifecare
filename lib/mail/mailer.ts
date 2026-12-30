import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export type DeliveryStatus = {
  channel: "email" | "sms";
  provider: string;
  delivered: boolean;
  simulated: boolean;
  detail: string;
  error?: string;
};

type MailerGlobal = typeof globalThis & { __lifecareMailer?: Transporter | null };

function isProd() {
  return process.env.NODE_ENV === "production";
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST || process.env.SMTP_SERVICE);
}

function getTransport(): Transporter {
  const g = globalThis as MailerGlobal;
  if (g.__lifecareMailer) return g.__lifecareMailer;

  const fromUser = process.env.SMTP_USER || undefined;
  const pass = process.env.SMTP_PASS || undefined;
  const auth = fromUser ? { user: fromUser, pass } : undefined;

  if (process.env.SMTP_SERVICE && !process.env.SMTP_HOST) {
    g.__lifecareMailer = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE,
      auth,
      connectionTimeout: 10_000,
      socketTimeout: 15_000,
    });
    return g.__lifecareMailer;
  }

  const port = Number(process.env.SMTP_PORT || (process.env.SMTP_SECURE === "true" ? 465 : 587));
  g.__lifecareMailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number.isFinite(port) ? port : 587,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return g.__lifecareMailer;
}

function emailShell(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:#0c1b2a;padding:22px 28px;color:#ffffff;">
        <div style="font-size:20px;font-weight:800;letter-spacing:-0.3px;">lifecare <span style="color:#2dd4bf;font-weight:600;font-size:12px;">HIS · HaaS</span></div>
        <div style="font-size:12px;color:#94a3b8;margin-top:4px;">Secure Multi-Tenant Healthcare Platform</div>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 12px;font-size:19px;color:#0f172a;">${title}</h1>
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
        Lifecare Healthcare-as-a-Service · Never share your verification code with anyone, including support staff.
      </div>
    </div>
  </body>
</html>`;
}

function codeBlock(code: string): string {
  return `<div style="margin:22px 0;padding:18px;border-radius:12px;background:#f0fdfa;border:1px dashed #14b8a6;text-align:center;">
    <div style="font-family:Consolas,Menlo,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#0f766e;">${code}</div>
  </div>`;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
  devLabel?: string;
}): Promise<DeliveryStatus> {
  if (!isMailConfigured()) {
    console.info(
      `\n[lifecare-mail:DEV] SMTP not configured — simulated email delivery\n  To:      ${input.to}\n  Subject: ${input.subject}\n  Body:\n${input.text}\n`,
    );
    return {
      channel: "email",
      provider: "console",
      delivered: false,
      simulated: true,
      detail: "Simulated via server console (set SMTP_HOST/SMTP_USER/SMTP_PASS to send real email)",
    };
  }

  try {
    const transporter = getTransport();
    const from = process.env.SMTP_FROM || `"Lifecare HIS" <${process.env.SMTP_USER || "no-reply@lifecare.health"}>`;
    const info = await transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    return {
      channel: "email",
      provider: process.env.SMTP_HOST || process.env.SMTP_SERVICE || "smtp",
      delivered: true,
      simulated: false,
      detail: `Sent via nodemailer SMTP (${String(info.messageId ?? "accepted")})`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP delivery failed";
    if (!isProd()) {
      console.warn(`\n[lifecare-mail:FALLBACK] SMTP error (${message}). Code/content below:\n${input.text}\n`);
    }
    return {
      channel: "email",
      provider: process.env.SMTP_HOST || "smtp",
      delivered: false,
      simulated: false,
      detail: "SMTP delivery failed",
      error: message,
    };
  }
}

export async function sendVerificationEmail(input: {
  to: string;
  name: string;
  code: string;
  purpose: "SIGNUP" | "PASSWORD_RESET" | "LOGIN_OTP";
}): Promise<DeliveryStatus> {
  const labels = {
    SIGNUP: {
      subject: `${input.code} — Verify your Lifecare account`,
      title: "Verify your Lifecare account",
      lead: "Use this verification code to complete your Lifecare sign-up:",
    },
    PASSWORD_RESET: {
      subject: `${input.code} — Reset your Lifecare password`,
      title: "Reset your password",
      lead: "We received a request to reset your Lifecare password. Enter this code to continue:",
    },
    LOGIN_OTP: {
      subject: `${input.code} — Your Lifecare sign-in code`,
      title: "Your one-time sign-in code",
      lead: "Enter this code on the Lifecare sign-in screen to access your account:",
    },
  }[input.purpose];

  return sendEmail({
    to: input.to,
    subject: labels.subject,
    text: `Hello ${input.name},\n\n${labels.lead}\n\nCode: ${input.code}\n\nThis code expires in 10 minutes and can only be used once. If you did not request this, you can safely ignore this email.`,
    html: emailShell(
      labels.title,
      `<p style="margin:0;font-size:14px;color:#334155;">Hello <strong>${escapeHtml(input.name)}</strong>,</p>
       <p style="margin:10px 0 0;font-size:14px;color:#334155;">${labels.lead}</p>
       ${codeBlock(input.code)}
       <p style="margin:0;font-size:12px;color:#64748b;">This code expires in <strong>10 minutes</strong>, allows up to <strong>5 attempts</strong>, and can only be used once.</p>`,
    ),
  });
}

export async function sendCredentialsEmail(input: {
  to: string;
  name: string;
  loginEmail: string;
  temporaryPassword: string;
  hospitalName: string;
  hospitalCode: string;
}): Promise<DeliveryStatus> {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  const loginUrl = `${appUrl.replace(/\/$/, "")}/login`;
  return sendEmail({
    to: input.to,
    subject: `Welcome to ${input.hospitalName} on Lifecare`,
    text: `Hello ${input.name},\n\nYour Lifecare staff account has been created for ${input.hospitalName} (code ${input.hospitalCode}).\n\nSign in: ${loginUrl}\nEmail: ${input.loginEmail}\nTemporary password: ${input.temporaryPassword}\n\nYou can also sign in with a code sent to your email and phone. Please change your password after signing in.`,
    html: emailShell(
      `Welcome to ${escapeHtml(input.hospitalName)}`,
      `<p style="margin:0;font-size:14px;color:#334155;">Hello <strong>${escapeHtml(input.name)}</strong>,</p>
       <p style="margin:10px 0;font-size:14px;color:#334155;">A Lifecare account has been provisioned for you at <strong>${escapeHtml(input.hospitalName)}</strong> (Hospital Code: <code>${escapeHtml(input.hospitalCode)}</code>).</p>
       <div style="margin:18px 0;padding:14px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:13px;">
         <div><strong>Sign-in URL:</strong> <a href="${loginUrl}">${loginUrl}</a></div>
         <div style="margin-top:6px;"><strong>Email:</strong> ${escapeHtml(input.loginEmail)}</div>
         <div style="margin-top:6px;"><strong>Temporary password:</strong> <code>${escapeHtml(input.temporaryPassword)}</code></div>
       </div>
       <p style="margin:0;font-size:12px;color:#64748b;">You can sign in with your password, or choose “Login with code” to receive a one-time code by email and SMS.</p>`,
    ),
  });
}

export async function sendPasswordChangedEmail(input: { to: string; name: string }): Promise<DeliveryStatus> {
  return sendEmail({
    to: input.to,
    subject: "Your Lifecare password was changed",
    text: `Hello ${input.name},\n\nYour Lifecare password was just changed and all previous sessions were signed out. If this wasn't you, contact your hospital administrator immediately.`,
    html: emailShell(
      "Password changed",
      `<p style="margin:0;font-size:14px;color:#334155;">Hello <strong>${escapeHtml(input.name)}</strong>,</p>
       <p style="margin:10px 0 0;font-size:14px;color:#334155;">Your Lifecare password was just changed and all existing sessions were signed out. If you did not make this change, contact your hospital administrator immediately.</p>`,
    ),
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
