import Link from "next/link";
import { ReconcileButton } from "./reconcile-button";
import type { Reconciliation } from "./reconciliation";
import { attendanceTotals } from "./attendance";
import type { guests, invites, hotelBookings } from "@/db/schema";
import { guestNameKey, isCombinedName } from "@/lib/guest-name";
import { MAIN_COURSES } from "@/lib/constants";
import { formatDisplayName } from "@/lib/format-name";

type Group = Pick<typeof invites.$inferSelect, "id" | "createdAt"> & {
  guests: (typeof guests.$inferSelect)[];
  hotelBookings: typeof hotelBookings.$inferSelect | null;
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "America/New_York",
});

function replyLabel(value: boolean | null) {
  if (value === null) return "pending";
  return value ? "yes" : "no";
}

function ReplyCard({ group, label }: { group: Group; label: string }) {
  const hotel = group.hotelBookings;
  return (
    <section className="min-w-0 space-y-2 rounded-md border bg-background p-3 wrap-anywhere">
      <Link href={`/admin/rsvp/${group.id}`} className="inline-block font-medium underline underline-offset-4">
        {label} · {dateFormat.format(group.createdAt)}
      </Link>
      {group.guests.map((guest) => (
        <div key={guest.id}>
          <p>{formatDisplayName(guest.name)}</p>
          <p className="text-xs text-muted-foreground">
            Fri {replyLabel(guest.attendingFriday)} · Sat {replyLabel(guest.attendingSaturday)}
            {guest.mainCoursePreference && ` · ${guest.mainCoursePreference}`}
          </p>
          {guest.dietaryRestrictions && <p className="whitespace-pre-wrap text-xs">Diet · {guest.dietaryRestrictions}</p>}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Hotel · {hotel?.bookingComplete ? "booked" : replyLabel(hotel?.willBook ?? null)}</p>
    </section>
  );
}

export function DuplicateReview({ groups, review }: { groups: Group[]; review: Reconciliation }) {
  const byName = new Map<string, Set<Group>>();
  const incomplete: { group: Group; reason: string }[] = [];
  for (const group of groups) {
    if (!group.guests.length) incomplete.push({ group, reason: "No guests" });
    for (const guest of group.guests) {
      const key = guestNameKey(guest.name);
      if (!byName.has(key)) byName.set(key, new Set());
      if (byName.get(key)!.has(group)) {
        incomplete.push({ group, reason: `${formatDisplayName(guest.name)} · repeated within group` });
      }
      byName.get(key)!.add(group);
      const name = formatDisplayName(guest.name);
      if (isCombinedName(name)) incomplete.push({ group, reason: `${name} · shared name field` });
      if (guest.attendingSaturday) {
        const meal = guest.mainCoursePreference?.trim();
        if (!meal) {
          incomplete.push({ group, reason: `${name} · missing meal` });
        } else if (!MAIN_COURSES.some((option) => option.toLowerCase() === meal.toLowerCase())) {
          incomplete.push({ group, reason: `${name} · ${meal} is off the current menu` });
        }
      }
      if ((guest.attendingFriday === null) !== (guest.attendingSaturday === null)) {
        incomplete.push({ group, reason: `${name} · ${guest.attendingFriday === null ? "Friday" : "Saturday"} unanswered` });
      }
    }
  }
  const repeated = new Set(
    [...byName.values()].filter((matches) => matches.size > 1).flatMap((matches) => [...matches])
  );
  if (!repeated.size && !incomplete.length && !review.archived.length && !review.pairs.length) return null;
  const byId = new Map(groups.map((group) => [group.id, group]));
  const compared = new Set<string>();
  const exact = review.pairs.flatMap((pair) => {
    const older = byId.get(pair.older);
    const newer = byId.get(pair.newer);
    if (!older || !newer) return [];
    compared.add(older.id);
    compared.add(newer.id);
    return [{ pair, older, newer, totals: attendanceTotals(older.guests) }];
  });
  const other = [...repeated].filter((group) => !compared.has(group.id));

  return (
    <details className="group rounded-lg border border-input text-sm">
      <summary className="cursor-pointer px-4 py-3 font-medium">
        Review RSVPs
        {repeated.size > 0 && ` · ${repeated.size} groups with repeated names`}
        {incomplete.length > 0 && ` · ${incomplete.length} ${incomplete.length === 1 ? "detail" : "details"} to check`}
        {review.archived.length > 0 && ` · ${review.archived.length} archived`}
      </summary>
      <div className="space-y-5 border-t p-4">
        {repeated.size > 0 && (
          <p className="text-muted-foreground">
            Totals include every active reply. Check that the names refer to the same people.
            {!review.enabled && " Install the database safeguards to enable verified comparisons and undo."}
          </p>
        )}
        {exact.map(({ pair, older, newer, totals }) => (
          <section key={pair.older + pair.newer + pair.revision} className="space-y-3 rounded-lg bg-muted/50 p-3">
            <h3 className="font-medium">All saved answers match</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReplyCard group={older} label="Older reply" />
              <ReplyCard group={newer} label="Keep" />
            </div>
            <p>Archiving removes {totals.attendingFriday} from Friday and {totals.attendingSaturday} from Saturday.</p>
            <ReconcileButton {...pair} />
          </section>
        ))}
        {other.length > 0 && (
          <section className="space-y-2">
            <h3 className="font-medium">Compare these groups manually</h3>
            <p className="text-muted-foreground">At least one detail needs checking. Open each reply to see the full record.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {other.map((group) => <ReplyCard key={group.id} group={group} label="Open" />)}
            </div>
          </section>
        )}
        {incomplete.length > 0 && (
          <section>
            <h3 className="font-medium">Guest details to check</h3>
            <ul className="mt-1 divide-y">
              {incomplete.map(({ group, reason }, index) => (
                <li key={index}>
                  <Link href={`/admin/rsvp/${group.id}`} className="block py-2 underline underline-offset-4 wrap-anywhere">
                    {reason} · {dateFormat.format(group.createdAt)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {review.archived.length > 0 && (
          <section>
            <h3 className="font-medium">Archived duplicates</h3>
            {review.archived.map(({ names, older, revision }) => (
              <div key={older + revision} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="wrap-anywhere">{names}</span>
                <ReconcileButton older={older} revision={revision} />
              </div>
            ))}
          </section>
        )}
      </div>
    </details>
  );
}
