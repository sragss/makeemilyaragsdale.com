import Link from "next/link";
import { getDb } from "@/db";
import { invites } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { Separator } from "@/components/ui/separator";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { notFound, redirect } from "next/navigation";
import { rsvpRevision, splitHistoryAvailable } from "./revision";
import { canSplitDecline } from "./split";
import { EditForm } from "./edit-form";
import { EventLog } from "./event-log";
import { DeleteButton } from "./delete-button";

export const dynamic = "force-dynamic";

export default async function AdminRsvpDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authed = await isAdminAuthenticated();
  if (!authed) redirect("/admin");

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const db = getDb();

  const invite = await db.query.invites.findFirst({
    where: eq(invites.id, id),
    extras: {
      revision: rsvpRevision.as("revision"),
      historyReady: splitHistoryAvailable.as("history_ready"),
    },
    with: {
      guests: { orderBy: (g, { desc, asc }) => [desc(g.isPrimary), asc(g.createdAt), asc(g.id)] },
      hotelBookings: true,
      events: {
        orderBy: (events, { desc }) => [desc(events.createdAt)],
      },
    },
  });

  if (!invite || invite.deleted) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24">
        <p className="text-muted-foreground">
          RSVP not found.
        </p>
      </main>
    );
  }

  const guestNames = invite.guests.map((guest) => guest.name).join(" & ");

  const data = {
    id: invite.id,
    revision: invite.revision,
    maxGuests: invite.maxGuests,
    notes: invite.notes,
    address: invite.address,
    guests: invite.guests.map((g) => ({
      id: g.id,
      name: g.name,
      attendingFriday: g.attendingFriday,
      attendingSaturday: g.attendingSaturday,
      email: g.email,
      phone: g.phone,
      mainCoursePreference: g.mainCoursePreference,
      dietaryRestrictions: g.dietaryRestrictions,
      plusOneName: g.plusOneName,
    })),
    hotelBooking: invite.hotelBookings
      ? {
          willBook: invite.hotelBookings.willBook,
          acknowledgedPolicy: invite.hotelBookings.acknowledgedPolicy,
          bookingComplete: invite.hotelBookings.bookingComplete,
          bookingValue: invite.hotelBookings.bookingValue,
        }
      : null,
  };

  const events = invite.events.map((e) => ({
    id: e.id,
    type: e.type,
    ip: e.ip,
    userAgent: e.userAgent,
    createdAt: e.createdAt.toISOString(),
  }));

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-16">
      <div className="max-w-2xl w-full space-y-8">
        <div className="flex items-baseline justify-between">
          <div className="space-y-1">
            <Link
              href="/admin"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              &larr; Back
            </Link>
            <h1 className="font-serif text-3xl font-light">
              {guestNames || "RSVP"}
            </h1>
          </div>
          <a
            href="/rsvp"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
          >
            View RSVP form
          </a>
        </div>

        <Separator />

        <EditForm
          key={invite.guests.map((guest) => guest.id).join(",")}
          invite={data}
          canSplit={invite.historyReady && canSplitDecline(invite.guests)}
        />

        <Separator />

        <EventLog events={events} />

        <Separator />

        <DeleteButton inviteId={invite.id} label={guestNames || "this RSVP"} />
      </div>
    </main>
  );
}
