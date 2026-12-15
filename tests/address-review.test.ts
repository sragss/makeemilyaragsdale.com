import assert from "node:assert/strict";
import test from "node:test";
import { reviewAddresses } from "../src/app/admin/addresses/review";

const row = {
  id: "one",
  name: "Anne Guest",
  email: "anne@example.com",
  phone: "555-555-0100",
  addressLine1: "10 Main Street",
  addressLine2: null,
  city: "Boston",
  region: "MA",
  postalCode: "02108",
  country: "US",
  status: "unknown",
  createdAt: new Date("2026-05-23T01:00:00Z"),
};

test("all repeated submissions stay visible and copy includes the full address", () => {
  const rows = reviewAddresses([row, {
    ...row, id: "two", name: "  ANNE   Guest", phone: "(555) 555 0100", email: "Anne@example.com",
  }]);
  assert.equal(rows.length, 2);
  for (const entry of rows) {
    assert.deepEqual(entry.repeated, ["name", "email", "phone", "address"]);
    assert.equal(entry.address, "10 Main Street\nBoston, MA 02108\nUS");
    assert.equal(entry.date, "May 22, 2026");
  }
});

test("shared blank fields or missing street addresses do not trigger duplicate flags", () => {
  const partial = { ...row, name: "", email: " ", phone: "", addressLine1: "", postalCode: "" };
  const rows = reviewAddresses([partial, { ...partial, id: "two" }]);
  for (const entry of rows) {
    assert.deepEqual(entry.repeated, []);
    assert.deepEqual(entry.missing, ["name", "email", "phone", "street", "postal code"]);
  }
});

test("apartments are distinct and international optional fields are respected", () => {
  const first = { ...row, country: "Hong Kong", city: "Hong Kong", region: "", postalCode: "" };
  const rows = reviewAddresses([first, { ...first, id: "two", addressLine2: "Unit 2B" }]);
  assert.deepEqual(rows[0].missing, []);
  assert.deepEqual(rows[0].repeated, ["name", "email", "phone"]);
});
