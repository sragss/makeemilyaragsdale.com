import assert from "node:assert/strict";
import test from "node:test";
import { getSubmissionId } from "../src/app/(site)/rsvp/submission-id";

test("browser retries reuse the ID without storing the guest's answers", async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  let saved = "";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => saved,
      setItem: (_key: string, value: string) => { saved = value; },
    },
  });
  const request = JSON.stringify({ name: "Avery Test", diet: "Nut allergy" });
  const id = await getSubmissionId(request);
  assert.ok(!saved.includes("Avery") && !saved.includes("allergy"));
  saved = JSON.stringify({ ...JSON.parse(saved), time: Date.now() - 15 * 86_400_000 });
  assert.equal(await getSubmissionId(request), id);
  assert.notEqual(await getSubmissionId(request + "changed"), id);
  saved = "{invalid";
  assert.notEqual(await getSubmissionId(request), id);
  const previous = JSON.parse(saved);
  saved = JSON.stringify({ ...previous, time: Date.now() - 91 * 86_400_000 });
  assert.notEqual(await getSubmissionId(request), previous.id);
});
