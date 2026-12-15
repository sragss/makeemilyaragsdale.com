"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useFormReady } from "@/lib/use-form-ready";
import { submitAddressEntry } from "./actions";
import {
  addressRequirements,
  validateAddress,
  type AddressErrors,
  type AddressSubmissionInput,
} from "./validation";

const retryMessage = "We couldn’t confirm your address was saved. Please try again.";

export function AddressFlow() {
  const ready = useFormReady();
  const [country, setCountry] = useState("United States");
  const [errors, setErrors] = useState<AddressErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const inFlight = useRef(false);
  const confirmationRef = useRef<HTMLHeadingElement>(null);
  const { us, requiresRegion } = addressRequirements(country);

  useEffect(() => {
    if (done) confirmationRef.current?.focus();
  }, [done]);

  function showErrors(form: HTMLFormElement, issues: AddressErrors) {
    setErrors(issues);
    if (Object.keys(issues).length === 0) {
      setSubmitError(retryMessage);
      return;
    }
    // Wait until the descriptions are mounted and the fieldset is enabled.
    requestAnimationFrame(() => {
      form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const parsed = validateAddress(fields);
    setSubmitError("");
    if (!parsed.success) {
      showErrors(form, parsed.errors);
      return;
    }

    inFlight.current = true;
    setSaving(true);
    setErrors({});
    try {
      const result = await submitAddressEntry(parsed.data);
      if (result.success) {
        setDone(true);
      } else {
        showErrors(form, result.errors);
      }
    } catch {
      setSubmitError(retryMessage);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  function handleChange(event: React.FormEvent<HTMLFormElement>) {
    const fields = new FormData(event.currentTarget);
    setCountry(String(fields.get("country") ?? ""));
    setSubmitError("");
    if (Object.keys(errors).length > 0) {
      const result = validateAddress(Object.fromEntries(fields));
      setErrors(result.success ? {} : result.errors);
    }
  }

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
          <h1
            ref={confirmationRef}
            tabIndex={-1}
            className="mt-4 font-serif text-3xl font-light uppercase tracking-[0.12em] text-garden-cream outline-none"
          >
            Thank you
          </h1>
          <p className="mt-5 font-serif text-lg italic leading-tight text-garden-cream">
            We’ve received your mailing address.
          </p>
        </div>
      ) : (
        <form method="post" noValidate onSubmit={handleSubmit} onChange={handleChange} aria-busy={!ready || saving}>
          <h1 className="mb-7 text-center font-serif text-2xl font-light text-garden-cream">
            Mailing address
          </h1>
          <noscript>Enable JavaScript to save your mailing address.</noscript>
          <fieldset disabled={!ready || saving} className="min-w-0 space-y-5">
            <InvitationInput
              id="contact-name"
              name="name"
              label="Full name"
              autoComplete="name"
              placeholder="Jane Doe"
              error={errors.name}
            />
            <InvitationInput
              id="contact-email"
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="jane@example.com"
              error={errors.email}
            />
            <InvitationInput
              id="contact-phone"
              name="phone"
              label="Phone"
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 123 4567"
              error={errors.phone}
            />
            <InvitationInput
              id="address-line-1"
              name="addressLine1"
              label="Street address"
              autoComplete="address-line1"
              error={errors.addressLine1}
            />
            <InvitationInput
              id="address-line-2"
              name="addressLine2"
              label="Apartment or suite"
              autoComplete="address-line2"
              required={false}
              error={errors.addressLine2}
            />
            <InvitationInput
              id="address-country"
              name="country"
              label="Country"
              autoComplete="country-name"
              defaultValue="United States"
              error={errors.country}
            />
            <InvitationInput
              id="address-city"
              name="city"
              label="City or town"
              autoComplete="address-level2"
              error={errors.city}
            />
            <div className={requiresRegion ? "grid grid-cols-2 gap-4" : "space-y-5"}>
              <InvitationInput
                id="address-region"
                name="region"
                label={us ? "State" : "Region"}
                autoComplete="address-level1"
                required={requiresRegion}
                error={errors.region}
              />
              <InvitationInput
                id="address-postal"
                name="postalCode"
                label={us ? "ZIP code" : "Postal code"}
                autoComplete="postal-code"
                inputMode={us ? "numeric" : "text"}
                required={requiresRegion}
                error={errors.postalCode}
              />
            </div>
          </fieldset>

          {submitError && (
            <p role="alert" className="mt-5 text-center text-sm text-garden-cream">
              {submitError}
            </p>
          )}
          <div className="mt-7 flex justify-center">
            <button
              type="submit"
              disabled={!ready || saving}
              className="border border-garden-cream/80 bg-garden-cream px-8 py-3 font-serif text-sm font-semibold uppercase tracking-[0.22em] text-garden-moss transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-garden-cream disabled:opacity-60"
            >
              {!ready ? "Loading…" : saving ? "Saving…" : "Save address"}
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
    <div className="relative w-full overflow-hidden rounded-sm bg-garden-moss shadow-[0_2px_6px_rgba(0,0,0,0.12),0_30px_60px_-15px_rgba(0,0,0,0.45)]">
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
      <div className="relative px-9 py-10 sm:px-14 sm:py-12">
        {!hideLogo && (
          <div className="mb-4 flex flex-col items-center">
            <Image
              src="/images/se-logo.png"
              alt="S & E"
              width={88}
              height={120}
              preload
              className="h-auto w-[58px] sm:w-[66px]"
            />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function InvitationInput({
  id,
  name,
  label,
  required = true,
  error,
  ...props
}: {
  id: string;
  name: keyof AddressSubmissionInput;
  label: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  type?: string;
  autoComplete: string;
  inputMode?: "numeric" | "text";
  defaultValue?: string;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="min-w-0 text-garden-cream">
      <label htmlFor={id} className="block font-serif text-xs font-medium uppercase tracking-[0.18em]">
        {label}
        {!required && <span className="ml-1 text-sm italic normal-case tracking-normal">(optional)</span>}
      </label>
      <input
        {...props}
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="min-h-11 w-full min-w-0 scroll-mt-16 border-b border-garden-cream/55 bg-transparent py-2 font-serif text-lg placeholder:text-garden-cream/75 focus:border-garden-cream focus:shadow-[0_1px_0_currentColor] focus:outline-none aria-invalid:border-garden-cream aria-invalid:bg-garden-cream/10"
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm leading-snug">
          {error}
        </p>
      )}
    </div>
  );
}
