"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { guests, invites } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-session";
import { rsvpRevision, splitHistoryAvailable } from "./revision";
import { canSplitDecline, splitRequest } from "./split";

export async function splitDecline(input: unknown) {
  await requireAdmin();
  const parsed = splitRequest.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, names, revision } = parsed.data;
  const db = getDb();
  const stale = { error: "This RSVP changed. Reload the page and review the current guests." };
  const group = await db.query.invites.findFirst({
    where: and(eq(invites.id, id), eq(invites.deleted, false)),
    extras: {
      revision: rsvpRevision.as("revision"),
      historyReady: splitHistoryAvailable.as("history_ready"),
    },
    with: { guests: true },
  });
  if (!group || revision !== group.revision || !canSplitDecline(group.guests)) return stale;
  if (!group.historyReady) return { error: "Split history is unavailable. Try again after the database upgrade." };

  // Recheck the complete snapshot after acquiring the locks. Every write
  // depends on that check, including the permanent record of the old name.
  const original = group.guests[0];
  const [, , result] = await db.batch([
    db.select({ id: invites.id }).from(invites).where(eq(invites.id, id)).for("update"),
    db.select({ id: guests.id }).from(guests).where(eq(guests.inviteId, id)).for("update"),
    db.execute(sql`
      WITH matched AS (
        UPDATE invites SET max_guests = greatest(max_guests, 2)
        WHERE id = ${id} AND NOT deleted AND ${rsvpRevision} = ${revision}
        RETURNING id
      ), renamed AS (
        UPDATE guests SET name = ${names[0]}, updated_at = now()
        FROM matched WHERE guests.invite_id = matched.id AND guests.id = ${original.id}
        RETURNING guests.id, guests.invite_id
      ), added AS (
        INSERT INTO guests (invite_id, name, is_primary, attending_friday, attending_saturday)
        SELECT invite_id, ${names[1]}, false, false, false FROM renamed
        RETURNING id, invite_id
      ), logged AS (
        INSERT INTO wedding_history.rsvp_splits
          (second_guest_id, invite_id, primary_guest_id, original_name, original_capacity, primary_name, second_name)
        SELECT added.id, added.invite_id, renamed.id, ${original.name}, ${group.maxGuests}, ${names[0]}, ${names[1]}
        FROM added JOIN renamed USING (invite_id)
      )
      SELECT id FROM added
    `),
  ]);
  if (!result.rows.length) return stale;
  revalidatePath("/admin");
  revalidatePath(`/admin/rsvp/${id}`);
  return { success: true };
}
