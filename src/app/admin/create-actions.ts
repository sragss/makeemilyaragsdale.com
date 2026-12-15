"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-session";
import { createRsvpGroup, SubmissionConflictError } from "@/lib/rsvp-store";
import { CreateRsvpRequest } from "@/lib/api-schemas";

const createSchema = z.object({
  guestNames: CreateRsvpRequest.shape.guestNames,
  submissionId: z.uuidv4(),
  address: z.string().nullable(),
  notes: z.string().nullable(),
});

export async function createRsvp(input: z.infer<typeof createSchema>) {
  await requireAdmin();
  const result = createSchema.safeParse(input);
  if (!result.success) return { error: result.error.issues[0].message };
  const { guestNames, address, notes, submissionId } = result.data;
  try {
    await createRsvpGroup({
      id: submissionId,
      source: "ADMIN",
      guestRows: guestNames.map((name) => ({ name })),
      address,
      notes,
    });
  } catch (error) {
    if (error instanceof SubmissionConflictError) {
      return { error: "This RSVP has already been edited or removed. Check the guest list before creating another." };
    }
    throw error;
  }
  revalidatePath("/admin");
  return { id: submissionId };
}
