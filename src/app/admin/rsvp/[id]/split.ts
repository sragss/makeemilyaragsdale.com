import { z } from "zod";
import { GuestNames } from "@/lib/api-schemas";
import { isCombinedName } from "@/lib/guest-name";
import { expandHousehold } from "@/lib/guest-matching";
import type { guests } from "@/db/schema";

type Candidate = Pick<typeof guests.$inferSelect,
  "name" | "isPrimary" | "attendingFriday" | "attendingSaturday" |
  "plusOneName" | "mainCoursePreference" | "dietaryRestrictions">;

export function canSplitDecline(rows: Candidate[]) {
  if (rows.length !== 1) return false;
  const guest = rows[0];
  return guest.isPrimary &&
    guest.attendingFriday === false && guest.attendingSaturday === false &&
    !guest.plusOneName?.trim() && !guest.mainCoursePreference?.trim() &&
    !guest.dietaryRestrictions?.trim() &&
    isCombinedName(guest.name) && expandHousehold(guest.name).length === 2;
}

export const splitRequest = z.object({
  id: z.uuid(),
  revision: z.string().length(32),
  names: GuestNames.length(2).refine(
    (names) => names.every((name) => !isCombinedName(name) && expandHousehold(name).length === 1),
    "Enter one person in each name field."
  ),
  confirm: z.literal(true),
});
