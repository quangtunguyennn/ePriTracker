import { test } from "node:test";
import assert from "node:assert/strict";
import { authErrorKey } from "./authErrors.js";

test("auth errors handle rate limits even without a response body", () => {
  assert.equal(authErrorKey({ response: { status: 429 } }, "fallback"), "Too many requests. Please wait and try again.");
});

test("auth errors distinguish network failures and mapped statuses", () => {
  assert.equal(authErrorKey({}, "fallback"), "Unable to connect to the server. Please try again later.");
  assert.equal(authErrorKey({ response: { status: 409 } }, "fallback", { 409: "conflict" }), "conflict");
  assert.equal(authErrorKey({ response: { status: 503 } }, "fallback", { 503: "unavailable" }), "unavailable");
});

test("auth errors do not display response bodies containing sensitive input", () => {
  const error = { response: { status: 400, data: { message: "secret", errors: { password: ["secret"] } } } };
  assert.equal(authErrorKey(error, "fallback"), "fallback");
});
