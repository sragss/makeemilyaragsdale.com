"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { guestNameKey } from "@/lib/guest-name";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createRsvp } from "./create-actions";
import { useRouter } from "next/navigation";

export function CreateRsvpForm({ groups }: {
  groups: { id: string; guests: { name: string }[] }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<{ id: string; payload: string } | null>(null);
  const [guestNames, setGuestNames] = useState(["", ""]);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<{
    id: string;
    guestNames: string[];
  } | null>(null);
  const namesEntered = new Set(guestNames.map(guestNameKey).filter(Boolean));
  const matches = open && namesEntered.size
    ? groups.filter((group) => group.guests.some((guest) => namesEntered.has(guestNameKey(guest.name))))
    : [];

  function addGuest() {
    setGuestNames((prev) => [...prev, ""]);
  }

  function removeGuest(index: number) {
    if (guestNames.length <= 1) return;
    setGuestNames((prev) => prev.filter((_, i) => i !== index));
  }

  function updateName(index: number, value: string) {
    setGuestNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const names = guestNames.map((n) => n.trim()).filter(Boolean);
    if (names.length === 0) return;

    setSaving(true);
    setError("");
    try {
      const values = { guestNames: names, address: address.trim() || null, notes: notes.trim() || null };
      const payload = JSON.stringify(values);
      if (request.current?.payload !== payload) {
        request.current = { id: crypto.randomUUID(), payload };
      }
      const res = await createRsvp({ ...values, submissionId: request.current.id });
      if (res.id) setResult({ id: res.id, guestNames: names });
      else setError(res.error ?? "Could not create the RSVP.");
    } catch {
      setError("Could not confirm the RSVP. Check your connection and retry with the same details.");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setError("");
    request.current = null;
    setGuestNames(["", ""]);
    setAddress("");
    setNotes("");
    setResult(null);
  }

  return (
    <>
      {!open && (
        <Button variant="outline" onClick={() => setOpen(true)}>
          + New RSVP
        </Button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            {result ? (
              <div role="status" className="space-y-4 border border-border rounded-sm p-4">
                <p className="text-sm">
                  Created RSVP for{" "}
                  <span className="font-medium">
                    {result.guestNames.join(" & ")}
                  </span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      router.push(`/admin/rsvp/${result.id}`);
                    }}
                  >
                    Open
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleReset()}
                  >
                    Create another
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      handleReset();
                      setOpen(false);
                      router.refresh();
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreate}>
              <fieldset disabled={saving} className="min-w-0 space-y-4 border border-border rounded-sm p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground">
                    New RSVP
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      handleReset();
                      setOpen(false);
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <Separator />

                <div className="space-y-2">
                  <Label>Guests</Label>
                  {guestNames.map((name, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        aria-label={`Guest ${i + 1} name`}
                        maxLength={300}
                        placeholder={`Guest ${i + 1} name`}
                        value={name}
                        onChange={(e) => updateName(i, e.target.value)}
                      />
                      {guestNames.length > 1 && (
                        <Button
                          type="button"
                          aria-label={`Remove guest ${i + 1}`}
                          variant="outline"
                          size="sm"
                          onClick={() => removeGuest(i)}
                          className="shrink-0 px-2"
                        >
                          &times;
                        </Button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addGuest}
                    disabled={guestNames.length >= 100}
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    + Add guest
                  </button>
                </div>

                {matches.length > 0 && (
                  <div role="status" className="space-y-1 rounded-md border border-input p-3 text-sm">
                    <p>Check these existing RSVPs before creating another group.</p>
                    {matches.map((match) => (
                      <Link key={match.id} href={`/admin/rsvp/${match.id}`} className="block underline">
                        {match.guests.map((guest) => guest.name).join(" & ")}
                      </Link>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="new-address">Mailing Address (optional)</Label>
                  <Input
                    id="new-address"
                    placeholder="123 Main St, City, State ZIP"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-notes">Notes (optional)</Label>
                  <Input
                    id="new-notes"
                    placeholder="Internal notes..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button
                  type="submit"
                  disabled={saving || guestNames.every((n) => !n.trim())}
                  className="w-full"
                >
                  {saving ? "Creating..." : "Create RSVP"}
                </Button>
              </fieldset>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
