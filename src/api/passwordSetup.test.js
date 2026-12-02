import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordSetupError, validAccount, validNewPassword, validPasswordChallenge } from "./passwordSetup.js";

test("password setup requires the new account and challenge response shapes", () => {
  assert.ok(validAccount({ hasPassword: false, roles: ["User"] }));
  assert.ok(!validAccount({ roles: ["User"] }));
  assert.ok(!validAccount({ hasPassword: false, roles: [null] }));
  const challenge = { status: "otp_required", challengeId: "a".repeat(43), maskedEmail: "a***@example.com" };
  assert.ok(validPasswordChallenge(challenge));
  assert.ok(!validPasswordChallenge({ ...challenge, challengeId: "short" }));
  assert.ok(!validPasswordChallenge({ ...challenge, maskedEmail: "" }));
  assert.ok(!validPasswordChallenge({ ...challenge, status: "otp_sent" }));
});

test("new passwords enforce the contract without trimming the submitted value", () => {
  assert.ok(validNewPassword("  secret12  "));
  assert.ok(validNewPassword("x".repeat(256)));
  assert.ok(!validNewPassword("x".repeat(257)));
  assert.ok(!validNewPassword("1234567"));
  assert.ok(!validNewPassword(" ".repeat(8)));
});

test("password setup errors distinguish resend failures from uncertain sends", () => {
  const unavailable = { response: { status: 503, data: { code: "email_unavailable" } } };
  assert.match(passwordSetupError(unavailable, "resend"), /previous code/);
  assert.match(passwordSetupError(unavailable, "start"), /Unable to send/);
  assert.match(passwordSetupError({}, "resend"), /active code is unknown/);
  assert.match(passwordSetupError({}, "start"), /Wait one minute/);
  assert.match(passwordSetupError({ response: { status: 429 } }, "resend"), /wait/i);
  assert.match(passwordSetupError({ response: { status: 400, data: { code: "attempts_exceeded" } } }, "verify"), /No attempts remain/);
});
