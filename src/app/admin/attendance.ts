import { expandHousehold } from "@/lib/guest-matching";
import { isCombinedName } from "@/lib/guest-name";

type Attendance = {
  name: string;
  attendingFriday: boolean | null;
  attendingSaturday: boolean | null;
};

export function attendanceStatus(guest: Attendance) {
  if (guest.attendingFriday || guest.attendingSaturday) return "attending";
  if (guest.attendingFriday === false && guest.attendingSaturday === false) {
    return "declined";
  }
  return "pending";
}

// Some early submissions gave both partners in a single name field.
export function peopleInGuestRow({ name }: Attendance) {
  return isCombinedName(name) ? Math.max(expandHousehold(name).length, 1) : 1;
}

export function attendanceTotals(rows: Attendance[]) {
  const totals = {
    guests: 0,
    attending: 0,
    attendingFriday: 0,
    attendingSaturday: 0,
    declined: 0,
    pending: 0,
  };
  for (const guest of rows) {
    const count = peopleInGuestRow(guest);
    totals.guests += count;
    totals[attendanceStatus(guest)] += count;
    if (guest.attendingFriday) totals.attendingFriday += count;
    if (guest.attendingSaturday) totals.attendingSaturday += count;
  }
  return totals;
}
