"use client";

import { useState } from "react";
import { Copy, Check, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

const AGENT_PROMPT = `You have access to the MakeEmilyARagsdale.com wedding admin API.

Base URL: https://makeemilyaragsdale.com/api/admin
Auth: Bearer <ADMIN_API_TOKEN> (pass as Authorization header)
OpenAPI spec: https://makeemilyaragsdale.com/api/admin/openapi.json

This API manages wedding RSVPs for Emily Devery & Sam Ragsdale's wedding (Feb 27, 2027, San Miguel de Allende, Mexico).

READING:
  GET /api/admin?action=list       — all RSVPs with guests & hotel status
  GET /api/admin?action=get&id=ID  — single RSVP with activity events
  GET /api/admin?action=stats         — aggregate counts (attending, pending, etc.)

WRITING (POST /api/admin with JSON body):
  {"action":"create", "guestNames":["Name1","Name2"], "address":"...", "notes":"..."}
  {"action":"update_rsvp", "id":"...", "address":"..."}
  {"action":"update_guest", "inviteId":"...", "guestName":"Name", "attendingFriday":true, "attendingSaturday":true, "email":"...", "phone":"...", "mainCoursePreference":"Beef"}
  {"action":"update_hotel", "id":"...", "willBook":true, "bookingComplete":true, "bookingValue":"4500.00"}
  {"action":"delete", "id":"...", "confirm":true}

EVENTS: Two events — Friday pool party (Feb 26) and Saturday wedding (Feb 27). Each guest has attendingFriday and attendingSaturday (true/false/null).
MAIN COURSE: mainCoursePreference is a string. The RSVP form offers Beef, Chicken, Fish, Vegetarian; any other value (including Pork, which earlier guests could pick) is possible and must be preserved.

SAFETY:
- Add a new UUID v4 "submissionId" to each create. Reuse it on a retry with the same details.
- Delete requires "confirm":true — it soft-deletes only (recoverable)
- Everyone can book the hotel; there is no hotel eligibility flag
- Guest lookup: use "inviteId"+"guestName" (case-insensitive) or "guestId"
- attendingFriday/attendingSaturday accept true, false, or null (pending)`;

export function AgentPrompt() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  return (
    <div className="border border-border rounded-sm">
      <div className="flex items-center justify-between px-3 py-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="group flex items-center gap-2 text-left cursor-pointer"
        >
          <motion.div
            animate={{ rotate: open ? 90 : 0 }}
            transition={{ duration: 0.15 }}
          >
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </motion.div>
          <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
            Agent Prompt — paste into your agent and it can administrate
          </span>
        </button>
        <button
          type="button"
          aria-label="Copy agent prompt"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(AGENT_PROMPT);
              setCopied(true);
              toast("Agent prompt copied");
              setTimeout(() => setCopied(false), 1500);
            } catch {
              setOpen(true);
              toast.error("Select the prompt below and copy it manually.");
            }
          }}
          className="text-muted-foreground hover:text-foreground transition-colors p-1"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <pre className="px-3 pb-3 pt-1 text-[11px] leading-relaxed text-muted-foreground font-mono overflow-x-auto scrollbar-none border-t border-border">
              {AGENT_PROMPT}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
