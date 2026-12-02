import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePageResponse } from "./pagination.js";

test("page responses provide the last page even when the requested page is now beyond it", () => {
  assert.equal(validatePageResponse({ items: [], page: 2, pageSize: 20, total: 20 }, 2), 1);
  assert.equal(validatePageResponse({ items: [], page: 1, pageSize: 20, total: 0 }, 1), 1);
  assert.equal(validatePageResponse({ items: [{}], page: 2, pageSize: 20, total: 21 }, 2), 2);
});

test("malformed pagination responses fail instead of appearing as an empty page", () => {
  for (const response of [
    [],
    { items: [], page: 2, pageSize: 20, total: 0 },
    { items: [], page: 1, pageSize: 0, total: 0 },
    { items: [], page: 1, pageSize: 101, total: 0 },
    { items: [], page: 1, pageSize: 20, total: -1 },
    { items: [{}], page: 1, pageSize: 20, total: 0 },
  ]) {
    assert.throws(() => validatePageResponse(response, 1), /Invalid pagination response/);
  }
});
