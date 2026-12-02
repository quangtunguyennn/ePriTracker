import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PRODUCT_FILTERS, filterTrackedProducts } from "./trackedProductFilters.js";

const product = (id, overrides = {}) => ({
  productId: id,
  productName: `Product ${id}`,
  productLink: "https://tiki.vn/product",
  initialPrice: 100,
  latestPrice: 80,
  targetPrice: 80,
  isDelisted: false,
  isInStock: true,
  ...overrides,
});
const select = (items, overrides = {}) => {
  const filters = { ...DEFAULT_PRODUCT_FILTERS, ...overrides };
  return filterTrackedProducts(items, filters).map((item) => item.productId);
};

test("combines hostname and availability filters without re-filtering API search results", () => {
  const items = [
    product("one", { productName: "Phone Pro", latestPrice: 80 }),
    product("two", { productName: "PHONE Mini", latestPrice: 100 }),
    product("three", { productName: "Phone", latestPrice: 101 }),
    product("four", { productName: "Phone", productLink: "https://example.com/tiki.vn?store=tiki.vn" }),
    product("five", { productName: "Phone", isInStock: false }),
    product("six", { productName: "Điện thoại" }),
  ];
  assert.deepEqual(select(items, { search: "dien thoai", store: "Tiki", availability: "in-stock" }), ["one", "two", "three", "six"]);
  assert.deepEqual(select(items, { search: "  " }), items.map((item) => item.productId));
});

test("price statuses require positive finite prices and are mutually independently selectable", () => {
  const items = [
    product("low"),
    product("equal", { latestPrice: 100 }),
    product("high", { latestPrice: 120 }),
    product("missing", { latestPrice: null }),
    product("zero", { latestPrice: 0, targetPrice: 0 }),
    product("invalid", { initialPrice: Infinity, targetPrice: NaN }),
  ];
  assert.deepEqual(select(items, { priceStatus: "target-reached" }), ["low"]);
  assert.deepEqual(select(items, { priceStatus: "below-initial" }), ["low"]);
  assert.deepEqual(select(items, { priceStatus: "above-initial" }), ["high"]);
  assert.deepEqual(select(items, { priceStatus: "target-set" }), ["low", "equal", "high", "missing"]);
  assert.deepEqual(select(items, { priceStatus: "target-unset" }), ["zero", "invalid"]);
});

test("stock filters prioritize delisted and leave unknown status out of stock groups", () => {
  const items = [
    product("delisted", { isDelisted: true, isInStock: false }),
    product("out", { isInStock: false }),
    product("in"),
    product("unknown", { isInStock: null }),
  ];
  assert.deepEqual(select(items, { availability: "delisted", priceStatus: "target-reached" }), ["delisted"]);
  assert.deepEqual(select(items, { availability: "out-of-stock" }), ["out"]);
  assert.deepEqual(select(items, { availability: "in-stock" }), ["in"]);
  assert.deepEqual(select(items), ["delisted", "out", "in", "unknown"]);
});

test("sorts valid values with stable ties and missing values last without mutating input", () => {
  const items = [
    product("missing", { latestPrice: null, lastUpdatedAt: "invalid" }),
    product("high", { latestPrice: 120, lastUpdatedAt: "2026-01-03T00:00:00Z" }),
    product("low1", { latestPrice: 80, lastUpdatedAt: "2026-01-02T00:00:00Z" }),
    product("zero", { latestPrice: 0, lastUpdatedAt: null }),
    product("low2", { latestPrice: 80, lastUpdatedAt: "2026-01-02T00:00:00Z" }),
    product("lower", { latestPrice: 60, lastUpdatedAt: "2026-01-01T00:00:00Z" }),
    product("equal", { latestPrice: 100 }),
  ];
  assert.deepEqual(select(items, { sort: "price-asc" }), ["lower", "low1", "low2", "equal", "high", "missing", "zero"]);
  assert.deepEqual(select(items, { sort: "price-desc" }), ["high", "equal", "low1", "low2", "lower", "missing", "zero"]);
  assert.deepEqual(select(items, { sort: "updated" }), ["high", "low1", "low2", "lower", "missing", "zero", "equal"]);
  assert.deepEqual(select(items, { sort: "biggest-drop" }), ["lower", "low1", "low2", "missing", "high", "zero", "equal"]);
  assert.deepEqual(items.map((item) => item.productId), ["missing", "high", "low1", "zero", "low2", "lower", "equal"]);
});
