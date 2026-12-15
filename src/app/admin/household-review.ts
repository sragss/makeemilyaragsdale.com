import type { addressSubmissions, guests } from "@/db/schema";
import { formatDisplayName } from "../../lib/format-name";
import {
  householdMembers,
  personMatches,
  possiblePersonMatch,
  samePersonName,
} from "../../lib/guest-matching";
import type { AwaitingRow } from "./awaiting-table";

type Address = typeof addressSubmissions.$inferSelect;
type Guest = Pick<typeof guests.$inferSelect, "name" | "inviteId">;

function formatAddress(row: Address) {
  const region = [row.region, row.postalCode].filter(Boolean).join(" ");
  const city = [row.city, region].filter(Boolean).join(", ");
  return [row.addressLine1, row.addressLine2, city, row.country].filter(Boolean).join("\n");
}

/** Pending guests already have an RSVP row, so include them in the comparison.
 * Reserve unique full names across all labels before considering known nicknames.
 * In either direction, multiple candidates require a person to check the match.
 */
export function buildAwaitingRows(addresses: Address[], activeGuests: Guest[]): AwaitingRow[] {
  const households = addresses.map((row) => ({ row, members: householdMembers(row.name) }));
  const labels = households.flatMap(({ members }) => members);
  const guests = activeGuests.flatMap((guest) =>
    householdMembers(guest.name).map(({ person }) => ({ person, guest }))
  );
  const remaining = new Set(labels);
  const available = new Set(guests);
  for (const matches of [samePersonName, personMatches]) {
    const candidates = [...remaining].map((label) => ({
      label,
      options: [...available].filter((entry) => matches(label.person, entry.person)),
    }));
    for (const { label, options } of candidates) {
      if (options.length !== 1) continue;
      const [entry] = options;
      if (candidates.some((other) => other.label !== label && other.options.includes(entry))) continue;
      remaining.delete(label);
      available.delete(entry);
    }
  }

  return households.flatMap<AwaitingRow>(({ row, members }) => {
    const outstanding = members.filter((member) => remaining.has(member));
    if (members.length && !outstanding.length) return [];
    const partial = outstanding.length < members.length;
    // Include already-reserved guests when looking for near matches: an
    // identical name on two different labels must not use the same RSVP twice.
    const possible = guests.filter((entry) =>
      outstanding.some((member) => possiblePersonMatch(member.person, entry.person))
    );
    const overlap = outstanding.some((member) =>
      labels.some((other) => other !== member && samePersonName(member.person, other.person))
    );
    let reviewReason: string | undefined;
    if (!members.length) reviewReason = "Check the name on this mailing label.";
    else if (overlap) reviewReason = "This name appears on multiple mailing entries.";
    else if (possible.length) reviewReason = "Possible RSVP match. Check the guest details.";
    else if (partial) reviewReason = "Only part of this household has an RSVP record.";

    const links = new Map(possible.map(({ guest }) => [guest.inviteId, guest.name]));
    return [{
      id: row.id,
      name: partial
        ? outstanding.map(({ label }) => formatDisplayName(label)).join(" & ")
        : formatDisplayName(row.name),
      household: partial ? formatDisplayName(row.name) : undefined,
      reviewReason,
      candidates: Array.from(links, ([id, name]) => ({ id, name: formatDisplayName(name) })),
      people: Math.max(outstanding.length, 1),
      status: row.status === "yes" || row.status === "no" || row.status === "likely_no"
        ? row.status : "unknown",
      email: row.email,
      phone: row.phone,
      address: formatAddress(row),
      submittedAt: row.createdAt.toLocaleDateString("en-US", {
        timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric",
      }),
    }];
  });
}
