export function getLastPage(total, pageSize) {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function validatePageResponse(data, requestedPage) {
  if (!Array.isArray(data?.items) || data.page !== requestedPage ||
      !Number.isInteger(data.pageSize) || data.pageSize < 1 || data.pageSize > 100 ||
      !Number.isInteger(data.total) || data.total < 0 ||
      data.items.length > data.pageSize || data.items.length > data.total) {
    throw new Error("Invalid pagination response.");
  }
  return getLastPage(data.total, data.pageSize);
}
