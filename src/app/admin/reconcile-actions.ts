"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/db";

const requestSchema = z.object({
  older: z.uuid(),
  newer: z.uuid().optional(),
  revision: z.string().regex(/^[0-9a-f]{32}$/),
  confirm: z.literal(true),
}).refine((value) => value.older !== value.newer);

export async function reconcileReplies(input: unknown) {
  await requireAdmin();
  const request = requestSchema.safeParse(input);
  if (!request.success) return { error: "Check the selected replies and confirm the change." };
  const { older, newer, revision } = request.data;
  try {
    // These functions recheck the actual answers or archive token under lock.
    const db = getDb();
    const [, result] = await db.batch([
      db.execute(sql`set local lock_timeout = '5s'`),
      db.execute(newer
        ? sql`select * from wedding_history.archive_rsvp(${older}::uuid, ${newer}::uuid, ${revision})`
        : sql`select * from wedding_history.restore_rsvp(${older}::uuid, ${revision})`),
    ]);
    if (result.rows.length !== 1) return { error: "This review changed. Reload and compare the current replies." };
    revalidatePath("/admin");
    revalidatePath(`/admin/rsvp/${older}`);
    return { success: true };
  } catch {
    return { error: "Couldn’t confirm the change. Reload the guest list before trying again." };
  }
}
