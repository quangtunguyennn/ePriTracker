import { getPlatformFromUrl } from "./platform.js";

export const DEFAULT_PRODUCT_FILTERS = {
  search: "",
  store: "all",
  priceStatus: "all",
  availability: "all",
  sort: "default",
};

export const isValidPrice = (value) =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

function matchesPriceStatus(product, status) {
  const { latestPrice, initialPrice, targetPrice } = product;
  const latestValid = isValidPrice(latestPrice);
  const initialValid = isValidPrice(initialPrice);
  const targetValid = isValidPrice(targetPrice);
  switch (status) {
    case "target-reached": return targetValid && latestValid && latestPrice <= targetPrice;
    case "below-initial": return initialValid && latestValid && latestPrice < initialPrice;
    case "above-initial": return initialValid && latestValid && latestPrice > initialPrice;
    case "target-set": return targetValid;
    case "target-unset": return !targetValid;
    default: return true;
  }
}

function matchesAvailability(product, availability) {
  switch (availability) {
    case "delisted": return product.isDelisted === true;
    case "out-of-stock": return product.isDelisted !== true && product.isInStock === false;
    case "in-stock": return product.isDelisted !== true && product.isInStock === true;
    default: return true;
  }
}

function sortValue(product, sort) {
  if (sort === "price-asc" || sort === "price-desc") {
    return isValidPrice(product.latestPrice) ? product.latestPrice : null;
  }
  if (sort === "updated") {
    if (!product.lastUpdatedAt) return null;
    const time = Date.parse(product.lastUpdatedAt);
    return Number.isFinite(time) ? time : null;
  }
  if (sort === "biggest-drop") {
    const { initialPrice, latestPrice } = product;
    return isValidPrice(initialPrice) && isValidPrice(latestPrice) && latestPrice < initialPrice
      ? initialPrice - latestPrice
      : null;
  }
  return null;
}

export function filterTrackedProducts(products, filters) {
  const filtered = products.filter((product) => {
    if (filters.store !== "all" && getPlatformFromUrl(product.productLink) !== filters.store) return false;
    if (!matchesPriceStatus(product, filters.priceStatus)) return false;
    if (!matchesAvailability(product, filters.availability)) return false;
    return true;
  });

  if (filters.sort === "default") return filtered;
  return filtered
    .map((product, index) => ({ product, index, value: sortValue(product, filters.sort) }))
    .sort((a, b) => {
      if (a.value === null && b.value === null) return a.index - b.index;
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      const direction = filters.sort === "price-asc" ? 1 : -1;
      return direction * (a.value - b.value) || a.index - b.index;
    })
    .map(({ product }) => product);
}
