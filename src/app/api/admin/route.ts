import { NextRequest, NextResponse } from "next/server";
import { and, eq, exists, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { guests, invites } from "@/db/schema";
import { AdminPostRequest, UpdateGuestFields } from "@/lib/api-schemas";
import { credentialsMatch } from "@/lib/admin-credentials";
import { attendanceTotals } from "@/app/admin/attendance";
import { createRsvpGroup, SubmissionConflictError } from "@/lib/rsvp-store";
import { z } from "zod";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

function checkAuth(req: NextRequest): boolean {
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  return credentialsMatch(token, process.env.ADMIN_API_TOKEN);
}

// GET /api/admin?action=list|get|stats
export async function GET(req: NextRequest) {
  if (!checkAuth(req)) return unauthorized();
  try {
    const result = await readAdminData(req);
    result.headers.set("Cache-Control", "private, no-store");
    return result;
  } catch {
    return NextResponse.json({ error: "Could not load RSVPs. Try again." }, { status: 503 });
  }
}

async function readAdminData(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") ?? "list";
  const db = getDb();

  if (action === "list") {
    const all = await db.query.invites.findMany({
      where: eq(invites.deleted, false),
      with: {
        guests: { orderBy: (g, { desc, asc }) => [desc(g.isPrimary), asc(g.createdAt), asc(g.id)] },
        hotelBookings: true,
      },
      orderBy: (invites, { desc }) => [desc(invites.createdAt)],
    });
    const result = all.map((invite) => ({
      id: invite.id,
      maxGuests: invite.maxGuests,
      address: invite.address,
      notes: invite.notes,
      guests: invite.guests.map((guest) => ({
        id: guest.id,
        name: guest.name,
        isPrimary: guest.isPrimary,
        attendingFriday: guest.attendingFriday,
        attendingSaturday: guest.attendingSaturday,
        email: guest.email,
        phone: guest.phone,
        mainCoursePreference: guest.mainCoursePreference,
        dietaryRestrictions: guest.dietaryRestrictions,
        plusOneName: guest.plusOneName,
      })),
      hotel: invite.hotelBookings
        ? {
            willBook: invite.hotelBookings.willBook,
            bookingComplete: invite.hotelBookings.bookingComplete,
            bookingValue: invite.hotelBookings.bookingValue,
          }
        : null,
    }));
    return NextResponse.json({ rsvps: result, count: result.length });
  }

  if (action === "get") {
    const id = searchParams.get("id");
    if (!id || !z.uuid().safeParse(id).success) return badRequest("A valid ?id= is required");

    const invite = await db.query.invites.findFirst({
      where: eq(invites.id, id),
      with: {
        guests: { orderBy: (g, { desc, asc }) => [desc(g.isPrimary), asc(g.createdAt), asc(g.id)] },
        hotelBookings: true,
        events: { orderBy: (events, { desc }) => [desc(events.createdAt)] },
      },
    });
    if (!invite || invite.deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: invite.id,
      maxGuests: invite.maxGuests,
      address: invite.address,
      notes: invite.notes,
      guests: invite.guests.map((guest) => ({
        id: guest.id,
        name: guest.name,
        isPrimary: guest.isPrimary,
        attendingFriday: guest.attendingFriday,
        attendingSaturday: guest.attendingSaturday,
        email: guest.email,
        phone: guest.phone,
        mainCoursePreference: guest.mainCoursePreference,
        dietaryRestrictions: guest.dietaryRestrictions,
        plusOneName: guest.plusOneName,
      })),
      hotel: invite.hotelBookings
        ? {
            willBook: invite.hotelBookings.willBook,
            bookingComplete: invite.hotelBookings.bookingComplete,
            bookingValue: invite.hotelBookings.bookingValue,
          }
        : null,
      events: invite.events.map((event) => ({
        type: event.type,
        ip: event.ip,
        createdAt: event.createdAt.toISOString(),
      })),
    });
  }

  if (action === "stats") {
    const active = await db.query.invites.findMany({
      where: eq(invites.deleted, false),
      with: { guests: true, hotelBookings: true },
    });
    const allGuests = active.flatMap((invite) => invite.guests);
    return NextResponse.json({
      rsvps: active.length,
      ...attendanceTotals(allGuests),
      hotelBooking: active.filter(
        (invite) => invite.hotelBookings?.willBook === true
      ).length,
      hotelComplete: active.filter(
        (invite) => invite.hotelBookings?.bookingComplete === true
      ).length,
    });
  }

  return badRequest("Unknown action. Use ?action=list, ?action=get&id=ID, or ?action=stats");
}

// POST /api/admin
// Body: { action: "create" | "update_rsvp" | "update_guest" | "update_hotel" | "delete", ... }
export async function POST(req: NextRequest) {
  if (!checkAuth(req)) return unauthorized();

  const parsed = AdminPostRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const { path, message } = parsed.error.issues[0];
    return badRequest([path.join("."), message].filter(Boolean).join(": "));
  }
  try {
    return await writeAdminData(parsed.data);
  } catch (error) {
    if (error instanceof SubmissionConflictError) {
      return conflict("Submission ID already used. Check the existing RSVP before retrying.");
    }
    return NextResponse.json(
      { error: "Could not confirm the change. Check the RSVP before retrying." },
      { status: 503 }
    );
  }
}

async function writeAdminData(body: z.infer<typeof AdminPostRequest>) {
  const db = getDb();

  switch (body.action) {
    case "create": {
      const guestRows = body.guestNames.map((name) => ({ name }));
      const id = await createRsvpGroup({
        id: body.submissionId,
        source: "ADMIN",
        guestRows,
        address: body.address || null,
        notes: body.notes || null,
      });
      return NextResponse.json({
        success: true,
        id,
        rsvpUrl: "https://makeemilyaragsdale.com/rsvp",
      });
    }

    case "update_rsvp": {
      const { id, maxGuests, address, notes } = body;
      if (maxGuests === undefined && address === undefined && notes === undefined) {
        return badRequest("No fields to update");
      }
      const [updated] = await db.update(invites).set({
        maxGuests,
        address: address === undefined ? undefined : address || null,
        notes: notes === undefined ? undefined : notes || null,
      }).where(and(
        eq(invites.id, id),
        eq(invites.deleted, false),
        maxGuests === undefined ? undefined :
          sql`${maxGuests} >= (select count(*) from guests where invite_id = ${invites.id})`
      ))
        .returning({ id: invites.id });
      if (!updated && maxGuests !== undefined) {
        const current = await db.query.invites.findFirst({
          where: and(eq(invites.id, id), eq(invites.deleted, false)),
          columns: { id: true },
        });
        if (current) return conflict("Max guests cannot be lower than the number of guests on this RSVP.");
      }
      if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, id });
    }

    case "update_guest": {
      const { guestId, inviteId, guestName } = body;
      const fields = UpdateGuestFields.parse(body);
      const guest = guestId
        ? await db.query.guests.findFirst({
            where: eq(guests.id, guestId),
            with: { invite: { columns: { deleted: true } } },
          })
        : undefined;
      const group = !guestId && inviteId && guestName
        ? await db.query.invites.findFirst({
            where: and(eq(invites.id, inviteId), eq(invites.deleted, false)),
            with: { guests: true },
          })
        : undefined;
      const matches = group?.guests.filter((row) => row.name.trim().toLowerCase() === guestName?.toLowerCase());
      if (matches && matches.length > 1) return conflict("Several guests match this name. Use guestId.");
      const activeGuest = guest?.invite.deleted === false ? guest : matches?.[0];
      if (!activeGuest) return badRequest("Guest not found");
      if (inviteId && inviteId !== activeGuest.inviteId) return badRequest("Guest does not belong to this RSVP.");
      if (guestName && guestName.toLowerCase() !== activeGuest.name.trim().toLowerCase()) {
        return conflict("Guest name changed. Reload the RSVP and try again.");
      }
      if (!Object.keys(fields).length) return badRequest("No fields to update");
      const nullable = (value?: string | null) => value === undefined ? undefined : value || null;
      const updateGuest = db.update(guests).set({
        ...fields,
        name: fields.name?.trim(),
        email: nullable(fields.email),
        phone: nullable(fields.phone),
        mainCoursePreference: nullable(fields.mainCoursePreference),
        dietaryRestrictions: nullable(fields.dietaryRestrictions),
        plusOneName: nullable(fields.plusOneName),
        updatedAt: new Date(),
      }).where(and(
        eq(guests.id, activeGuest.id),
        eq(guests.inviteId, activeGuest.inviteId),
        eq(guests.name, activeGuest.name),
        exists(db.select({ id: invites.id }).from(invites)
          .where(and(eq(invites.id, activeGuest.inviteId), eq(invites.deleted, false)))),
        fields.name === undefined || fields.name === activeGuest.name ? undefined :
          sql`not exists (
            select 1 from guests other where other.invite_id = ${activeGuest.inviteId}
            and other.id <> ${activeGuest.id}
            and lower(regexp_replace(trim(other.name), '[[:space:]]+', ' ', 'g')) =
                lower(regexp_replace(${fields.name}, '[[:space:]]+', ' ', 'g'))
          )`
      )).returning({ id: guests.id });
      // Serialize guest renames with other edits to the same RSVP so two
      // concurrent requests cannot both claim the same name.
      const [, updated] = await db.batch([
        db.select({ id: invites.id }).from(invites)
          .where(eq(invites.id, activeGuest.inviteId)).for("update"),
        updateGuest,
      ]);
      if (!updated.length) return conflict("Check for duplicate names or changes to this RSVP, then try again.");
      return NextResponse.json({ success: true, guestId: activeGuest.id });
    }

    case "update_hotel": {
      const { id, willBook, bookingComplete, bookingValue } = body;
      if (willBook === undefined && bookingComplete === undefined && bookingValue === undefined) {
        return badRequest("No fields to update");
      }
      const result = await db.execute(sql`
        INSERT INTO hotel_bookings (invite_id, will_book, booking_complete, booking_value)
        SELECT id, ${willBook ?? null}::boolean, ${bookingComplete ?? false}::boolean,
               ${bookingValue || null}::numeric
        FROM invites WHERE id = ${id} AND NOT deleted FOR UPDATE
        ON CONFLICT (invite_id) DO UPDATE SET
          will_book = ${willBook === undefined ? sql`hotel_bookings.will_book` : sql`excluded.will_book`},
          booking_complete = ${bookingComplete === undefined ? sql`hotel_bookings.booking_complete` : sql`excluded.booking_complete`},
          booking_value = ${bookingValue === undefined ? sql`hotel_bookings.booking_value` : sql`excluded.booking_value`}
        RETURNING invite_id
      `);
      if (!result.rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, id });
    }

    case "delete": {
      const { id } = body;
      const [updated] = await db.update(invites).set({ deleted: true })
        .where(eq(invites.id, id)).returning({ id: invites.id });
      if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
      return NextResponse.json({ success: true, id, deleted: true });
    }
  }
}
