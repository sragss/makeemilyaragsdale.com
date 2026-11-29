"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { invites, guests } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-session";
import { GuestSchema, HotelBookingSchema } from "@/lib/api-schemas";
import { upsertHotelBooking } from "@/lib/rsvp-store";

const saveSchema = z.object({
  id: z.uuid(),
  invite: z.object({
    maxGuests: z.int().min(1).max(2147483647),
    notes: z.string().nullable(),
    address: z.string().nullable(),
  }),
  guestRows: z.array(GuestSchema.omit({ isPrimary: true })),
  hotel: HotelBookingSchema,
});

export async function saveRsvp(input: z.infer<typeof saveSchema>) {
  await requireAdmin();
  const { id, invite, guestRows, hotel } = saveSchema.parse(input);
  const db = getDb();
  const group = await db.query.invites.findFirst({
    where: and(eq(invites.id, id), eq(invites.deleted, false)),
    columns: { id: true },
    with: { guests: { columns: { id: true } } },
  });
  if (!group || guestRows.some((guest) => !group.guests.some((row) => row.id === guest.id))) {
    throw new Error("RSVP not found");
  }

  const updatedAt = new Date();
  await db.batch([
    db.update(invites).set(invite).where(eq(invites.id, id)),
    ...guestRows.map(({ id: guestId, ...guest }) =>
      db.update(guests).set({ ...guest, updatedAt })
        .where(and(eq(guests.id, guestId), eq(guests.inviteId, id)))
    ),
    upsertHotelBooking(id, hotel),
  ]);
  revalidatePath("/admin");
  revalidatePath(`/admin/rsvp/${id}`);
  return { success: true };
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
