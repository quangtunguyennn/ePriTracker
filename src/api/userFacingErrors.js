const productMessages = {
  "Invalid product link or unsupported platform.": "Please check the product link and make sure the store is supported.",
  "This product is no longer sold on the platform.": "This product is no longer available on the platform.",
  "You are already tracking this product!": "You are already tracking this product.",
  "This product is not in your tracking list.": "This product is no longer in your tracking list.",
};

export function productActionError(error, action) {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  if (status === 400 && typeof message === "string" && Object.hasOwn(productMessages, message)) {
    return productMessages[message];
  }
  if (!error?.response) return "Unable to connect to the server. Please try again later.";
  if (status === 429) return "Too many requests. Please wait and try again.";
  return action === "delete"
    ? "Unable to remove this product. Please try again."
    : "Failed to track this product. Please try again.";
}

export function eventPageError(error, section) {
  const status = error?.response?.status;
  if (status === 404) return "Event not found.";
  if (section === "products" && status === 503) {
    return "Products for this event are still being prepared. Please try again in a few minutes.";
  }
  return section === "products" ? "Failed to load products for this event." : "Failed to load event information.";
}
