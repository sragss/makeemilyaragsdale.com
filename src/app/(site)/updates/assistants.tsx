"use client";

import { Check, Copy } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useEffect, useRef, useState } from "react";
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
];

const tip =
  "bg-garden-moss font-edict text-garden-cream [&_svg]:bg-garden-moss [&_svg]:fill-garden-moss";
export function Assistants({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copied = status === "copied";
  const label = copied ? "Guide copied" : "Copy the full guide";
  async function copyGuide() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(guestContext);
      setStatus("copied");
      timer.current = window.setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("failed");
    }
  }
  const control =
    "group relative inline-flex size-11 items-center justify-center rounded-full transition-[color,background-color,scale] duration-200 motion-safe:active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 " +
    (compact
      ? "text-garden-cream hover:bg-garden-moss/45 hover:text-[#e2d649] focus-visible:bg-garden-moss focus-visible:outline-garden-cream"
      : "text-garden-moss hover:bg-garden-moss hover:text-garden-cream focus-visible:bg-garden-moss focus-visible:text-garden-cream focus-visible:outline-garden-moss");
  const icon =
    "absolute size-[21px] motion-safe:transition-[transform,scale,rotate,opacity] motion-safe:duration-200";
  return (
    <div
      className={
        compact
          ? "relative text-garden-cream"
          : "relative mt-4 text-garden-moss"
      }
    >
      <div
        role="group"
        aria-label="Use the wedding guide"
        className="flex items-center justify-center gap-1"
      >
        {services.map(({ label, mark, href }) => (
          <Tooltip key={label}>
            <TooltipTrigger
              render={
                <a
                  href={href}
                  className={control}
                  aria-label={"Open in " + label}
                  target="_blank"
                  rel="noreferrer"
                >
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
                </a>
              }
            />
            <TooltipContent className={tip}>{label}</TooltipContent>
          </Tooltip>
        ))}
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className={control}
                aria-label={label}
                onClick={copyGuide}
              >
                <Copy
                  aria-hidden="true"
                  strokeWidth={1.6}
                  className={
                    icon + (copied ? " scale-50 -rotate-12 opacity-0" : "")
                  }
                />
                <Check
                  aria-hidden="true"
                  className={
                    icon + (copied ? "" : " scale-50 rotate-12 opacity-0")
                  }
                />
              </button>
            }
          />
          <TooltipContent className={tip}>{label}</TooltipContent>
        </Tooltip>
        <span role="status" className="sr-only">
          {copied && "Guide copied"}
        </span>
      </div>
      {status === "failed" && (
        <a
          role="alert"
          className="block text-center text-sm underline"
          href="/SKILL.md"
          target="_blank"
          rel="noreferrer"
        >
          Clipboard unavailable. Open the guide to copy it manually.
        </a>
      )}
    </div>
  );
}
