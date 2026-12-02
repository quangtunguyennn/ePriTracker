import { validAccount } from "./passwordSetup.js";

export function validProfile(account) {
  return validAccount(account) && ["firstName", "lastName", "userName", "userEmail"]
    .every((field) => typeof account[field] === "string");
}

export function validName(name) {
  return typeof name === "string" && name.trim().length >= 1 && name.trim().length <= 50;
}

export function retryAfterMs(value, now = Date.now()) {
  if (typeof value !== "string" && typeof value !== "number") return 60000;
  const text = String(value).trim();
  if (!text) return 60000;
  if (/^\d+$/.test(text)) {
    const seconds = Number(text);
    return Number.isSafeInteger(seconds) ? Math.max(1000, seconds * 1000) : 60000;
  }
  const date = Date.parse(text);
  return Number.isNaN(date) ? 60000 : Math.max(1000, date - now);
}

export function passwordChangeOutcomeUnknown(error) {
  const status = error?.response?.status;
  return !error?.response || status === 401 || status === 408 ||
    (status >= 500 && error.response.data?.code !== "delivery_uncertain");
}

export function passwordChangeError(error) {
  const code = error?.response?.data?.code;
  const messages = {
    invalid_current_password: "The current password is incorrect.",
    invalid_password: "Password must contain 8 to 256 characters and cannot be blank.",
    invalid_otp: "The code is incorrect or expired. Try again or request a new code.",
    challenge_expired: "This verification has expired or was already used. Start again.",
    attempts_exceeded: "No attempts remain. Wait for the verification to expire before starting again.",
    not_eligible: "Password changes are not available for this account.",
    account_unavailable: "This account is unavailable. Please contact support.",
    password_not_set: "This account has no password. Refresh account settings to add one.",
    credentials_changed: "Your account credentials changed. Start again.",
    concurrent_request: "Your account credentials changed. Start again.",
    rate_limited: "Please wait before trying again.",
    email_unavailable: "Unable to send the verification email. Please try again later.",
    delivery_uncertain: "The code delivery could not be confirmed. Request another code before verifying.",
  };
  if (typeof code === "string" && Object.hasOwn(messages, code)) return messages[code];
  if (error?.response?.status === 429) return messages.rate_limited;
  if (error?.response?.status === 403) return messages.not_eligible;
  if (error?.response?.status === 400) return "Please check your input and try again.";
  return "Unable to change your password. Please try again.";
}
