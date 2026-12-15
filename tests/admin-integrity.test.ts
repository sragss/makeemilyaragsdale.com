import assert from "node:assert/strict";
import test from "node:test";
import { attendanceTotals } from "../src/app/admin/attendance";
import { AdminPostRequest } from "../src/lib/api-schemas";

test("admin totals count legacy partners and account for partially answered RSVPs", () => {
  assert.deepEqual(attendanceTotals([
    { name: "Pat and Lee Smith", attendingFriday: false, attendingSaturday: false },
    { name: "Taylor Jones", attendingFriday: false, attendingSaturday: null },
    { name: "Sam Jones", attendingFriday: null, attendingSaturday: true },
    { name: "Chris Reed, Jr.", attendingFriday: true, attendingSaturday: true },
  ]), {
    guests: 5, attending: 2, attendingFriday: 1, attendingSaturday: 2, declined: 2, pending: 1,
  });
});

test("admin creates reject empty guest rows and repeated names but preserve suffixes", () => {
  const create = (guestNames: string[]) => AdminPostRequest.safeParse({ action: "create", guestNames });
  assert.equal(create(["Pat Smith", "  "]).success, false);
  assert.equal(create(["Pat Smith", " PAT   smith "]).success, false);
  assert.equal(create(["Pat & Jo Smith"]).success, false);
  assert.equal(create(["Pat Smith", "Pat Smith Jr."]).success, true);
});

test("admin writes reject invalid booking values and out-of-range capacity", () => {
  const id = "16732916-86b5-4bb8-a6b9-d7c9b904283e";
  const hotel = (bookingValue: string | null) =>
    AdminPostRequest.safeParse({ action: "update_hotel", id, bookingValue });
  for (const value of ["NaN", "Infinity", "1.999", "-10"]) {
    assert.equal(hotel(value).success, false);
  }
  assert.equal(hotel(null).success, true);
  assert.equal(hotel("129.99").success, true);
  assert.equal(AdminPostRequest.safeParse({
    action: "update_rsvp", id, maxGuests: 2147483648,
  }).success, false);
});
