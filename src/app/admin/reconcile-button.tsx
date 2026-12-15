"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { reconcileReplies } from "./reconcile-actions";

export function ReconcileButton({ older, newer, revision }: {
  older: string; newer?: string; revision: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [busy, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      setError("");
      try {
        const result = await reconcileReplies({ older, newer, revision, confirm: true });
        if (result.error) setError(result.error);
        else toast.success(newer ? "Older reply archived. You can restore it in Review RSVPs." : "Reply restored.");
      } catch {
        setError("Couldn’t confirm this change. Reload the guest list before trying again.");
      }
    });
  }

  if (!confirming) {
    return (
      <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
        {newer ? "Archive older reply" : "Restore reply"}
      </Button>
    );
  }
  return (
    <div className="space-y-3">
      <p>{newer
        ? "Are these the same people? Only the newer reply will count. The older reply will remain recoverable here."
        : "Return this reply to the guest list? Both replies will count again if the other is still active."}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={() => { setConfirming(false); setError(""); }}>Cancel</Button>
        <Button type="button" disabled={busy} onClick={save}>
          {busy ? "Saving…" : newer ? "Confirm archive" : "Confirm restore"}
        </Button>
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  );
}
