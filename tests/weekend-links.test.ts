import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { requestInfo } from "../src/lib/link-request";
import { destination, emailLink, destinations, validToken, type Destination } from "../src/lib/weekend-links";

test("unique links preserve all destinations without guest details", () => {
  const token = randomUUID();
  assert.ok(validToken(token));
  for (const key of Object.keys(destinations) as Destination[]) {
    assert.equal(destination(key), emailLink(key));
    assert.equal(new URL(emailLink(key,token)).pathname, "/go/"+token+"/"+key);
  }
  assert.throws(()=>emailLink("guide","someone@example.com"));
  for (const key of ["__proto__", "constructor", "//example.com", "https://example.com"])
    assert.equal(destination(key),null);
  const invite = "https://chat.whatsapp.com/abcdefghijklmnop";
  assert.equal(destination("whatsapp", invite),invite);
  assert.equal(destination("whatsapp", invite + "/evil"),destinations.guide);
  assert.equal(destination("whatsapp", "https://chat.whatsapp.com.evil.net/abcdefghijklmnop"),destinations.guide);
});

test("IP metadata, malformed input and preview detection", () => {
  for (const ip of ["192.0.2.5","2001:db8::1"]) {
    const info=requestInfo(new Headers({"x-vercel-forwarded-for":ip,"user-agent":"Mozilla/5.0","x-vercel-ip-city":"Le%C3%B3n"}));
    assert.equal(info.ip,ip);
    assert.equal(info.location,"León");
    assert.equal(info.automated,false);
  }
  assert.equal(requestInfo(new Headers({"x-forwarded-for":"192.0.2.1"})).ip,null);
  assert.equal(requestInfo(new Headers({"x-vercel-forwarded-for":"bad","x-vercel-ip-city":"%"})).ip,null);
  assert.ok(requestInfo(new Headers({"user-agent":"WhatsApp/2.0"})).automated);
  assert.ok(requestInfo(new Headers({"user-agent":"Mozilla","sec-purpose":"prefetch"})).automated);
});
