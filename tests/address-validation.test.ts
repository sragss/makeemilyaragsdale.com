import assert from "node:assert/strict";
import test from "node:test";
import { validateAddress } from "../src/app/address/validation";

const valid = {
  name: "Anne & Blake Example",
  email: "anne@example.com",
  phone: "+1 (212) 555-0100",
  addressLine1: "10 Main St",
  city: "Boston",
  region: "MA",
  postalCode: "02108",
  country: "United States",
};

test("delivery fields stay strings and guests cannot set admin status", () => {
  const result = validateAddress({
    ...valid,
    name: "  Anne   & Blake Example  ",
    email: "  anne@example.com ",
    status: "yes",
  });
  assert.equal(result.success, true);
  assert.deepEqual(result.data, { ...valid, addressLine2: "" });
});

test("invalid contact and delivery fields produce actionable errors together", () => {
  const result = validateAddress({
    ...valid,
    email: "anne@",
    phone: "letters",
    addressLine1: "   ",
    country: "U.S.A.",
    postalCode: "1234",
    region: "",
  });
  assert.equal(result.success, false);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    "addressLine1", "email", "phone", "postalCode", "region",
  ]);
});

test("international addresses can omit an inapplicable region or postal code", () => {
  assert.equal(validateAddress({
    ...valid, country: "United Kingdom", region: "", postalCode: "SW1A 1AA", phone: "+44 20 7946 0123",
  }).success, true);
  assert.equal(validateAddress({
    ...valid, country: "Hong Kong", region: "", postalCode: "",
  }).success, true);
});

test("malformed address submissions fail validation without throwing", () => {
  for (const input of [null, {}, { ...valid, name: 123 }, { ...valid, city: "A\0B" }, { ...valid, addressLine1: "a".repeat(201) }]) {
    assert.equal(validateAddress(input).success, false);
  }
});
