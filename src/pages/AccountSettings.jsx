import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getMe, resendPasswordSetup, startPasswordSetup, verifyPasswordSetup } from "../api/authApi";
import { clearAuth, getToken } from "../api/authStorage";
import { passwordSetupError, validAccount, validNewPassword, validPasswordChallenge } from "../api/passwordSetup";
import { withRedirect } from "../utils/redirect";
import ProfileSettings from "./account/ProfileSettings";
import PasswordChange from "./account/PasswordChange";

const accountRequest = { timeout: 20000 };

export default function AccountSettings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const mounted = useRef(false);
  const busy = useRef(false);
  const [account, setAccount] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState("account");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [needsStatusCheck, setNeedsStatusCheck] = useState(false);
  const [completed, setCompleted] = useState(false);

  const signInAgain = useCallback(() => {
    clearAuth();
    navigate(withRedirect("/login", "/settings"), { replace: true });
  }, [navigate]);

  const finishPasswordChange = useCallback((result) => {
    clearAuth();
    navigate(withRedirect("/login", "/settings"), { replace: true, state: { passwordChange: result } });
  }, [navigate]);

  const checkAccount = useCallback(async (reason = "load") => {
    try {
      const result = await getMe(accountRequest);
      if (!mounted.current) return null;
      if (!validAccount(result)) {
        console.error("Unable to load account settings: invalid account response.");
        setError("Unable to load account settings. Please try again.");
        if (reason !== "load") setNeedsStatusCheck(true);
        return null;
      }
      setAccount(result);
      setNeedsStatusCheck(false);
      if (result.hasPassword) {
        setChallenge(null);
        setCode("");
        setPassword("");
        setConfirmation("");
        setBlocked(false);
        if (reason === "confirmed") setMessage("Password added. You can now sign in with your email and password or Google.");
        else if (reason !== "load") setMessage("A password is now set for this account. If you did not set it, contact support.");
      } else if (reason === "confirmed") {
        setError("The password was added, but the account status could not be confirmed. Check the status again.");
        setNeedsStatusCheck(true);
      } else if (reason !== "load") {
        setMessage("No password is currently set. You can try again if your verification is still valid.");
      }
      return result;
    } catch (err) {
      if (!mounted.current) return null;
      if ([401, 404].includes(err.response?.status)) {
        signInAgain();
      } else {
        setError("Unable to check your account status. Please try again.");
        if (reason !== "load") setNeedsStatusCheck(true);
      }
      return null;
    }
  }, [signInAgain]);

  useEffect(() => {
    mounted.current = true;
    if (!getToken()) {
      navigate(withRedirect("/login", "/settings"), { replace: true });
    } else {
      checkAccount().finally(() => { if (mounted.current) setLoading(""); });
    }
    return () => { mounted.current = false; };
  }, [checkAccount, navigate]);

  async function refreshStatus(reason = "check") {
    if (busy.current) return;
    busy.current = true;
    setLoading("account");
    setError("");
    setMessage("");
    try {
      await checkAccount(reason);
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function handleFailure(err, operation) {
    if (err.response?.status === 401) {
      signInAgain();
      return;
    }
    const errorCode = err.response?.data?.code;
    if ((operation === "verify" && !err.response) || ["password_exists", "concurrent_request"].includes(errorCode)) {
      setError("");
      setNeedsStatusCheck(true);
      await checkAccount("check");
      return;
    }
    setError(passwordSetupError(err, operation));
    if (errorCode === "challenge_expired") {
      setChallenge(null);
      setCode("");
      setPassword("");
      setConfirmation("");
      setBlocked(false);
    } else if (errorCode === "attempts_exceeded") {
      setBlocked(true);
    }
  }

  async function start() {
    if (busy.current) return;
    busy.current = true;
    setLoading("start");
    setError("");
    setMessage("");
    try {
      const result = await startPasswordSetup();
      if (!mounted.current) return;
      if (!validPasswordChallenge(result)) {
        setError("Could not confirm whether a code was sent. Wait one minute before starting again.");
        return;
      }
      setChallenge({ challengeId: result.challengeId, maskedEmail: result.maskedEmail });
      setCode("");
      setPassword("");
      setConfirmation("");
      setBlocked(false);
      setMessage("Check your email for the verification code.");
    } catch (err) {
      if (mounted.current) await handleFailure(err, "start");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function resend() {
    if (busy.current || blocked || needsStatusCheck) return;
    busy.current = true;
    setLoading("resend");
    setError("");
    setMessage("");
    try {
      const result = await resendPasswordSetup(challenge.challengeId);
      if (!mounted.current) return;
      if (result?.status !== "otp_sent") {
        setError("Could not confirm whether a new code was sent. Wait before retrying; the active code is unknown.");
      } else {
        setCode("");
        setMessage("A new verification code was sent. The previous code no longer works.");
      }
    } catch (err) {
      if (mounted.current) await handleFailure(err, "resend");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy.current || blocked || needsStatusCheck) return;
    if (!/^[0-9]{6}$/.test(code)) {
      setError("Enter a 6-digit verification code.");
      return;
    }
    if (!validNewPassword(password)) {
      setError("Password must contain 8 to 256 characters and cannot be blank.");
      return;
    }
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    busy.current = true;
    setLoading("verify");
    setError("");
    setMessage("");
    try {
      const result = await verifyPasswordSetup(challenge.challengeId, code, password);
      if (!mounted.current) return;
      if (result?.status === "password_added") {
        setCompleted(true);
        setCode("");
        setPassword("");
        setConfirmation("");
        setChallenge(null);
        setNeedsStatusCheck(true);
        await checkAccount("confirmed");
      } else {
        setNeedsStatusCheck(true);
        await checkAccount("check");
      }
    } catch (err) {
      if (mounted.current) await handleFailure(err, "verify");
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  function cancel() {
    setChallenge(null);
    setCode("");
    setPassword("");
    setConfirmation("");
    setBlocked(false);
    setError("");
    setMessage("");
  }

  const admin = account?.roles?.includes("Admin");
  const disabled = !!loading || blocked || needsStatusCheck;

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <Link to="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">{t("Back to home")}</Link>
      <h1 className="mt-4 text-3xl font-bold text-slate-900">{t("Account settings")}</h1>
      {account && <ProfileSettings account={account} onSessionExpired={signInAgain} onUpdated={(updated) => {
        setAccount(updated);
        window.dispatchEvent(new CustomEvent("account-profile-updated", { detail: updated }));
      }} />}
      <section className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-busy={!!loading}>
        <h2 className="text-xl font-semibold text-slate-900">{t("Password sign-in")}</h2>
        {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{t(message)}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
        {loading === "account" && <p className="text-sm text-slate-500">{t("Loading...")}</p>}
        {needsStatusCheck && (
          <button type="button" disabled={!!loading} onClick={() => refreshStatus(completed ? "confirmed" : "check")}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60">
            {t("Check account status")}
          </button>
        )}
        {!account && !loading && !needsStatusCheck && (
          <button type="button" onClick={() => refreshStatus("load")} className="text-sm font-medium text-indigo-600">
            {t("Try again")}
          </button>
        )}
        {account && !challenge && !needsStatusCheck && (
          account.hasPassword ? (
            admin || !account.roles.includes("User") ? (
              <p className="text-sm text-slate-600">{t("Password changes are not available for this account.")}</p>
            ) : (
              <PasswordChange onSessionExpired={signInAgain} onSignedOut={finishPasswordChange} onRefreshAccount={() => refreshStatus("load")} />
            )
          ) : admin ? (
            <p className="text-sm text-slate-600">{t("Adding a password is not available for this account. Please contact support.")}</p>
          ) : (
            <>
              <p className="text-sm text-slate-600">{t("Add a password to sign in with your email as well as Google. We will send a verification code to your email.")}</p>
              <button type="button" disabled={!!loading || completed} onClick={start}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">
                {t(loading === "start" ? "Sending..." : "Add password")}
              </button>
            </>
          )
        )}
        {challenge && (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-600">{t("Enter the code sent to {{email}}.", { email: challenge.maskedEmail })}</p>
            <div className="space-y-1">
              <label htmlFor="password-setup-code" className="block text-sm font-medium text-slate-700">{t("Verification code")}</label>
              <input id="password-setup-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                value={code} onChange={(event) => setCode(event.target.value)} disabled={disabled}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 font-mono disabled:opacity-60" />
            </div>
            <div className="space-y-1">
              <label htmlFor="new-password" className="block text-sm font-medium text-slate-700">{t("New password")}</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={256}
                value={password} onChange={(event) => setPassword(event.target.value)} disabled={disabled}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 disabled:opacity-60" />
            </div>
            <div className="space-y-1">
              <label htmlFor="confirm-new-password" className="block text-sm font-medium text-slate-700">{t("Confirm new password")}</label>
              <input id="confirm-new-password" type="password" autoComplete="new-password" minLength={8} maxLength={256}
                value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={disabled}
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 disabled:opacity-60" />
            </div>
            <p className="text-xs text-slate-500">{t("The code is valid for 10 minutes.")} {t("Please wait one minute between requests.")}</p>
            <button type="submit" disabled={disabled} className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">
              {t(loading === "verify" ? "Verifying..." : "Verify and add password")}
            </button>
            <div className="flex flex-wrap justify-between gap-3 text-sm">
              <button type="button" disabled={disabled} onClick={resend} className="font-medium text-indigo-600 disabled:opacity-60">
                {t(loading === "resend" ? "Sending..." : "Resend code")}
              </button>
              <button type="button" disabled={!!loading || needsStatusCheck} onClick={cancel} className="font-medium text-slate-600 disabled:opacity-60">
                {t("Start again")}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
