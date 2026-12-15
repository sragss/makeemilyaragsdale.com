import test from "node:test";
import assert from "node:assert/strict";
import { buildAwaitingRows } from "../src/app/admin/household-review";

function address(name: string, id = "label-1") {
  return {
    id, name, status: "yes", email: "guest@example.org", phone: "5551234567",
    addressLine1: "1 Main Street", addressLine2: null, city: "New York",
    region: "NY", postalCode: "10001", country: "US", createdAt: new Date("2026-12-01"),
  };
}

const alex = { inviteId: "reply-1", name: "Alex Cross" };

test("reserves full exact matches before prefixes on other mailing labels", () => {
  const rows = buildAwaitingRows([address("Alexa Cross"), address("Alex Cross", "label-2")], [alex]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Alexa Cross");
  assert.ok(rows[0].reviewReason);
  assert.deepEqual(rows[0].candidates, [{ id: alex.inviteId, name: alex.name }]);
});

test("ambiguous duplicate labels stay in review even without an RSVP", () => {
  for (const guests of [[], [alex]]) {
    const rows = buildAwaitingRows([address("Alex Cross"), address("Alex Cross", "label-2")], guests);
    assert.equal(rows.length, 2);
    assert.ok(rows.every((r) => r.reviewReason));
  }
});

test("known nicknames must be unambiguous, and first names or differing suffixes require review", () => {
  const mike = { ...alex, name: "Mike Cross" };
  assert.deepEqual(buildAwaitingRows([address("Michael Cross")], [mike]), []);
  for (const name of ["Alex", "Alex Cross, Jr.", "Alex B. Cross", "Alex Crass"]) {
    assert.ok(buildAwaitingRows([address(name)], [alex])[0].reviewReason);
  }
  const rows = buildAwaitingRows([address("Alex Cross")], [alex, { ...alex, inviteId: "reply-2" }]);
  assert.equal(rows[0].candidates?.length, 2);
});

test("pending guests have a record, and partial households retain the original label and contact", () => {
  const pending = { ...alex, attendingFriday: null, attendingSaturday: null };
  assert.deepEqual(buildAwaitingRows([address("Alex Cross")], [pending]), []);
  const label = address("Alex Cross & René-Lee Example");
  const [row] = buildAwaitingRows([label], [pending]);
  assert.equal(row.household, label.name);
  assert.equal(row.name, "René-Lee Example");
  assert.equal(row.email, label.email);
  assert.equal(row.people, 1);
  assert.ok(row.reviewReason);
});

test("whole unmatched labels still contribute their estimates", () => {
  const [row] = buildAwaitingRows([address("Ana & Jo Rivera")], [alex]);
  assert.equal(row.people, 2);
  assert.equal(row.status, "yes");
  assert.equal(row.reviewReason, undefined);
});
