import "server-only";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { guests, hotelBookings, invites } from "@/db/schema";

type GuestInput = Omit<typeof guests.$inferInsert, "inviteId" | "isPrimary">;
type HotelInput = Omit<typeof hotelBookings.$inferInsert, "inviteId" | "id" | "createdAt">;

export async function createRsvpGroup({
  id = randomUUID(),
  source,
  guestRows,
  address,
  notes,
  hotel,
}: {
  id?: string;
  source: "RSVP" | "ADMIN";
  guestRows: GuestInput[];
  address?: string | null;
  notes?: string | null;
  hotel?: HotelInput;
}) {
  const db = getDb();
  const internalKey = `${source}-${id}`;
  const writes = [
    db.insert(invites).values({ id, internalKey, maxGuests: guestRows.length, address, notes }),
    db.insert(guests).values(
      guestRows.map((guest, index) => ({ ...guest, inviteId: id, isPrimary: index === 0 }))
    ),
  ] as const;

  try {
    await db.batch(hotel
      ? [...writes, db.insert(hotelBookings).values({ inviteId: id, ...hotel })]
      : writes);
  } catch (error) {
    // A committed submission may be retried after the client loses its response.
    if (source !== "RSVP") throw error;
    const existing = await db.query.invites.findFirst({
      columns: { internalKey: true },
      where: eq(invites.id, id),
    }).catch(() => undefined);
    if (existing?.internalKey !== internalKey) throw error;
  }

  return id;
}

export function upsertHotelBooking(inviteId: string, data: HotelInput) {
  return getDb().insert(hotelBookings)
    .values({ inviteId, ...data })
    .onConflictDoUpdate({ target: hotelBookings.inviteId, set: data });
}
