import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  credentialsMatch,
  verifyAdminSession,
} from "../src/lib/admin-credentials";

test("admin sessions require a signature and expire", () => {
  const now = 1_700_000_000_000;
  const secret = "test-session-secret";
  const session = createAdminSession(secret, now);

  assert.equal(verifyAdminSession(session, secret, now), true);
  assert.equal(verifyAdminSession(session, secret, now + ADMIN_SESSION_SECONDS * 1000), false);
  assert.equal(verifyAdminSession(session, "rotated-test-secret", now), false);
  assert.equal(verifyAdminSession(session, undefined, now), false);
  assert.equal(verifyAdminSession("authenticated", secret, now), false);
});

test("credential comparison fails closed on absent or non-string input", () => {
  assert.equal(credentialsMatch("configured", "configured"), true);
  assert.equal(credentialsMatch("different", "configured"), false);
  assert.equal(credentialsMatch(undefined, undefined), false);
  assert.equal(credentialsMatch("", ""), false);
});
