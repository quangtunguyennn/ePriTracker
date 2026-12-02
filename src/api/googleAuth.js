import { authErrorKey } from "./authErrors.js";

const nonempty = (value) => typeof value === "string" && value.trim().length > 0;

export function googleResponse(data) {
  if (!data || typeof data !== "object") return null;
  if (data.status === "otp_required") {
    if (!nonempty(data.challengeId) || !nonempty(data.maskedEmail) || data.token != null || data.userRoles != null) return null;
    return { type: "otp", challengeId: data.challengeId, maskedEmail: data.maskedEmail };
  }
  if (data.status != null || !nonempty(data.token) || !Array.isArray(data.userRoles) ||
      !data.userRoles.every((role) => typeof role === "string")) return null;
  return { type: "login", token: data.token, userRoles: data.userRoles };
}

const errorMessages = {
  invalid_otp: "The code is incorrect or expired. Try again or request a new code.",
  challenge_expired: "This verification has expired or was already used. Start Google sign-in again.",
  attempts_exceeded: "No attempts remain. Wait for the verification to expire before starting Google sign-in again.",
  invalid_google_credential: "Google sign-in could not be verified. Please try again.",
  account_unavailable: "This account cannot sign in. Please contact support.",
  link_not_allowed: "Google cannot be linked to this account. Please contact support.",
  google_link_conflict: "Unable to link this Google account. Try Google sign-in again or contact support.",
  rate_limited: "Too many requests. Please wait and try again.",
  google_not_configured: "Google sign-in is unavailable.",
};

export function googleAuthError(error, operation) {
  const code = error?.response?.data?.code;
  if (code === "email_unavailable") {
    return operation === "resend"
      ? "Unable to send a new code. You can try again or use your previous code if it is still valid."
      : "Unable to send the verification email. Please start Google sign-in again.";
  }
  if (typeof code === "string" && Object.hasOwn(errorMessages, code)) return errorMessages[code];
  if (!error?.response && operation === "verify") {
    return "Could not confirm verification. Start Google sign-in again to check whether it succeeded.";
  }
  if (!error?.response && operation === "resend") {
    return "Could not confirm whether a new code was sent. Wait before retrying or start Google sign-in again.";
  }
  return authErrorKey(error, "Google sign-in failed. Please try again.", {
    401: "Google sign-in could not be verified. Please try again.",
    409: "This email already belongs to an existing account. Please sign in with your password.",
    503: "Google sign-in is unavailable.",
  });
}
