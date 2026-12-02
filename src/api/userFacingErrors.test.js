import { test } from "node:test";
import assert from "node:assert/strict";
import { eventPageError, productActionError } from "./userFacingErrors.js";

test("known product errors retain useful guidance without exposing backend details", () => {
  const error = (status, message) => ({ response: { status, data: { message } } });
  assert.equal(productActionError(error(400, "Invalid product link or unsupported platform."), "track"), "Please check the product link and make sure the store is supported.");
  assert.equal(productActionError(error(400, "This product is no longer sold on the platform."), "track"), "This product is no longer available on the platform.");
  assert.equal(productActionError(error(400, "This product is not in your tracking list."), "delete"), "This product is no longer in your tracking list.");
  assert.equal(productActionError(error(500, "Invalid product link or unsupported platform."), "track"), "Failed to track this product. Please try again.");
  assert.equal(productActionError(error(400, "SqlException: internal database failure"), "track"), "Failed to track this product. Please try again.");
  assert.equal(productActionError({ response: { status: 500, data: "<html>stack trace</html>" } }, "delete"), "Unable to remove this product. Please try again.");
  assert.equal(productActionError({}, "track"), "Unable to connect to the server. Please try again later.");
  assert.equal(productActionError(error(429, "internal detail"), "track"), "Too many requests. Please wait and try again.");
});

test("event errors distinguish missing events and products still being prepared", () => {
  assert.equal(eventPageError({ response: { status: 404, data: { message: "stack trace" } } }, "information"), "Event not found.");
  assert.equal(eventPageError({ response: { status: 503 } }, "products"), "Products for this event are still being prepared. Please try again in a few minutes.");
  assert.equal(eventPageError({ response: { status: 500, data: { message: "internal error" } } }, "products"), "Failed to load products for this event.");
});
