import assert from "node:assert/strict";
import test from "node:test";
import { canSplitDecline, splitRequest } from "../src/app/admin/rsvp/[id]/split";

test("only a confirmed pair of distinct names can split a single combined decline", () => {
  const guest = {
    name: "Pat and Jo Smith", isPrimary: true, attendingFriday: false, attendingSaturday: false,
    mainCoursePreference: null, dietaryRestrictions: null, plusOneName: null,
  };
  assert.equal(canSplitDecline([guest]), true);
  assert.equal(canSplitDecline([guest, guest]), false);
  for (const change of [
    { name: "Pat Smith" }, { name: "Pat, Jo & Robin Smith" }, { isPrimary: false },
    { attendingFriday: null }, { attendingSaturday: true }, { mainCoursePreference: "Fish" },
    { dietaryRestrictions: "No eggs" }, { plusOneName: "Chris" },
  ]) {
    assert.equal(canSplitDecline([{ ...guest, ...change }]), false);
  }
  const valid = {
    id: "16732916-86b5-4bb8-a6b9-d7c9b904283e",
    revision: "0".repeat(32), names: ["Pat Smith", "Jo Smith"], confirm: true,
  };
  assert.equal(splitRequest.safeParse(valid).success, true);
  assert.equal(splitRequest.safeParse({ ...valid, confirm: false }).success, false);
  for (const names of [["Pat Smith"], ["Pat Smith", " "], ["Pat Smith", " PAT  smith "],
    ["Pat & Jo Smith", "Jo Smith"], ["Pat Smith", "Jo Smith", "Chris Smith"]]) {
    assert.equal(splitRequest.safeParse({ ...valid, names }).success, false);
  }
});
