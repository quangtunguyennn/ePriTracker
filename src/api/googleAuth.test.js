import { test } from "node:test";
import assert from "node:assert/strict";
import { googleAuthError, googleResponse } from "./googleAuth.js";

test("Google responses distinguish login from an OTP challenge", () => {
  assert.deepEqual(googleResponse({ token: "jwt", userRoles: ["User"] }), {
    type: "login", token: "jwt", userRoles: ["User"],
  });
  assert.deepEqual(googleResponse({ status: "otp_required", challengeId: "challenge", maskedEmail: "u***@example.com" }), {
    type: "otp", challengeId: "challenge", maskedEmail: "u***@example.com",
  });
});

test("Google responses reject incomplete and ambiguous authentication results", () => {
  for (const response of [
    null, {}, { token: "jwt" }, { token: "", userRoles: [] }, { token: "jwt", userRoles: [null] },
    { status: "otp_required", challengeId: "challenge" },
    { status: "otp_required", challengeId: "challenge", maskedEmail: "u***", token: "jwt", userRoles: [] },
    { status: "unexpected", token: "jwt", userRoles: [] },
  ]) assert.equal(googleResponse(response), null);
});

test("Google errors use codes and distinguish uncertain verify and resend outcomes", () => {
  assert.match(googleAuthError({ response: { status: 400, data: { code: "attempts_exceeded" } } }, "verify"), /No attempts remain/);
  assert.match(googleAuthError({ response: { status: 503, data: { code: "email_unavailable" } } }, "resend"), /previous code/);
  assert.match(googleAuthError({}, "verify"), /check whether it succeeded/);
  assert.match(googleAuthError({}, "resend"), /whether a new code was sent/);
  assert.match(googleAuthError({ response: { status: 429 } }, "login"), /Too many requests/);
  assert.match(googleAuthError({ response: { status: 409 } }, "login"), /password/);
});
