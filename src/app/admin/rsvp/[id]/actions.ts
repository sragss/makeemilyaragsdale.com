"use server";

import { and, eq, inArray, sql, type WithSubquery } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { invites, guests } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-session";
import { BookingValue, GuestEmail, GuestNames, GuestSchema, HotelBookingSchema } from "@/lib/api-schemas";
import { rsvpRevision } from "./revision";

const saveSchema = z.object({
  id: z.uuid(),
  revision: z.string().length(32),
  invite: z.object({
    maxGuests: z.int().min(1).max(2147483647),
    notes: z.string().nullable(),
    address: z.string().nullable(),
  }),
  guestRows: z.array(GuestSchema.omit({ isPrimary: true }).extend({
    name: z.string().trim(),
    email: GuestEmail,
  })).min(1).max(100),
  hotel: HotelBookingSchema.extend({ bookingValue: BookingValue }).nullable(),
});

export async function saveRsvp(input: z.infer<typeof saveSchema>) {
  await requireAdmin();
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, invite, guestRows, hotel, revision } = parsed.data;
  const names = GuestNames.safeParse(guestRows.map((g) => g.name));
  if (!names.success) return { error: names.error.issues[0].message };
  if (invite.maxGuests < guestRows.length) {
    return { error: "Max guests cannot be lower than the number of guests on this RSVP." };
  }
  const guestIds = guestRows.map((g) => g.id);
  if (new Set(guestIds).size !== guestIds.length) return { error: "Check for duplicate guests." };
  const db = getDb();
  const members = db.select({ count: sql`count(*)` }).from(guests)
    .where(and(eq(guests.inviteId, id), inArray(guests.id, guestIds)));
  const saved = db.$with("saved").as(
    db.update(invites).set(invite).where(and(
      eq(invites.id, id), eq(invites.deleted, false),
      eq(rsvpRevision, revision),
      sql`(${members}) = ${guestIds.length}`,
      sql`(select count(*) from guests where invite_id = ${invites.id}) = ${guestIds.length}`
    )).returning({ id: invites.id })
  );
  // Gate every child update on the same successful compare-and-swap. A stale
  // browser tab or a deleted group cannot save even part of its changes.
  const updates: WithSubquery[] = guestRows.map(({ id: guestId, ...guest }, index) =>
    db.$with(`guest_${index}`).as(
      db.update(guests).set({ ...guest, updatedAt: new Date() })
        .where(and(eq(guests.id, guestId), inArray(guests.inviteId, db.select().from(saved))))
        .returning({ id: guests.id })
    )
  );
  if (hotel) {
    updates.push(db.$with("booking", {}).as(sql`
      INSERT INTO hotel_bookings (invite_id, will_book, booking_complete, booking_value)
      SELECT id, ${hotel.willBook}::boolean, ${hotel.bookingComplete}::boolean,
             ${hotel.bookingValue || null}::numeric FROM saved
      ON CONFLICT (invite_id) DO UPDATE SET
        will_book = excluded.will_book,
        booking_complete = excluded.booking_complete,
        booking_value = excluded.booking_value
      RETURNING id
    `));
  }
  const [, changed, current] = await db.batch([
    db.select({ id: invites.id }).from(invites).where(eq(invites.id, id)).for("update"),
    db.with(saved, ...updates).select().from(saved),
    db.select({ revision: rsvpRevision }).from(invites).where(eq(invites.id, id)),
  ]);
  if (!changed.length) {
    return { error: "This RSVP changed while you were editing. Copy your changes, reload the page, and try again." };
  }
  revalidatePath("/admin");
  revalidatePath(`/admin/rsvp/${id}`);
  return { revision: current[0].revision };
}

export async function deleteRsvp(inviteId: string) {
  await requireAdmin();
  const db = getDb();
  await db
    .update(invites)
    .set({ deleted: true })
    .where(eq(invites.id, z.uuid().parse(inviteId)));
  revalidatePath("/admin");
  return { success: true };
}
