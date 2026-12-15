import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { rsvpSchema } from "../src/lib/rsvp-validation";
import { expandHousehold, guestNamesToPeople, unmatchedHouseholdMembers } from "../src/lib/guest-matching";

const guest = {
  name: "Avery Hill", attendingFriday: false, attendingSaturday: true,
  email: "", phone: "", mainCoursePreference: "Fish", dietaryRestrictions: "",
};
const request = { submissionId: randomUUID(), guests: [guest], hotelWillBook: false };

test("accepts mixed parties and requires answers from attendees only", () => {
  const declined = { ...guest, name: "Jo Hill", attendingSaturday: false, mainCoursePreference: "" };
  assert.ok(rsvpSchema.safeParse({ ...request, guests: [guest, declined] }).success);
  assert.ok(rsvpSchema.safeParse({ ...request, guests: [declined], hotelWillBook: undefined }).success);
  assert.ok(!rsvpSchema.safeParse({ ...request, hotelWillBook: undefined }).success);
  assert.ok(!rsvpSchema.safeParse({ ...request, guests: [{...guest, mainCoursePreference: ""}] }).success);
  assert.ok(!rsvpSchema.safeParse({ ...request, guests: [{...guest, mainCoursePreference: "Unknown"}] }).success);
});

test("rejects blank, combined, and repeated guest names without collapsing namesakes", () => {
  for (const name of ["  ", "Jo and Pat Hill", "Jo & Pat Hill", "  AVERY   Hill "]) {
    assert.ok(!rsvpSchema.safeParse({ ...request, guests: [guest, {...guest, name}] }).success);
  }
  assert.ok(rsvpSchema.safeParse({ ...request, guests: [guest, {...guest, name: "Avery Hill Jr."}] }).success);
});

test("Friday-only guests can share dietary needs without ordering a Saturday meal", () => {
  const friday = { ...guest, attendingFriday: true, attendingSaturday: false,
    mainCoursePreference: "", dietaryRestrictions: "Shellfish" };
  assert.ok(rsvpSchema.safeParse({ ...request, guests: [friday] }).success);
  assert.ok(!rsvpSchema.safeParse({ ...request, guests: [friday], hotelWillBook: undefined }).success);
});

test("matches each reply at most once and preserves unanswered household members", () => {
  const people = guestNamesToPeople(["Alex Cross", "Mike Green", "Avery Hill"]);
  assert.deepEqual(unmatchedHouseholdMembers("Alex & Alexandra Cross", people), [{ first: "alexandra", last: "cross" }]);
  assert.deepEqual(unmatchedHouseholdMembers("Michael & Jo Green", people), [{ first: "jo", last: "green" }]);
  assert.deepEqual(unmatchedHouseholdMembers("Avery & Pat Hill", people), [{first: "pat", last: "hill"}]);
  assert.equal(unmatchedHouseholdMembers("Amy Hill", people).length, 1);
});

test("mailing labels preserve non-Latin names and comma suffixes", () => {
  assert.equal(expandHousehold("Alex Doe, Jr. & Jo Doe").length, 2);
  assert.equal(expandHousehold("王小明 & 张三").length, 2);
  assert.deepEqual(expandHousehold("Single"), [{first: "single", last: ""}]);
});
