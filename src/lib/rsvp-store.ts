import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { eq, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { guests, invites, hotelBookings } from "@/db/schema";
import { guestNameKey } from "./guest-name";

type GuestInput = Omit<typeof guests.$inferInsert, "inviteId" | "isPrimary" | "id" | "createdAt" | "updatedAt">;
type HotelInput = Omit<typeof hotelBookings.$inferInsert, "inviteId" | "id" | "createdAt">;

export class SubmissionConflictError extends Error {}

function guestValues(guest: GuestInput, primary: boolean) {
  return [
    guestNameKey(guest.name), primary, guest.attendingFriday ?? null,
    guest.attendingSaturday ?? null, guest.email ?? null, guest.phone ?? null,
    guest.mainCoursePreference ?? null, guest.dietaryRestrictions ?? null,
    guest.plusOneName ?? null,
  ];
}

function hotelValues(hotel?: HotelInput | null) {
  if (!hotel) return null;
  return [hotel.willBook ?? null, hotel.acknowledgedPolicy ?? false,
    hotel.bookingComplete ?? false, hotel.bookingValue ?? null];
}

function sortedRows(rows: ReturnType<typeof guestValues>[]) {
  return rows.map((row) => JSON.stringify(row)).sort();
}

export async function createRsvpGroup({
  id = randomUUID(),
  source,
  guestRows,
  address = null,
  notes = null,
  hotel,
}: {
  id?: string;
  source: "RSVP" | "ADMIN";
  guestRows: GuestInput[];
  address?: string | null;
  notes?: string | null;
  hotel?: HotelInput;
}) {
  if (!guestRows.length) throw new Error("An RSVP needs a guest.");
  const db = getDb();
  const people = guestRows.map((guest, index) => guestValues(guest, index === 0));
  // Name order doesn't change a public party's answers. Use a rolling window
  // driven by the database clock, even when two devices submit out of order.
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([sortedRows(guestRows.map((g) => guestValues(g, false))),
      hotelValues(hotel), address, notes]))
    .digest("hex");
  const recent = sql`code like ${`RSVP-%-${fingerprint}`}
    and created_at >= statement_timestamp()::timestamp - interval '10 minutes'`;
  // A recent match reuses the unique code, aborting the ENTIRE insert batch.
  // The conflicting ID must never be returned to the second device.
  const internalKey = source === "RSVP"
    ? sql`coalesce((select code from invites where ${recent} order by created_at desc limit 1),
        ${`RSVP-${id}-${fingerprint}`})`
    : `ADMIN-${id}`;
  const writes = [
    db.insert(invites).values({ id, internalKey, maxGuests: guestRows.length, address, notes }),
    db.insert(guests).values(
      guestRows.map((guest, index) => ({ ...guest, inviteId: id, isPrimary: index === 0 }))
    ),
  ] as const;

  try {
    // Under READ COMMITTED the next statement sees any earlier lock holder's commit.
    const batch = source === "RSVP" ? [
      db.execute(sql`select pg_advisory_xact_lock(hashtext('public-rsvp'), hashtext(${fingerprint}))`),
      ...writes,
    ] as const : writes;
    if (hotel) await db.batch([...batch, db.insert(hotelBookings).values({ inviteId: id, ...hotel })]);
    else await db.batch(batch);
  } catch (error) {
    // A timeout can happen after commit. Only confirm a retry if the active
    // record still contains every answer. Never overwrite an organizer's edit.
    const existing = await db.query.invites.findMany({
      where: or(eq(invites.id, id), source === "RSVP" ? recent : undefined),
      with: { guests: true, hotelBookings: true },
    }).catch(() => []);
    if (!existing.length) throw error;
    const previous = existing.find((row) => row.id === id);
    if (!previous || previous.deleted || !previous.internalKey.startsWith(`${source}-`)) {
      throw new SubmissionConflictError();
    }
    const saved = previous.guests.map((g) => guestValues(g, g.isPrimary));
    if (previous.address !== address || previous.notes !== notes ||
        previous.maxGuests !== guestRows.length ||
        JSON.stringify(sortedRows(saved)) !== JSON.stringify(sortedRows(people)) ||
        JSON.stringify(hotelValues(previous.hotelBookings)) !== JSON.stringify(hotelValues(hotel))) {
      throw new SubmissionConflictError();
    }
  }
  return id;
}
