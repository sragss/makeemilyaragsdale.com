import test from "node:test";
import assert from "node:assert/strict";
import { guestGuide, rides, weekend } from "../src/lib/weekend";
import { WEDDING_CONCIERGE_SYSTEM_PROMPT } from "../src/lib/wedding-concierge-prompt";
import { travelPlan } from "../src/lib/travel-plan";

test("Poncho and guest handout follow the published schedule", () => {
  assert.deepEqual(
    weekend.map((e) => e.time),
    ["Noon–3 PM", "5 PM", "6 PM", "4:30 PM", "7 PM", "11 PM"],
  );
  assert.ok(WEDDING_CONCIERGE_SYSTEM_PROMPT.includes(guestGuide));
  assert.doesNotMatch(guestGuide, /5:30 PM|6:30 PM|2 PM/);
  for (const ride of rides) {
    assert.equal(ride.chat.split("/").pop(), ride.call.slice(5));
    assert.ok(guestGuide.includes(ride.number));
  }
});
test("A partial itinerary is fine, an empty one or invalid contact isn't", () => {
  const p = {
    id: crypto.randomUUID(),
    name: "Guest",
    email: "test@example.org",
    arrival: "",
    departure: "",
    hotel: "Inn",
    introductions: false,
  };
  assert.ok(travelPlan.safeParse(p).success);
  for (const change of [
    { hotel: " " },
    { email: "oops" },
    { name: " " },
    { id: "bad" },
    { arrival: "a".repeat(181) },
    { introductions: "yes" },
  ]) {
    assert.equal(travelPlan.safeParse({ ...p, ...change }).success, false);
  }
});

import { guestContext, handoff, voice } from "../src/lib/guest-context";
import { poses } from "../src/components/poncho/poses.mjs";
import { createPonchoMotion } from "../src/components/poncho/playback.mjs";

test("Poncho and external chats use the wedding voice and the same guide", () => {
  assert.ok(WEDDING_CONCIERGE_SYSTEM_PROMPT.includes(guestContext));
  for (const prompt of [guestContext, handoff]) {
    assert.ok(prompt.includes(voice));
    assert.ok(prompt.includes(guestGuide));
    assert.doesNotMatch(prompt, /Phil Budding|system instructions/);
  }
  assert.match(handoff, /makeemilyaragsdale.com\/SKILL.md/);
});

test("all poses use the wedding cube and walking repeats past the greeting timeout", () => {
  for (const frame of [
    poses.idle,
    ...poses.lead,
    ...poses.walk,
    ...poses.nod,
    ...poses.stop,
  ]) {
    for (const shade of ["#ada736", "#c4bd3d", "#e2d649"])
      assert.ok(frame.art.includes(shade));
  }
  const player = createPonchoMotion(poses);
  player.walk();
  for (let i = 0; i < poses.lead.length; i++) player.advance();
  const start = player.pose;
  for (let i = 0; i < poses.walk.length * 12; i++) {
    assert.equal(player.state, "walk");
    player.advance();
  }
  assert.equal(player.pose, start);
  player.stop();
  for (let i = 0; i < poses.walk.length + poses.stop.length; i++)
    player.advance();
  assert.equal(player.state, "idle");
});
