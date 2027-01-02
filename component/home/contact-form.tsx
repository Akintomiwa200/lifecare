"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, RefreshCw, Send } from "lucide-react";

const TOPICS = [
  "Book a live demo",
  "Pricing & plans",
  "General inquiry",
  "Technical support",
  "Partnership",
] as const;

type Topic = (typeof TOPICS)[number];

const inputClass =
  "w-full rounded-xl border border-theme-border-strong bg-white px-3.5 py-2.5 text-sm text-theme-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] outline-none transition placeholder:text-theme-muted focus:border-theme-primary focus:ring-4 focus:ring-theme-primary/15";

const initialForm = {
  name: "",
  email: "",
  organization: "",
  phone: "",
  topic: "Book a live demo" as Topic,
  message: "",
  website: "",
};

export function ContactForm() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function update<K extends keyof typeof initialForm>(key: K, value: (typeof initialForm)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "We could not send your message right now. Please try again.");
        return;
      }
      setSuccessMessage(data.message || "Thank you — your message has been sent.");
      setForm(initialForm);
    } catch {
      setError("Network error — please check your connection and try again, or email hello@lifecare.health.");
    } finally {
      setLoading(false);
    }
  }

  if (successMessage) {
    return (
      <div className="rounded-[28px] border border-theme-border-strong bg-white p-8 shadow-[0_20px_50px_-30px_rgba(31,36,42,0.25)] sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-theme-surface-tint text-theme-primary">
          <CheckCircle2 size={24} aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-theme-ink">Message sent</h2>
        <p role="status" className="mt-3 text-sm leading-6 text-theme-body">
          {successMessage}
        </p>
        <p className="mt-3 text-sm leading-6 text-theme-muted">
          Prefer email? Reach us directly at{" "}
          <a href="mailto:hello@lifecare.health" className="font-semibold text-theme-body underline-offset-4 hover:underline">
            hello@lifecare.health
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            setSuccessMessage(null);
            setError(null);
          }}
          className="mt-7 inline-flex items-center justify-center rounded-full border border-theme-border-strong bg-theme-surface-soft px-5 py-2.5 text-xs font-semibold text-theme-ink transition hover:bg-theme-surface-tint"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="rounded-[28px] border border-theme-border-strong bg-white p-6 shadow-[0_20px_50px_-30px_rgba(31,36,42,0.25)] sm:p-8"
      noValidate={false}
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-theme-ink sm:text-2xl">Send us a message</h2>
        <p className="mt-1.5 text-sm text-theme-body">
          Tell us about your facility, team size, and the workflows you want to connect.
        </p>
      </div>

      {/* Honeypot field — hidden from humans, catches automated spam bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => update("website", e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold text-theme-body">
            Full name *
          </label>
          <input
            id="contact-name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder="Dr. Amara Okafor"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-theme-body">
            Work email *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            placeholder="you@hospital.org"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="contact-org" className="mb-1.5 block text-xs font-semibold text-theme-body">
            Hospital / organisation
          </label>
          <input
            id="contact-org"
            maxLength={160}
            autoComplete="organization"
            placeholder="Cedar Crest Specialist Hospital"
            value={form.organization}
            onChange={(e) => update("organization", e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="mb-1.5 block text-xs font-semibold text-theme-body">
            Phone number
          </label>
          <input
            id="contact-phone"
            type="tel"
            maxLength={40}
            autoComplete="tel"
            placeholder="+234 ..."
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-topic" className="mb-1.5 block text-xs font-semibold text-theme-body">
            What can we help you with?
          </label>
          <select
            id="contact-topic"
            value={form.topic}
            onChange={(e) => update("topic", e.target.value as Topic)}
            className={inputClass}
          >
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-theme-body">
            Message *
          </label>
          <textarea
            id="contact-message"
            required
            minLength={10}
            maxLength={4000}
            rows={5}
            placeholder="Tell us about your departments, number of staff, and what you would like to see in a demo..."
            value={form.message}
            onChange={(e) => update("message", e.target.value)}
            className={`${inputClass} resize-y leading-6`}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-theme-primary px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-theme-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
            Sending message...
          </>
        ) : (
          <>
            <Send size={15} aria-hidden="true" />
            Send message
          </>
        )}
      </button>
      <p className="mt-3 text-center text-[11px] text-theme-muted">
        We only use your details to respond to this enquiry. No marketing spam.
      </p>
    </form>
  );
}
