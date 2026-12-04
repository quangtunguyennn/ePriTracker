// Path to return to after sign-in / sign-up (?redirect=/events/abc).
// Only INTERNAL paths ("/...") are accepted; "//evil.com" or "https://..." are rejected to prevent open redirects.
export function safeRedirect(value) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}

/** "/login" or "/login?redirect=..." (same for "/register"). */
export function withRedirect(path, redirect) {
  const safe = safeRedirect(redirect);
  return safe ? `${path}?redirect=${encodeURIComponent(safe)}` : path;
}
