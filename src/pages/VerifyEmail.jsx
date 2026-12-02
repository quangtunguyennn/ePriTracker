import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { resendVerification, verifyEmail } from "../api/authApi";
import { authErrorKey } from "../api/authErrors";
import { withRedirect } from "../utils/redirect";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Brand from "../components/Brand";
import { AlertCircle, ArrowLeft, ArrowRight, Clock3, Loader2, Mail, MailCheck, ShieldCheck } from "lucide-react";

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { t } = useTranslation();
  const emailInput = useRef(null);
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [code, setCode] = useState("");
  const [error, setError] = useState(location.state?.deliveryFailed ? "The account may have been created, but the email could not be sent. Please try resending the code later." : "");
  const [message, setMessage] = useState(location.state?.codeSent ? "Check your email for the verification code." : "");
  const [loading, setLoading] = useState("");
  const loginPath = withRedirect("/login", params.get("redirect"));

  async function submit(event) {
    event.preventDefault();
    setLoading("verify");
    setError("");
    setMessage("");
    try {
      await verifyEmail(email, code);
      navigate(loginPath, { state: { emailVerified: true, registration: location.state?.registration, email } });
    } catch (err) {
      setError(authErrorKey(err, "Unable to verify your email. Please try again.", {
        400: "The code is invalid, expired, already used, or has no attempts left. Please request a new code.",
      }));
    } finally {
      setLoading("");
    }
  }

  async function resend() {
    if (!emailInput.current.reportValidity()) {
      return;
    }
    setLoading("resend");
    setError("");
    setMessage("");
    try {
      await resendVerification(email);
      setMessage("If the account is awaiting verification and eligible, a code will be sent. Please wait one minute between requests.");
    } catch (err) {
      setError(authErrorKey(err, "Unable to send the verification email. Please try again later.", {
        400: "Please check your input and try again.",
        503: "Unable to send the verification email. Please try again later.",
      }));
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="user-ui min-h-screen flex w-full bg-white">
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-slate-900 p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(46,125,255,0.25),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(0,180,230,0.15),transparent_50%)]" />
        <div className="relative z-10">
          <Brand light />
        </div>
        <div className="relative z-10 max-w-md mx-auto">
          <div className="mb-6 inline-flex rounded-2xl border border-white/15 bg-white/10 p-4">
            <ShieldCheck className="h-9 w-9 text-indigo-200" aria-hidden="true" />
          </div>
          <h2 className="text-4xl font-bold leading-tight tracking-tight">{t("One last step to get started.")}</h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-400">{t("Verify your email to finish setting up your account.")}</p>
        </div>
        <div className="relative z-10 text-sm text-slate-500">
          © {new Date().getFullYear()} ePriTracker. {t("All rights reserved.")}
        </div>
      </div>

      <main className="relative flex flex-1 items-center justify-center px-6 pb-10 pt-24 sm:px-12">
        <Brand className="absolute left-6 top-6 lg:hidden" />
        <LanguageSwitcher className="absolute top-6 right-6" />
        <div className="w-full max-w-md anim-page">
          <div className="mb-8">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <MailCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t("Verify your email")}</h1>
            <p className="mt-3 leading-relaxed text-slate-500">{t("Enter the 6-digit code to confirm your email address.")}</p>
          </div>

          <form onSubmit={submit} className="space-y-6" aria-busy={!!loading}>
            {message && (
              <div role="status" className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-relaxed text-indigo-800">
                <MailCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>{t(message)}</p>
              </div>
            )}
            {error && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p>{t(error)}</p>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="verification-email" className="block text-sm font-semibold text-slate-700">{t("Email")}</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input id="verification-email" ref={emailInput} type="email" required maxLength={255} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-slate-900 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20" />
              </div>
              <p className="text-xs leading-relaxed text-slate-500">{t("You can change this email to request a code for another account.")}</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="verification-code" className="block text-sm font-semibold text-slate-700">{t("Verification code")}</label>
              <input id="verification-code" type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code}
                onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" placeholder="000000"
                className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center font-mono text-2xl font-semibold tracking-[0.3em] text-slate-900 placeholder:text-slate-300 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20" />
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                {t("The code is valid for 10 minutes.")}
              </p>
            </div>

            <button type="submit" disabled={!!loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70">
              {loading === "verify" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              {t("Verify email")}
            </button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">{t("Didn't receive a code?")}</p>
              <button type="button" disabled={!!loading} onClick={resend} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 focus:outline-none focus:underline disabled:cursor-not-allowed disabled:opacity-70">
                {loading === "resend" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {t("Resend code")}
              </button>
              <p className="mt-2 text-xs text-slate-500">{t("Please wait one minute between requests.")}</p>
            </div>
            <Link to={loginPath} className="flex items-center justify-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("Back to sign in")}
            </Link>
          </form>
        </div>
      </main>
    </div>
  );
}
