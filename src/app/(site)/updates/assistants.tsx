"use client";

import { FileDown } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState } from "react";
import { guestContext, handoff } from "@/lib/guest-context";

const query = encodeURIComponent(handoff);
// Monochrome SVGs from Lobe Icons. See public/assistant-marks/LICENSE.txt.
const services = [
  { label: "ChatGPT", mark: "openai", href: "https://chatgpt.com/?q=" + query },
  {
    label: "Gemini",
    mark: "gemini",
    href: "https://gemini.google.com/app?prompt=" + query,
  },
  { label: "Claude", mark: "claude", href: "https://claude.ai/new?q=" + query },
  { label: "Download SKILL.md", mark: null, href: "/SKILL.md" },
];

export function Assistants({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState("");
  const links = (
    <div
      role="group"
      aria-label="Use the wedding guide"
      className="flex items-center justify-center gap-2"
    >
      {services.map(({ label, mark, href }) => (
        <Tooltip key={label}>
          <TooltipTrigger
            render={
              <a
                href={href}
                aria-label={mark ? "Open in " + label : label}
                target={mark ? "_blank" : undefined}
                rel={mark ? "noreferrer" : undefined}
                download={mark ? undefined : "SKILL.md"}
                className={
                  "group inline-flex size-11 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 " +
                  (compact
                    ? "text-garden-cream hover:bg-garden-moss/45 hover:text-[#e2d649] focus-visible:bg-garden-moss focus-visible:outline-garden-cream"
                    : "text-garden-moss hover:bg-garden-moss hover:text-garden-cream focus-visible:bg-garden-moss focus-visible:text-garden-cream focus-visible:outline-garden-moss")
                }
              >
                {mark ? (
                  <span
                    aria-hidden="true"
                    className="size-6 bg-current motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-y-0.5"
                    style={{
                      mask:
                        "url(/assistant-marks/" +
                        mark +
                        ".svg) center / contain no-repeat",
                    }}
                  />
                ) : (
                  <FileDown aria-hidden="true" size={22} strokeWidth={1.5} />
                )}
              </a>
            }
          />
          <TooltipContent className="bg-garden-moss font-edict text-garden-cream [&_svg]:bg-garden-moss [&_svg]:fill-garden-moss">
            {label}
          </TooltipContent>
        </Tooltip>
      ))}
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
        <summary className="cursor-pointer transition-opacity hover:opacity-80">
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
