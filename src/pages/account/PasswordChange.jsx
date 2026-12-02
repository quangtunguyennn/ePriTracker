import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { resendPasswordChange, startPasswordChange, verifyPasswordChange } from "../../api/authApi";
import { passwordChangeError, passwordChangeOutcomeUnknown, retryAfterMs } from "../../api/accountSettings";
import { validNewPassword, validPasswordChallenge } from "../../api/passwordSetup";

const inputClass = "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:opacity-60";

export default function PasswordChange({ onSessionExpired, onSignedOut, onRefreshAccount }) {
  const { t } = useTranslation();
  const [currentPassword, setCurrentPassword] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [mustResend, setMustResend] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [rateLimitAt, setRateLimitAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const busy = useRef(false);
  const mounted = useRef(false);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (now >= Math.max(resendAt, rateLimitAt)) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [now, resendAt, rateLimitAt]);

  function waitUntil(setter, ms) {
    const current = Date.now();
    setNow(current);
    setter(current + ms);
  }

  function reset() {
    setChallenge(null);
    setCurrentPassword("");
    setCode("");
    setPassword("");
    setConfirmation("");
    setMustResend(false);
    setBlocked(false);
    setError("");
    setMessage("");
  }

  function handleError(err, operation) {
    const status = err.response?.status;
    const errorCode = err.response?.data?.code;
    if (operation === "verify" && passwordChangeOutcomeUnknown(err)) {
      onSignedOut("uncertain");
      return;
    }
    if (status === 401) {
      onSessionExpired();
      return;
    }
    if (!mounted.current) return;
    if (status === 429) waitUntil(setRateLimitAt, retryAfterMs(err.response?.headers?.["retry-after"]));
    if (operation === "start" && status >= 500) waitUntil(setRateLimitAt, 60000);
    if (operation === "resend" && (!err.response || status >= 500)) {
      setMustResend(true);
      setCode("");
      waitUntil(setResendAt, 60000);
    }
    if (errorCode === "delivery_uncertain" && challenge) {
      setMustResend(true);
      setCode("");
      waitUntil(setResendAt, 60000);
    }
    if (["challenge_expired", "credentials_changed", "concurrent_request", "password_not_set"].includes(errorCode)) {
      reset();
      setError(passwordChangeError(err));
      if (["credentials_changed", "concurrent_request", "password_not_set"].includes(errorCode)) onRefreshAccount();
      return;
    }
    if (errorCode === "attempts_exceeded") setBlocked(true);
    if ((!err.response || errorCode === "delivery_uncertain") && operation === "start") {
      waitUntil(setRateLimitAt, 60000);
      setError("Could not confirm whether a code was sent. Wait one minute before starting again.");
    } else if (!err.response && operation === "resend") {
      setError("Could not confirm whether a new code was sent. Request another code before verifying.");
    } else {
      setError(passwordChangeError(err));
    }
  }

  async function start(event) {
    event.preventDefault();
    if (busy.current || now < rateLimitAt || !currentPassword) return;
    busy.current = true;
    setLoading("start");
    setError("");
    setMessage("");
    const submittedPassword = currentPassword;
    setCurrentPassword("");
    try {
      const result = await startPasswordChange(submittedPassword);
      if (!mounted.current) return;
      if (!validPasswordChallenge(result)) {
        waitUntil(setRateLimitAt, 60000);
        setError("Could not confirm whether a code was sent. Wait one minute before starting again.");
        return;
      }
      setChallenge({ challengeId: result.challengeId, maskedEmail: result.maskedEmail });
      setCode("");
      setMustResend(false);
      waitUntil(setResendAt, 60000);
      setMessage("Check your email for the verification code.");
    } catch (err) {
      handleError(err, "start");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function resend() {
    if (busy.current || blocked || now < Math.max(resendAt, rateLimitAt)) return;
    busy.current = true;
    setLoading("resend");
    setError("");
    setMessage("");
    try {
      const result = await resendPasswordChange(challenge.challengeId);
      if (!mounted.current) return;
      setCode("");
      waitUntil(setResendAt, 60000);
      if (result?.status !== "otp_sent") {
        setMustResend(true);
        setError("Could not confirm whether a new code was sent. Request another code before verifying.");
        return;
      }
      setMustResend(false);
      setMessage("A new verification code was sent. The previous code no longer works.");
    } catch (err) {
      handleError(err, "resend");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function verify(event) {
    event.preventDefault();
    if (busy.current || blocked || mustResend || now < rateLimitAt) return;
    if (!/^[0-9]{6}$/.test(code)) { setError("Enter a 6-digit verification code."); return; }
    if (!validNewPassword(password)) { setError("Password must contain 8 to 256 characters and cannot be blank."); return; }
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    busy.current = true;
    setLoading("verify");
    setError("");
    setMessage("");
    try {
      const result = await verifyPasswordChange(challenge.challengeId, code, password);
      onSignedOut(result?.status === "password_changed" ? "changed" : "uncertain");
    } catch (err) {
      handleError(err, "verify");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  const rateLimited = now < rateLimitAt;
  const resendSeconds = Math.max(0, Math.ceil((Math.max(resendAt, rateLimitAt) - now) / 1000));
  const disabled = !!loading || blocked || rateLimited;

  return <div className="space-y-4">
    <p className="text-sm text-slate-600">{t("Verify your current password and an email code to change your password. You will be signed out on all devices.")}</p>
    {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{t(message)}</p>}
    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
    {rateLimited && <p role="status" className="text-sm text-slate-600">{t("Try again in {{seconds}}s", { seconds: Math.ceil((rateLimitAt - now) / 1000) })}</p>}
    {!challenge ? <form onSubmit={start} className="space-y-4" aria-busy={!!loading}>
      <div className="space-y-1">
        <label htmlFor="current-password" className="block text-sm font-medium text-slate-700">{t("Current password")}</label>
        <input id="current-password" type="password" autoComplete="current-password" maxLength={256} required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} disabled={disabled} className={inputClass} />
      </div>
      <button type="submit" disabled={disabled || !currentPassword} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">{t(loading === "start" ? "Sending..." : "Send verification code")}</button>
      {blocked && <button type="button" onClick={reset} className="ml-3 text-sm font-medium text-slate-600">{t("Start again")}</button>}
    </form> : <form onSubmit={verify} className="space-y-4" aria-busy={!!loading}>
      <p className="text-sm text-slate-600">{t("Enter the code sent to {{email}}.", { email: challenge.maskedEmail })}</p>
      <div className="space-y-1">
        <label htmlFor="password-change-code" className="block text-sm font-medium text-slate-700">{t("Verification code")}</label>
        <input id="password-change-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} disabled={disabled || mustResend} className={`${inputClass} font-mono`} />
      </div>
      <div className="space-y-1">
        <label htmlFor="change-new-password" className="block text-sm font-medium text-slate-700">{t("New password")}</label>
        <input id="change-new-password" type="password" autoComplete="new-password" minLength={8} maxLength={256} value={password} onChange={(e) => setPassword(e.target.value)} disabled={disabled || mustResend} className={inputClass} />
      </div>
      <div className="space-y-1">
        <label htmlFor="change-confirm-password" className="block text-sm font-medium text-slate-700">{t("Confirm new password")}</label>
        <input id="change-confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={256} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} disabled={disabled || mustResend} className={inputClass} />
      </div>
      <p className="text-xs text-slate-500">{t("The code is valid for 10 minutes.")} {t("Please wait one minute between requests.")}</p>
      <button type="submit" disabled={disabled || mustResend} className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">{t(loading === "verify" ? "Verifying..." : "Verify and change password")}</button>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <button type="button" disabled={disabled || resendSeconds > 0} onClick={resend} className="font-medium text-indigo-600 disabled:opacity-60">
          {loading === "resend" ? t("Sending...") : resendSeconds > 0 ? t("Resend code in {{seconds}}s", { seconds: resendSeconds }) : t("Resend code")}
        </button>
        <button type="button" disabled={!!loading} onClick={reset} className="font-medium text-slate-600 disabled:opacity-60">{t("Start again")}</button>
      </div>
    </form>}
  </div>;
}
