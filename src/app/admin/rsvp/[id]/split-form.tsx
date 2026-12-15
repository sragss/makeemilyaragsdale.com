"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { splitDecline } from "./split-action";

interface SplitProps {
  id: string;
  revision: string;
  originalName: string;
  unsaved: boolean;
  busy: boolean;
  setSplitting: (busy: boolean) => void;
}

export function SplitDeclineForm({ id, revision, originalName, unsaved, busy, setSplitting }: SplitProps) {
  const [names, setNames] = useState(["", ""]);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || unsaved || !confirmed) return;
    setSplitting(true);
    setError("");
    try {
      const result = await splitDecline({ id, revision, names, confirm: confirmed });
      if (result.error) setError(result.error);
      else toast.success("Both guests are marked declined for Friday and Saturday.");
    } catch {
      setError("Could not confirm the split. Reload this RSVP to check both names before trying again.");
    } finally {
      setSplitting(false);
    }
  }

  return (
    <details className="rounded-lg border border-input p-4 text-sm">
      <summary className="cursor-pointer font-medium">Split this decline into two guests</summary>
      <p className="my-3">
        Enter both names for “{originalName}”. The first guest keeps the existing contact details.
        Both guests stay in this group and retain the decline for both days.
      </p>
      {unsaved && <p role="status" className="mb-3">Save or undo your edits before splitting.</p>}
      <form onSubmit={submit}>
        <fieldset disabled={unsaved || busy} className="min-w-0 space-y-4">
          {names.map((name, index) => (
            <div className="space-y-2" key={index}>
              <Label htmlFor={`split-${index}`}>{index === 0 ? "Primary guest" : "Second guest"}</Label>
              <Input
                id={`split-${index}`}
                required
                maxLength={300}
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  setNames(names.map((value, i) => i === index ? e.target.value : value));
                  setConfirmed(false);
                  setError("");
                }}
              />
            </div>
          ))}
          <Label className="leading-snug">
            <input type="checkbox" required checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            I verified both guest names and their declines for both days.
          </Label>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" disabled={!confirmed || names.some((name) => !name.trim()) || busy || unsaved}>
            Split decline
          </Button>
        </fieldset>
      </form>
    </details>
  );
}
