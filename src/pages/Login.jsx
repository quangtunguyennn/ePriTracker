import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { login } from "../api/authApi";
import { authErrorKey } from "../api/authErrors";
import { saveAuth } from "../api/authStorage";
import { safeRedirect, withRedirect } from "../utils/redirect";
import GoogleSignIn from "../components/GoogleSignIn";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";

export default function Login() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));

  const finishLogin = ({ token, userRoles }) => {
    saveAuth(token, userRoles);
    const destination = userRoles?.includes("Admin") ? "/admin" : (redirect ?? "/");
    const nextState = location.state?.productLink
      ? { productLink: location.state.productLink }
      : undefined;
    navigate(destination, { state: nextState });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      finishLogin(await login(email, password));
    } catch (err) {
      setError(authErrorKey(err, "Unable to sign in. Please try again.", {
        401: "Incorrect email or password.",
        400: "Please check your input and try again.",
      }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <header className="mb-5 text-center lg:text-left">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">{t("Sign In")}</h1>
        <p className="text-slate-500">{t("Welcome back! Please enter your details.")}</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {location.state?.emailVerified && (
          <p role="status" className="text-sm text-green-700">
            {t(location.state.registration ? "Registration complete. You can now sign in." : "Email verified. You can now sign in.")}
          </p>
        )}
        {location.state?.passwordChange === "changed" && (
          <p role="status" className="text-sm text-green-700">{t("Your password was changed. Please sign in again.")}</p>
        )}
        {location.state?.passwordChange === "uncertain" && (
          <p role="alert" className="text-sm text-amber-700">{t("We could not confirm whether your password changed. Sign in with your new password; if it does not work, try your previous password.")}</p>
        )}
        {error && (
          <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4 text-sm text-red-600">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p>{t(error)}</p>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">{t("Email")}</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              className="block w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20"
              placeholder="admin@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">{t("Password")}</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              className="block w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-11 text-slate-900 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20"
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={t(showPassword ? "Hide password" : "Show password")}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              {showPassword
                ? <EyeOff className="h-5 w-5" aria-hidden="true" />
                : <Eye className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500" />
            {t("Remember me")}
          </label>
          <Link to="/forgot-password" className="text-sm font-medium text-orange-700 transition hover:text-orange-800">
            {t("Forgot password?")}
          </Link>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />{t("Authenticating...")}</>
          ) : t("Sign in")}
        </button>

        <GoogleSignIn onLogin={finishLogin} onError={setError} />

        <p className="pt-1 text-center text-sm text-slate-500">
          {t("Don't have an account?")}{" "}
          <Link to={withRedirect("/register", redirect)} className="font-semibold text-orange-700 transition hover:text-orange-800">
            {t("Sign up")}
          </Link>
        </p>

        <div className="flex items-center gap-3 pt-1">
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-xs uppercase tracking-wider text-slate-400">{t("or")}</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <Link
          to={redirect ?? "/events"}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
        >
          {t("Continue as guest")}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </form>
    </div>
  );
}
