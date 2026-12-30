import "server-only";
import type { DeliveryStatus } from "@/lib/mail/mailer";

export type SmsProviderId = "africastalking" | "twilio" | "termii" | "console";

function isProd() {
  return process.env.NODE_ENV === "production";
}

export function activeSmsProvider(): SmsProviderId {
  const configured = (process.env.SMS_PROVIDER || "").trim().toLowerCase();
  if (configured === "africastalking" || configured === "twilio" || configured === "termii") {
    if (isProviderConfigured(configured)) return configured;
    return "console";
  }
  if (process.env.AFRICASTALKING_API_KEY) return "africastalking";
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) return "twilio";
  if (process.env.TERMII_API_KEY) return "termii";
  return "console";
}

function isProviderConfigured(id: SmsProviderId): boolean {
  switch (id) {
    case "africastalking":
      return Boolean(process.env.AFRICASTALKING_API_KEY && process.env.AFRICASTALKING_USERNAME);
    case "twilio":
      return Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
          process.env.TWILIO_AUTH_TOKEN &&
          (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID),
      );
    case "termii":
      return Boolean(process.env.TERMII_API_KEY && process.env.TERMII_SENDER_ID);
    default:
      return false;
  }
}

async function postWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 12_000,
): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
}

async function deliverSms(to: string, message: string): Promise<DeliveryStatus> {
  const provider = activeSmsProvider();
  const normalizedTo = to.trim();

  if (provider === "console") {
    console.info(
      `\n[lifecare-sms:DEV] No SMS provider configured — simulated SMS delivery\n  To:      ${normalizedTo}\n  Message: ${message}\n`,
    );
    return {
      channel: "sms",
      provider: "console",
      delivered: false,
      simulated: true,
      detail:
        "Simulated via server console (free setup: set SMS_PROVIDER=africastalking with sandbox keys, or Twilio/Termii keys)",
    };
  }

  try {
    if (provider === "africastalking") {
      const username = process.env.AFRICASTALKING_USERNAME!;
      const apiKey = process.env.AFRICASTALKING_API_KEY!;
      const sandbox =
        process.env.AFRICASTALKING_SANDBOX === "true" || username.toLowerCase() === "sandbox";
      const url = sandbox
        ? "https://api.sandbox.africastalking.com/version1/messaging"
        : "https://api.africastalking.com/version1/messaging";
      const body = new URLSearchParams({ username, to: normalizedTo, message });
      if (process.env.AFRICASTALKING_FROM) body.set("from", process.env.AFRICASTALKING_FROM);

      const res = await postWithTimeout(url, {
        method: "POST",
        headers: {
          apiKey,
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: body.toString(),
      });
      const raw = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${raw.slice(0, 200)}`);
      let parsed: {
        SMSMessageData?: {
          Message?: string;
          Recipients?: { status?: string; statusCode?: number }[];
        };
      } = {};
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new Error(`Unexpected response: ${raw.slice(0, 160)}`);
      }
      const recipient = parsed.SMSMessageData?.Recipients?.[0];
      if (recipient && recipient.statusCode !== 100 && recipient.status !== "Success") {
        throw new Error(`${recipient.status || "Rejected"} (code ${recipient.statusCode ?? "?"})`);
      }
      return {
        channel: "sms",
        provider: sandbox ? "africastalking-sandbox" : "africastalking",
        delivered: true,
        simulated: false,
        detail: sandbox
          ? "Sent via Africa's Talking Sandbox (view in AT Sandbox SMS simulator)"
          : `Sent via Africa's Talking (${recipient?.status || "Success"})`,
      };
    }

    if (provider === "twilio") {
      const sid = process.env.TWILIO_ACCOUNT_SID!;
      const token = process.env.TWILIO_AUTH_TOKEN!;
      const params = new URLSearchParams({ To: normalizedTo, Body: message });
      if (process.env.TWILIO_MESSAGING_SERVICE_SID) {
        params.set("MessagingServiceSid", process.env.TWILIO_MESSAGING_SERVICE_SID);
      } else {
        params.set("From", process.env.TWILIO_FROM_NUMBER!);
      }
      const res = await postWithTimeout(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        },
      );
      const raw = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${raw.slice(0, 200)}`);
      const parsed = JSON.parse(raw) as { sid?: string; status?: string };
      return {
        channel: "sms",
        provider: "twilio",
        delivered: true,
        simulated: false,
        detail: `Sent via Twilio (${parsed.status || "queued"}, ${parsed.sid || "ok"})`,
      };
    }

    // Termii
    const res = await postWithTimeout("https://api.ng.termii.com/api/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: normalizedTo,
        from: process.env.TERMII_SENDER_ID,
        sms: message,
        type: "plain",
        channel: process.env.TERMII_CHANNEL || "generic",
        api_key: process.env.TERMII_API_KEY,
      }),
    });
    const raw = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${raw.slice(0, 200)}`);
    const parsed = JSON.parse(raw) as { message?: string; status?: string; message_id?: string; code?: string };
    if (parsed.code && parsed.code !== "ok" && parsed.status !== "success") {
      throw new Error(parsed.message || raw.slice(0, 160));
    }
    return {
      channel: "sms",
      provider: "termii",
      delivered: true,
      simulated: false,
      detail: `Sent via Termii (${parsed.message || "Message Sent"})`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMS delivery failed";
    if (!isProd()) {
      console.warn(`\n[lifecare-sms:FALLBACK] SMS provider '${provider}' error (${message}). Message below:\n  To: ${normalizedTo}\n  Message: ${message}\n`);
    }
    return {
      channel: "sms",
      provider,
      delivered: false,
      simulated: false,
      detail: "SMS provider returned an error",
      error: message,
    };
  }
}

export async function sendVerificationSms(input: {
  to: string;
  code: string;
  purpose: "SIGNUP" | "PASSWORD_RESET" | "LOGIN_OTP";
}): Promise<DeliveryStatus> {
  const label =
    input.purpose === "SIGNUP"
      ? "verify your Lifecare account"
      : input.purpose === "PASSWORD_RESET"
        ? "reset your Lifecare password"
        : "sign in to Lifecare";
  return deliverSms(
    input.to,
    `${input.code} is your Lifecare code to ${label}. Valid for 10 minutes. Never share this code.`,
  );
}

export async function sendCredentialsSms(input: {
  to: string;
  hospitalName: string;
  temporaryPassword: string;
}): Promise<DeliveryStatus> {
  return deliverSms(
    input.to,
    `Welcome to ${input.hospitalName} on Lifecare! Sign in with your email & temporary password: ${input.temporaryPassword} (or use Login with Code). Please change it after signing in.`,
  );
}
