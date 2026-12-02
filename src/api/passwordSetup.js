import { authErrorKey } from "./authErrors.js";

export function validAccount(data) {
  return data && typeof data.hasPassword === "boolean" &&
    Array.isArray(data.roles) && data.roles.every((role) => typeof role === "string");
}

export function validPasswordChallenge(data) {
  return data?.status === "otp_required" &&
    typeof data.challengeId === "string" && /^[A-Za-z0-9_-]{43}$/.test(data.challengeId) &&
    typeof data.maskedEmail === "string" && data.maskedEmail.trim().length > 0;
}

export function validNewPassword(password) {
  return typeof password === "string" && password.length >= 8 && password.length <= 256 && !!password.trim();
}

const messages = {
  invalid_otp: "The code is incorrect or expired. Try again or request a new code.",
  challenge_expired: "This verification has expired or was already used. Start again.",
  attempts_exceeded: "No attempts remain. Wait for the verification to expire before starting again.",
  invalid_password: "Password must contain 8 to 256 characters and cannot be blank.",
  not_eligible: "Adding a password is not available for this account. Please contact support.",
  account_unavailable: "This account is unavailable. Please contact support.",
  rate_limited: "Please wait before requesting another code. If you have reached the limit, wait for the verification to expire.",
  email_unavailable: "Unable to send the verification email. Please try again later.",
};

export function passwordSetupError(error, operation) {
  const code = error?.response?.data?.code;
  if (code === "email_unavailable" && operation === "resend") {
    return "Unable to send a new code. You can try again or use your previous code if it is still valid.";
  }
  if (typeof code === "string" && Object.hasOwn(messages, code)) return messages[code];
  if (!error?.response && operation === "start") return "Could not confirm whether a code was sent. Wait one minute before starting again.";
  if (!error?.response && operation === "resend") return "Could not confirm whether a new code was sent. Wait before retrying; the active code is unknown.";
  if (error?.response?.status === 429) return messages.rate_limited;
  return authErrorKey(error, "Unable to add a password. Please try again.", {
    400: "Please check your input and try again.",
    404: "Adding a password is currently unavailable. Please try again later.",
    503: "Unable to send the verification email. Please try again later.",
  });
}
