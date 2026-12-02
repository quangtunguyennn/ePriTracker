import test from "node:test";
import assert from "node:assert/strict";
import { passwordChangeError, passwordChangeOutcomeUnknown, retryAfterMs, validName, validProfile } from "./accountSettings.js";

test("profile names are trimmed and limited to 50 characters", () => {
  assert.equal(validName("  Linh  "), true);
  assert.equal(validName("   "), false);
  assert.equal(validName("x".repeat(51)), false);
  assert.equal(validName("x".repeat(50)), true);
});

test("profile responses require name, email and existing account fields", () => {
  const profile = { firstName: "Linh", lastName: "Nguyen", userName: "Linh Nguyen", userEmail: "a@example.com", roles: ["User"], hasPassword: true };
  assert.equal(validProfile(profile), true);
  assert.equal(validProfile({ ...profile, firstName: undefined }), false);
  assert.equal(validProfile({ ...profile, hasPassword: "true" }), false);
});

test("Retry-After supports seconds, HTTP dates and a safe fallback", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  assert.equal(retryAfterMs("12", now), 12000);
  assert.equal(retryAfterMs("Thu, 01 Jan 2026 00:01:30 GMT", now), 90000);
  assert.equal(retryAfterMs(undefined, now), 60000);
  assert.equal(retryAfterMs("nonsense", now), 60000);
});

test("verification uncertainty never treats an unavailable response as success", () => {
  assert.equal(passwordChangeOutcomeUnknown({}), true);
  assert.equal(passwordChangeOutcomeUnknown({ response: { status: 401 } }), true);
  assert.equal(passwordChangeOutcomeUnknown({ response: { status: 503, data: {} } }), true);
  assert.equal(passwordChangeOutcomeUnknown({ response: { status: 503, data: { code: "delivery_uncertain" } } }), false);
  assert.equal(passwordChangeOutcomeUnknown({ response: { status: 400, data: { code: "invalid_otp" } } }), false);
});

test("rate-limited responses without an application code remain actionable", () => {
  assert.equal(passwordChangeError({ response: { status: 429 } }), "Please wait before trying again.");
  assert.equal(passwordChangeError({ response: { status: 400, data: { code: "invalid_current_password" } } }), "The current password is incorrect.");
});
