import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { guests, invites } from "@/db/schema";
import { AdminPostRequest, UpdateGuestFields } from "@/lib/api-schemas";
import { credentialsMatch } from "@/lib/admin-credentials";
import { EMAIL_REGEX } from "@/lib/constants";
import { createRsvpGroup, upsertHotelBooking } from "@/lib/rsvp-store";
import { z } from "zod";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function checkAuth(req: NextRequest): boolean {
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
  return credentialsMatch(token, process.env.ADMIN_API_TOKEN);
}

// GET /api/admin?action=list|get|stats
export async function GET(req: NextRequest) {
  if (!checkAuth(req)) return unauthorized();

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") ?? "list";
  const db = getDb();

  if (action === "list") {
    const all = await db.query.invites.findMany({
      where: eq(invites.deleted, false),
      with: { guests: true, hotelBookings: true },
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
        guests: true,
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
      guests: allGuests.length,
      attendingFriday: allGuests.filter((guest) => guest.attendingFriday === true)
        .length,
      attendingSaturday: allGuests.filter(
        (guest) => guest.attendingSaturday === true
      ).length,
      attending: allGuests.filter(
        (guest) => guest.attendingFriday || guest.attendingSaturday
      ).length,
      declined: allGuests.filter(
        (guest) =>
          guest.attendingFriday === false && guest.attendingSaturday === false
      ).length,
      pending: allGuests.filter(
        (guest) =>
          guest.attendingFriday === null && guest.attendingSaturday === null
      ).length,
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
  if (!parsed.success) return badRequest("Invalid admin request");
  const body = parsed.data;
  const db = getDb();

  switch (body.action) {
    case "create": {
      const guestRows = body.guestNames.map((name) => ({ name: name.trim() }))
        .filter((guest) => guest.name);
      if (!guestRows.length) return badRequest("All guest names are empty");
      const id = await createRsvpGroup({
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
      }).where(and(eq(invites.id, id), eq(invites.deleted, false)))
        .returning({ id: invites.id });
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
      const activeGuest = guest?.invite.deleted === false ? guest
        : group?.guests.find((row) => row.name.toLowerCase() === guestName?.toLowerCase());
      if (!activeGuest) return badRequest("Guest not found");
      if (!Object.keys(fields).length) return badRequest("No fields to update");
      if (fields.name !== undefined && !fields.name.trim()) {
        return badRequest("Guest name cannot be empty");
      }
      if (fields.email && !EMAIL_REGEX.test(fields.email)) {
        return badRequest("Invalid email format");
      }
      const nullable = (value?: string | null) => value === undefined ? undefined : value || null;
      await db.update(guests).set({
        ...fields,
        name: fields.name?.trim(),
        email: nullable(fields.email),
        phone: nullable(fields.phone),
        mainCoursePreference: nullable(fields.mainCoursePreference),
        dietaryRestrictions: nullable(fields.dietaryRestrictions),
        plusOneName: nullable(fields.plusOneName),
        updatedAt: new Date(),
      }).where(eq(guests.id, activeGuest.id));
      return NextResponse.json({ success: true, guestId: activeGuest.id });
    }

    case "update_hotel": {
      const { id, willBook, bookingComplete, bookingValue } = body;
      if (willBook === undefined && bookingComplete === undefined && bookingValue === undefined) {
        return badRequest("No fields to update");
      }
      const invite = await db.query.invites.findFirst({
        where: and(eq(invites.id, id), eq(invites.deleted, false)),
        columns: { id: true },
      });
      if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
      await upsertHotelBooking(id, {
        willBook,
        bookingComplete,
        bookingValue: bookingValue === undefined ? undefined : bookingValue || null,
      });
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
