"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { EMAIL_REGEX } from "@/lib/constants";
import { submitAddressEntry } from "./actions";

interface FormState {
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

type FormField = keyof FormState;

function createEmptyForm(): FormState {
  return {
    name: "",
    email: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    postalCode: "",
    country: "United States",
  };
}

function isFormComplete(form: FormState) {
  return Boolean(
    form.name.trim() &&
      form.email.trim() &&
      EMAIL_REGEX.test(form.email.trim()) &&
      form.phone.trim() &&
      form.addressLine1.trim() &&
      form.city.trim() &&
      form.region.trim() &&
      form.postalCode.trim() &&
      form.country.trim()
  );
}

export function AddressFlow() {
  const [form, setForm] = useState<FormState>(createEmptyForm);
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const confirmationRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (done) confirmationRef.current?.focus();
  }, [done]);

  function updateField(field: FormField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !isFormComplete(form)) return;

    setSaving(true);
    setSubmitError("");

    try {
      await submitAddressEntry(form);
      setDone(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const canSubmit = isFormComplete(form);

  return (
    <InvitationCard hideLogo={done}>
      {done ? (
        <div className="flex flex-col items-center py-10 text-center">
          <Image
            src="/images/se-logo.png"
            alt="S & E"
            width={88}
            height={120}
            className="h-auto w-[58px] sm:w-[66px]"
          />
          <h2 ref={confirmationRef} tabIndex={-1} className="mt-4 font-serif text-3xl font-light uppercase tracking-[0.12em] text-garden-cream outline-none">
            Thank you
          </h2>
          <p className="mt-5 font-serif text-base italic leading-[1.25] text-garden-cream">
            We&apos;ll be in touch with details for the
            <br />
            wedding weekend soon.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-7">
          <FieldGroup label="Name" htmlFor="contact-name">
            <InvitationInput
              id="contact-name"
              autoComplete="name"
              value={form.name}
              onChange={(v) => updateField("name", v)}
              placeholder="Jane Doe"
            />
          </FieldGroup>

          <FieldGroup label="Email" htmlFor="contact-email">
            <InvitationInput
              id="contact-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(v) => updateField("email", v)}
              placeholder="jane@example.com"
            />
          </FieldGroup>

          <FieldGroup label="Phone" htmlFor="contact-phone">
            <InvitationInput
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(v) => updateField("phone", v)}
              placeholder="+1 555 123 4567"
            />
          </FieldGroup>

          <FieldGroup label="Address">
            <div className="space-y-4">
              <InvitationInput
                id="address-line-1"
                label="Street address"
                autoComplete="address-line1"
                value={form.addressLine1}
                onChange={(v) => updateField("addressLine1", v)}
                placeholder="Street address"
              />
              <InvitationInput
                id="address-line-2"
                label="Apartment or suite (optional)"
                autoComplete="address-line2"
                value={form.addressLine2}
                onChange={(v) => updateField("addressLine2", v)}
                placeholder="Apt, suite (optional)"
              />
              <div className="grid grid-cols-[1fr_3rem_4rem] gap-3 sm:gap-4">
                <InvitationInput
                  id="address-city"
                  label="City"
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(v) => updateField("city", v)}
                  placeholder="City"
                />
                <InvitationInput
                  id="address-region"
                  label="State or region"
                  autoComplete="address-level1"
                  value={form.region}
                  onChange={(v) => updateField("region", v)}
                  placeholder="State"
                />
                <InvitationInput
                  id="address-postal"
                  label="Postal code"
                  autoComplete="postal-code"
                  value={form.postalCode}
                  onChange={(v) => updateField("postalCode", v)}
                  placeholder="ZIP"
                />
              </div>
              <InvitationInput
                id="address-country"
                label="Country"
                autoComplete="country-name"
                value={form.country}
                onChange={(v) => updateField("country", v)}
                placeholder="Country"
              />
            </div>
          </FieldGroup>

          {submitError && (
            <p role="alert" className="text-center text-sm text-garden-cream/90">
              {submitError}
            </p>
          )}

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={saving || !canSubmit}
              className="border border-garden-cream/80 bg-garden-cream px-12 py-3 font-serif text-xs font-semibold uppercase tracking-[0.4em] text-garden-olive transition-opacity disabled:opacity-40"
            >
              {saving ? "Sending" : "Share"}
            </button>
          </div>
        </form>
      )}
    </InvitationCard>
  );
}

function InvitationCard({
  children,
  hideLogo = false,
}: {
  children: React.ReactNode;
  hideLogo?: boolean;
}) {
  return (
    <div className="relative w-full overflow-hidden rounded-sm bg-garden-olive shadow-[0_2px_6px_rgba(0,0,0,0.12),0_30px_60px_-15px_rgba(0,0,0,0.45)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage: "url(/images/noise.webp)",
          backgroundSize: "200px 200px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-3 rounded-sm border-[5px] border-double border-garden-cream/45"
      />
      <div className="relative px-10 py-12 sm:px-16 sm:py-14">
        {!hideLogo && (
          <div className="mb-10 flex flex-col items-center">
            <Image
              src="/images/se-logo.png"
              alt="S & E"
              width={88}
              height={120}
              preload
              className="h-auto w-[68px] sm:w-[78px]"
            />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function FieldGroup({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  const Label = htmlFor ? "label" : "p";
  return (
    <div className="space-y-2.5">
      <Label htmlFor={htmlFor} className="block font-serif text-[11px] font-medium uppercase tracking-[0.42em] text-garden-cream">
        {label}
      </Label>
      {children}
    </div>
  );
}

function InvitationInput({
  id,
  value,
  onChange,
  placeholder,
  type,
  autoComplete,
  label,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  label?: string;
}) {
  return (
    <>
      {label && <label className="sr-only" htmlFor={id}>{label}</label>}
      <input
        id={id}
        type={type ?? "text"}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full border-b border-garden-cream/40 bg-transparent py-2 font-serif text-base text-garden-cream placeholder:text-garden-cream/35 focus:border-garden-cream focus:outline-none"
      />
    </>
  );
}
