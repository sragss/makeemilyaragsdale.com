"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24">
      <h1 className="font-serif text-3xl">Couldn’t load the admin page</h1>
      <p role="alert" className="max-w-sm text-center text-sm text-muted-foreground">
        If you were saving a change, check the record after reloading before you submit it again.
      </p>
      <Button type="button" onClick={() => retry()}>Try again</Button>
    </main>
  );
}
