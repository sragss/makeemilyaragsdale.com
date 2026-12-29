"use client";

import { useState } from "react";
import { guestContext, handoff } from "@/lib/guest-context";

const query = encodeURIComponent(handoff);
const services = [
  ["ChatGPT", "https://chatgpt.com/?q="],
  ["Gemini", "https://gemini.google.com/app?prompt="],
  ["Claude", "https://claude.ai/new?q="],
];

export function Assistants({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState("");
  const links = (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 underline underline-offset-4">
      {services.map(([label, url]) => (
        <a key={label} target="_blank" rel="noreferrer" href={url + query}>
          {label} ↗
        </a>
      ))}
      <a href="/SKILL.md" download>
        SKILL.md
      </a>
    </div>
  );
  return (
    <div
      className={
        compact
          ? "mt-5 text-center font-edict text-sm text-garden-cream"
          : "mt-5 text-sm"
      }
    >
      {compact && links}
      <details className="mt-3">
        <summary className="cursor-pointer underline underline-offset-4">
          {compact
            ? "Copy the full guide"
            : "Use the guide in your own AI chat"}
        </summary>
        <p className="my-3">
          If your chat opens blank or can’t read the guide, paste the full text
          below.
        </p>
        {!compact && links}
        <textarea
          readOnly
          aria-label="Full wedding guide"
          className="my-3 w-full border p-2 text-left"
          value={guestContext}
          onFocus={(e) => e.target.select()}
        />
        <button
          className="underline"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(guestContext);
              setStatus("Copied");
            } catch {
              setStatus("Select and copy the text above");
            }
          }}
        >
          Copy guide
        </button>{" "}
        <span role="status">{status}</span>
      </details>
    </div>
  );
}
