"use client";

import Link from "next/link";
import { useState } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import { cn } from "@/lib/utils";
import { COMPANY_NAME, PHONE, PHONE_HREF } from "@/lib/constants";
import { Button } from "./Button";

const SERVICES = [
  "AC Installation",
  "AC Repair",
  "AC Maintenance",
  "Heating Services",
  "Indoor Air Quality",
  "Commercial HVAC",
] as const;

type FormData = {
  name: string;
  email: string;
  phone: string;
  serviceType: string;
  serviceCategory: "commercial" | "residential";
  message: string;
  /** Optional, unchecked by default. Customer-care texts only, never marketing. */
  smsConsent: boolean;
};

type ContactFormProps = {
  className?: string;
};

const NEED_CONTACT = "Enter a phone number or email so we can reach you";

const initialData: FormData = {
  name: "",
  email: "",
  phone: "",
  serviceType: "",
  serviceCategory: "residential",
  message: "",
  smsConsent: false,
};

export function ContactForm({ className }: ContactFormProps) {
  const [data, setData] = useState<FormData>(initialData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);

  function validate(): boolean {
    const next: typeof errors = {};
    if (!data.name.trim()) next.name = "Name is required";
    // Only a phone number or an email is needed so we can reach them.
    if (!data.email.trim() && !data.phone.trim()) {
      next.phone = NEED_CONTACT;
    } else if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      next.email = "Enter a valid email";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSending(true);
    setSendError(false);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      sendGAEvent("event", "generate_lead", {
        form: "contact",
        service_type: data.serviceType,
        service_category: data.serviceCategory,
      });
      // GTM custom-event trigger for form conversions.
      const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ event: "contact_form_success" });
      setSubmitted(true);
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  function update(field: Exclude<keyof FormData, "smsConsent">, value: string) {
    setData((prev) => ({ ...prev, [field]: value }));
    // Filling in either email or phone satisfies the shared "phone or email" error.
    const cleared = field === "email" && errors.phone === NEED_CONTACT ? "phone" : null;
    if (errors[field] || cleared) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        if (cleared) delete copy[cleared];
        return copy;
      });
    }
  }

  if (submitted) {
    return (
      <div className={cn("rounded-xl bg-white p-8 text-center shadow-md", className)}>
        <div className="mb-4 text-4xl">&#10003;</div>
        <h3 className="font-rubik text-2xl font-bold text-navy-500">
          Thank You!
        </h3>
        <p className="mt-2 text-gray-600">
          Your request has been received. We&apos;ll get back to you shortly.
        </p>
      </div>
    );
  }

  const inputBase =
    "w-full rounded-lg border border-gray-300 px-4 py-3 text-navy-900 transition-all duration-200 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("space-y-6", className)}
      noValidate
    >
      {/* Name */}
      <div>
        <label htmlFor="cf-name" className="mb-1 block text-sm font-semibold text-navy-500">
          Name <span className="text-red-500">*</span>
        </label>
        <input
          id="cf-name"
          type="text"
          value={data.name}
          onChange={(e) => update("name", e.target.value)}
          className={cn(inputBase, errors.name && "border-red-400")}
          placeholder="Your full name"
        />
        {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
      </div>

      {/* Email & Phone */}
      <div className="grid gap-6 sm:grid-cols-2">
        <p className="-mb-4 text-sm text-gray-500 sm:col-span-2">
          Phone or email <span className="text-red-500">*</span> &mdash; whichever you prefer.
        </p>
        <div>
          <label htmlFor="cf-email" className="mb-1 block text-sm font-semibold text-navy-500">
            Email
          </label>
          <input
            id="cf-email"
            type="email"
            value={data.email}
            onChange={(e) => update("email", e.target.value)}
            className={cn(inputBase, (errors.email || errors.phone === NEED_CONTACT) && "border-red-400")}
            placeholder="you@email.com"
          />
          {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="cf-phone" className="mb-1 block text-sm font-semibold text-navy-500">
            Phone
          </label>
          <input
            id="cf-phone"
            type="tel"
            value={data.phone}
            onChange={(e) => update("phone", e.target.value)}
            className={cn(inputBase, errors.phone && "border-red-400")}
            placeholder="(555) 123-4567"
          />
          {errors.phone && <p className="mt-1 text-sm text-red-500">{errors.phone}</p>}
        </div>
      </div>

      {/* Service Type */}
      <div>
        <label htmlFor="cf-service" className="mb-1 block text-sm font-semibold text-navy-500">
          Service Type <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <select
          id="cf-service"
          value={data.serviceType}
          onChange={(e) => update("serviceType", e.target.value)}
          className={cn(inputBase, !data.serviceType && "text-gray-400", errors.serviceType && "border-red-400")}
        >
          <option value="" disabled>
            Select a service (optional)
          </option>
          {SERVICES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {errors.serviceType && (
          <p className="mt-1 text-sm text-red-500">{errors.serviceType}</p>
        )}
      </div>

      {/* Service Category */}
      <div>
        <span className="mb-2 block text-sm font-semibold text-navy-500">
          Service Category
        </span>
        <div className="flex gap-6">
          {(["residential", "commercial"] as const).map((cat) => (
            <label key={cat} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="serviceCategory"
                value={cat}
                checked={data.serviceCategory === cat}
                onChange={(e) => update("serviceCategory", e.target.value)}
                className="h-4 w-4 accent-cyan-500"
              />
              <span className="capitalize text-navy-700">{cat}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Message */}
      <div>
        <label htmlFor="cf-message" className="mb-1 block text-sm font-semibold text-navy-500">
          Message <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <textarea
          id="cf-message"
          rows={5}
          value={data.message}
          onChange={(e) => update("message", e.target.value)}
          className={cn(inputBase, "resize-none", errors.message && "border-red-400")}
          placeholder="Tell us about your HVAC needs..."
        />
        {errors.message && <p className="mt-1 text-sm text-red-500">{errors.message}</p>}
      </div>

      {/* Optional SMS consent: unchecked by default, never required to submit. */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <label htmlFor="cf-sms-consent" className="flex cursor-pointer items-start gap-3">
          <input
            id="cf-sms-consent"
            type="checkbox"
            checked={data.smsConsent}
            onChange={(e) => setData((prev) => ({ ...prev, smsConsent: e.target.checked }))}
            className="mt-1 h-4 w-4 shrink-0 accent-cyan-500"
          />
          <span className="text-sm text-gray-600">
            <span className="font-semibold text-navy-500">
              Text me about my service request{" "}
              <span className="font-normal text-gray-400">(optional)</span>
            </span>
            <br />
            I agree to receive customer-care text messages from {COMPANY_NAME} (Air Force
            Team HVAC &amp; Plumbing) at the phone number above, such as appointment
            confirmations and reminders, technician updates, job status, billing notices
            and feedback requests. Message frequency varies. Message and data rates may
            apply. Reply STOP to opt out or HELP for help. Consent is not a condition of
            purchase, and you can submit this form without checking this box. See our{" "}
            <Link href="/privacy-policy" className="font-semibold text-cyan-600 underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy#sms" className="font-semibold text-cyan-600 underline">
              SMS Terms
            </Link>
            .
          </span>
        </label>
      </div>

      {sendError && (
        <p className="text-sm text-red-500">
          Sorry, we couldn&apos;t send your message. Please try again or call us at{" "}
          <a href={PHONE_HREF} className="font-semibold underline">
            {PHONE}
          </a>
          .
        </p>
      )}

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={sending}>
        {sending ? "Sending..." : "Request Service"}
      </Button>
    </form>
  );
}
