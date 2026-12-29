"use client";

import { useFormReady } from "@/lib/use-form-ready";

import { useRef, useState, type FormEvent } from "react";
import { shareTrip } from "./actions";

export function Trip() {
  const ready = useFormReady();
  const [status, setStatus] = useState("");
  const attempt = useRef({ key: "", id: "" });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const key = JSON.stringify(fields);
    setStatus("saving");
    try {
      if (attempt.current.key !== key)
        attempt.current = { key, id: crypto.randomUUID() };
      setStatus(
        await shareTrip({
          ...fields,
          id: attempt.current.id,
          introductions: fields.introductions === "on",
        }),
      );
    } catch {
      setStatus("error");
    }
  }
  if (status === "saved")
    return (
      <p role="status">
        Thank you! We have your plans. This doesn’t book a ride.{" "}
        <button className="underline" onClick={() => setStatus("")}>
          Send an update
        </button>
      </p>
    );
  return (
    <form method="post" onSubmit={submit} className="mt-4">
      <fieldset
        disabled={!ready || status === "saving"}
        className="grid gap-4 sm:grid-cols-2"
      >
        {(
          [
            ["name", "Your name or traveling party", "Full names", 140],
            ["email", "Your email", "Where we can reach you", 254],
            ["arrival", "Arrival", "Feb 25 · BJX · AA123 · 2 PM", 180],
            ["departure", "Departure", "Feb 28 · QRO · UA456 · noon", 180],
            [
              "hotel",
              "Hotel or neighborhood",
              "No room numbers or addresses",
              140,
            ],
          ] as const
        ).map(([name, label, hint, limit], i) => (
          <label key={name} className="text-sm">
            {label}
            {i > 1 && " (optional)"}
            <input
              className="mt-1 block w-full rounded border border-current/40 bg-white/60 p-3 text-base"
              name={name}
              placeholder={hint}
              type={name === "email" ? "email" : "text"}
              maxLength={limit}
              required={i < 2}
            />
          </label>
        ))}
        <label className="self-center">
          <input type="checkbox" name="introductions" /> You can introduce me by
          email to guests on similar routes.
        </label>
        <button className="rounded-full bg-[#414222] px-5 py-3 text-white disabled:opacity-60">
          {status === "saving" ? "Sending…" : "Share privately"}
        </button>
      </fieldset>
      <p role="alert" className="mt-2">
        {status === "invalid"
          ? "Enter a name, valid email and at least one flight or hotel detail."
          : ["closed", "error"].includes(status)
            ? "We couldn’t confirm receipt. Try again or reply privately to our email."
            : ""}
      </p>
    </form>
  );
}
