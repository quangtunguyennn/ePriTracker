import api from "./client";

export const getTrackedProducts = (search) =>
  api.get("/api/product/all", { params: { search: search || undefined } }).then((res) => res.data);

export const getTrackedProductsPage = (params) =>
  api.get("/api/product/all/paged", { params }).then((res) => {
    if (typeof res.data?.hasTrackedProducts !== "boolean") {
      throw new Error("Invalid tracked products pagination response.");
    }
    return res.data;
  });

export const getProduct = (id) =>
  api.get("/product", { params: { id } }).then((res) => res.data);

export const getSuggestions = (productId) =>
  api.get(`/api/product/suggestion/${productId}`).then((res) => res.data);

export const refreshSuggestions = (productId) =>
  api
    .get("/api/product/refresh-suggestions", { params: { productId } })
    .then((res) => res.data);

/** targetPrice: target price (VND) for alerts, null = not set. */
export const addProduct = (productLink, targetPrice = null) =>
  api
    .post("/api/product/add", { productLink, targetPrice })
    .then((res) => res.data);

/** Price history for the chart (note the plural route: /api/products/...). */
export const getPriceHistory = (productId, days) =>
  api
    .get(`/api/products/${productId}/price-history`, { params: { days } })
    .then((res) => res.data);

/** YouTube review videos (the BE calls the YouTube Data API). */
export const getReviewVideos = (productId) =>
  api.get(`/api/product/${productId}/reviews`).then((res) => res.data);

export const deleteProduct = (id) =>
  api.delete("/api/product/delete", { params: { id } }).then((res) => res.data);
