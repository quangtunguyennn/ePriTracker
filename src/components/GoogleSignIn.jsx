import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { googleConfig, googleLogin, resendGoogle, verifyGoogle } from "../api/authApi";
import { authErrorKey } from "../api/authErrors";
import { googleAuthError, googleResponse } from "../api/googleAuth";

let scriptPromise;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => {
        if (window.google?.accounts?.id) {
          resolve();
        } else {
          script.remove();
          reject(new Error("Google Identity Services is unavailable"));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Google script failed to load"));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      scriptPromise = null;
      throw error;
    });
  }
  return scriptPromise;
}

export default function GoogleSignIn({ onLogin, onError }) {
  const container = useRef(null);
  const callbacks = useRef({ onLogin, onError });
  callbacks.current = { onLogin, onError };
  const busy = useRef(false);
  const mounted = useRef(false);
  const [unavailable, setUnavailable] = useState("");
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState("");
  const [blocked, setBlocked] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      setReady(false);
      setUnavailable("");
      container.current?.replaceChildren();
      let config;
      try {
        config = await googleConfig();
      } catch (error) {
        if (active) setUnavailable(authErrorKey(error, "Google sign-in is unavailable.", {
          503: "Google sign-in is unavailable.",
        }));
        return;
      }
      if (!active) return;
      if (typeof config.clientId !== "string" || !config.clientId.trim()) {
        if (active) setUnavailable("Google sign-in is unavailable.");
        return;
      }
      try {
        await loadGoogle();
        if (!active || !container.current) return;
        window.google.accounts.id.initialize({
          client_id: config.clientId,
          callback: async ({ credential }) => {
            if (busy.current) return;
            busy.current = true;
            setLoading("login");
            callbacks.current.onError("");
            try {
              const result = googleResponse(await googleLogin(credential));
              if (!active) return;
              if (result?.type === "login") {
                callbacks.current.onLogin(result);
              } else if (result?.type === "otp") {
                setChallenge(result);
                setCode("");
                setError("");
                setMessage("Check your email for the verification code.");
                setBlocked(false);
              } else {
                console.error("Google sign-in returned an invalid response.");
                callbacks.current.onError("Google sign-in failed. Please try again.");
              }
            } catch (error) {
              if (active) callbacks.current.onError(googleAuthError(error, "login"));
            } finally {
              busy.current = false;
              if (mounted.current) setLoading("");
            }
          },
        });
        container.current.replaceChildren();
        window.google.accounts.id.renderButton(container.current, { theme: "outline", size: "large" });
        setReady(true);
      } catch {
        if (active) setUnavailable("Unable to load Google sign-in. Check your connection and try again.");
      }
    }
    init();
    return () => { active = false; };
  }, [t, attempt]);

  async function submitCode() {
    if (busy.current || blocked || !/^[0-9]{6}$/.test(code)) {
      if (!busy.current && !blocked) setError("Enter a 6-digit verification code.");
      return;
    }
    busy.current = true;
    setLoading("verify");
    setError("");
    setMessage("");
    try {
      const result = googleResponse(await verifyGoogle(challenge.challengeId, code));
      if (!mounted.current) return;
      if (result?.type !== "login") {
        setError("Could not confirm verification. Start Google sign-in again to check whether it succeeded.");
        setBlocked(true);
      } else {
        callbacks.current.onLogin(result);
      }
    } catch (err) {
      if (!mounted.current) return;
      setError(googleAuthError(err, "verify"));
      if (["challenge_expired", "attempts_exceeded", "google_link_conflict"].includes(err.response?.data?.code) || !err.response) {
        setBlocked(true);
      }
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  async function resendCode() {
    if (busy.current || blocked) return;
    busy.current = true;
    setLoading("resend");
    setError("");
    setMessage("");
    try {
      const result = await resendGoogle(challenge.challengeId);
      if (!mounted.current) return;
      if (result?.status !== "otp_sent") {
        setError("Could not confirm whether a new code was sent. Wait before retrying or start Google sign-in again.");
      } else {
        setCode("");
        setMessage("A new verification code was sent. The previous code no longer works.");
      }
    } catch (err) {
      if (!mounted.current) return;
      setError(googleAuthError(err, "resend"));
      if (["challenge_expired", "attempts_exceeded", "google_link_conflict"].includes(err.response?.data?.code)) {
        setBlocked(true);
      }
    } finally {
      busy.current = false;
      if (mounted.current) setLoading("");
    }
  }

  function restart() {
    setChallenge(null);
    setCode("");
    setError("");
    setMessage("");
    setBlocked(false);
    callbacks.current.onError("");
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={container} hidden={!!challenge || !!loading} />
      {!challenge && (!ready || !!loading) && (
        <button type="button" disabled className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-400">
          {t("Sign in with Google")}
        </button>
      )}
      {!challenge && unavailable && (
        <>
          <p role="status" className="text-center text-sm text-slate-500">{t(unavailable)}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className="text-sm text-indigo-600 hover:text-indigo-700">
            {t("Try again")}
          </button>
        </>
      )}
      {challenge && (
        <div className="w-full space-y-3 rounded-xl border border-slate-200 p-4" aria-busy={!!loading}>
          <p className="text-sm font-semibold text-slate-900">{t("Verify your Google sign-in")}</p>
          <p className="text-sm text-slate-600">{t("Enter the code sent to {{email}}.", { email: challenge.maskedEmail })}</p>
          <p className="text-sm text-slate-600">{t("If you already have an account with this email, verification links it to Google so you can use both sign-in methods.")}</p>
          {message && <p role="status" className="text-sm text-green-700">{t(message)}</p>}
          {error && <p role="alert" className="text-sm text-red-600">{t(error)}</p>}
          <label htmlFor="google-verification-code" className="block text-sm font-medium text-slate-700">{t("Verification code")}</label>
          <input id="google-verification-code" type="text" inputMode="numeric" autoComplete="one-time-code"
            maxLength={6} value={code} disabled={!!loading || blocked} onChange={(event) => setCode(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submitCode(); } }}
            className="w-full rounded-xl border border-slate-200 px-4 py-2 text-center font-mono tracking-widest disabled:opacity-60" />
          <p className="text-xs text-slate-500">{t("The code is valid for 10 minutes.")} {t("Please wait one minute between requests.")}</p>
          <button type="button" disabled={!!loading || blocked} onClick={submitCode}
            className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {t(loading === "verify" ? "Verifying..." : "Verify email")}
          </button>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <button type="button" disabled={!!loading || blocked} onClick={resendCode} className="font-medium text-indigo-600 disabled:opacity-60">
              {t(loading === "resend" ? "Sending..." : "Resend code")}
            </button>
            <button type="button" disabled={!!loading} onClick={restart} className="font-medium text-slate-600 disabled:opacity-60">
              {t("Start Google sign-in again")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
