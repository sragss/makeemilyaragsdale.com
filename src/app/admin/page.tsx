import Link from "next/link";
import { getDb } from "@/db";
import { addressSubmissions, followUps, invites } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { Separator } from "@/components/ui/separator";
import { buildAwaitingRows } from "./household-review";
import { getReconciliation } from "./reconciliation";
import { formatDisplayName } from "@/lib/format-name";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { LoginForm } from "./login-form";
import { CreateRsvpForm } from "./create-rsvp";
import { DuplicateReview } from "./duplicate-review";
import { attendanceTotals } from "./attendance";
import { AdminViews } from "./admin-views";
import { AgentPrompt } from "./agent-prompt";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();

  if (!authed) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24">
        <div className="space-y-6 text-center">
          <h1 className="font-serif text-3xl font-light">Admin</h1>
          <LoginForm />
        </div>
      </main>
    );
  }

  const db = getDb();

  const [allInvites, addresses, followUpRows, review] = await Promise.all([
    db.query.invites.findMany({
      where: eq(invites.deleted, false),
      with: {
        guests: { orderBy: (g, { desc, asc }) => [desc(g.isPrimary), asc(g.createdAt), asc(g.id)] },
        hotelBookings: true,
      },
      orderBy: (invites, { desc }) => [desc(invites.createdAt)],
    }),
    db.select().from(addressSubmissions).orderBy(desc(addressSubmissions.createdAt)),
    db.select().from(followUps).orderBy(asc(followUps.resolved), desc(followUps.createdAt)),
    getReconciliation(),
  ]);
  const addressCount = addresses.length;

  const totalGuests = allInvites.flatMap((i) => i.guests);
  const totals = attendanceTotals(totalGuests);
  const awaiting = buildAwaitingRows(addresses, totalGuests);
  const hotelYes = allInvites.filter(
    (i) => i.hotelBookings?.willBook === true
  );

  // Where we stand on numbers: everyone who has said yes, plus the households
  // flagged as expected who have not replied yet.
  const attendingCount = totals.attending;
  const expectedCount = awaiting
    .filter((row) => !row.reviewReason && row.status === "yes")
    .reduce((n, row) => n + row.people, 0);
  const projectedCount = attendingCount + expectedCount;

  const tableData = allInvites.map((inv) => ({
    id: inv.id,
    guests: inv.guests.map((g) => ({
      id: g.id,
      name: formatDisplayName(g.name),
      attendingFriday: g.attendingFriday,
      attendingSaturday: g.attendingSaturday,
      email: g.email,
      phone: g.phone,
      mainCoursePreference: g.mainCoursePreference,
      dietaryRestrictions: g.dietaryRestrictions,
      plusOneName: g.plusOneName ? formatDisplayName(g.plusOneName) : null,
    })),
    hotelBooking: inv.hotelBookings
      ? {
          willBook: inv.hotelBookings.willBook,
          bookingComplete: inv.hotelBookings.bookingComplete,
        }
      : null,
  }));

  return (
    <main className="flex flex-1 flex-col items-center px-6 py-16">
      <div className="max-w-5xl w-full space-y-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif text-3xl font-light">Admin</h1>
          <Link href="/admin/communications" className="text-sm underline">Communications</Link>
          <Link href="/admin/travel" className="text-sm underline">Travel plans</Link>
          <Link
            href="/admin/addresses"
            className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors"
          >
            Addresses ({addressCount})
          </Link>
        </div>

        <div className="rounded-lg border border-input bg-muted/30 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Projected headcount
          </p>
          <p className="mt-1 text-4xl font-light leading-none">
            {projectedCount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {attendingCount} confirmed
            <span className="mx-1.5 text-muted-foreground/50">·</span>
            {expectedCount} expected
          </p>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 text-center">
          <Stat label="Saturday" value={totals.attendingSaturday} />
          <Stat label="Friday" value={totals.attendingFriday} />
          <Stat label="Declined RSVPs" value={totals.declined} />
          <Stat label="Pending" value={totals.pending} />
          <Stat label="Hotel" value={hotelYes.length} />
          <Stat label="Groups" value={allInvites.length} />
        </div>

        <Separator />

        <DuplicateReview groups={allInvites} review={review} />
        <CreateRsvpForm groups={tableData} />

        <AdminViews
          invites={tableData}
          awaiting={awaiting}
          followUps={followUpRows.map((f) => ({
            id: f.id,
            name: f.name,
            note: f.note,
            resolved: f.resolved,
          }))}
        />
        <AgentPrompt />
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <p className="text-2xl font-light">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
