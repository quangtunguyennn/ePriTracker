export function authErrorKey(error, fallback, statusMessages = {}) {
  const status = error?.response?.status;
  if (!error?.response) return "Unable to connect to the server. Please try again later.";
  if (status === 429) return "Too many requests. Please wait and try again.";
  return statusMessages[status] || fallback;
}
