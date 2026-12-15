"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteAddressSubmission } from "./actions";

export function DeleteSubmissionButton({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function archive() {
    startTransition(async () => {
      try {
        const result = await deleteAddressSubmission(id);
        if (!result.success) {
          setError(result.error ?? "Please refresh the address list.");
          return;
        }
        toast.success("Address archived.");
      } catch {
        setError("Couldn’t confirm the archive. Refresh the list before trying again.");
      }
    });
  }

  if (confirming) {
    return (
      <div className="space-y-2 text-sm">
        <p>Archive {name}’s address?</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => {
              setError("");
              setConfirming(false);
            }}
          >
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={isPending} onClick={archive}>
            {isPending ? "Archiving…" : "Archive"}
          </Button>
        </div>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={`Archive address for ${name}`}
      onClick={() => setConfirming(true)}
    >
      Archive
    </Button>
  );
}
