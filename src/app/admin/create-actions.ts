"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { createRsvpGroup } from "@/lib/rsvp-store";

const createSchema = z.object({
  guestNames: z.array(z.string().trim().min(1)).min(1),
  address: z.string().nullable(),
  notes: z.string().nullable(),
});

export async function createRsvp(input: z.infer<typeof createSchema>) {
  await requireAdmin();
  const { guestNames, address, notes } = createSchema.parse(input);
  const id = await createRsvpGroup({
    source: "ADMIN",
    guestRows: guestNames.map((name) => ({ name })),
    address,
    notes,
  });
  return { id };
}
