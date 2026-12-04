import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { register } from "../api/authApi";
import { authErrorKey } from "../api/authErrors";
import { saveAuth } from "../api/authStorage";
import { safeRedirect, withRedirect } from "../utils/redirect";
import { useTranslation } from "react-i18next";
import GoogleSignIn from "../components/GoogleSignIn";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  User
} from "lucide-react";

export default function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { t } = useTranslation();
  // Keep the page the visitor was on (e.g. after clicking "Track Deal") through sign-up → sign-in
  const [searchParams] = useSearchParams();
  const loginPath = withRedirect("/login", searchParams.get("redirect"));
  const redirect = safeRedirect(searchParams.get("redirect"));

  const finishLogin = ({ token, userRoles }) => {
    saveAuth(token, userRoles);
    navigate(userRoles?.includes("Admin") ? "/admin" : (redirect ?? "/"));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Call the sign-up API
      await register({ firstName, lastName, email, password });

      navigate(withRedirect("/verify-email", redirect), { state: { email, codeSent: true, registration: true } });

    } catch (err) {
      if (err.response?.status === 503) {
        navigate(withRedirect("/verify-email", searchParams.get("redirect")), {
          state: { email, deliveryFailed: true, registration: true },
        });
        return;
      }
      setError(authErrorKey(err, "Registration failed. Please try again.", {
        400: "The email may already be in use or the information is invalid. Check your details, verify your email, or sign in with your password or Google.",
      }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md">
          {/* Header Form */}
          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">{t("Create an Account")}</h2>
            <p className="text-slate-500">
              {t("Enter your details to get started with ePriTracker.")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-3 p-4 bg-red-50/50 border border-red-200 text-red-600 rounded-xl text-sm animate-in fade-in slide-in-from-top-2 duration-300">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{t(error)}</p>
              </div>
            )}

            {/* Name Inputs (Side by side on desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* First Name */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  {t("First Name")}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 outline-none transition-all duration-200"
                    placeholder="John"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
              </div>

              {/* Last Name */}
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  {t("Last Name")}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 outline-none transition-all duration-200"
                    placeholder="Doe"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Email Input */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {t("Email")}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type="email"
                  required
                  maxLength={255}
                  className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 outline-none transition-all duration-200"
                  placeholder="admin@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {t("Password")}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={256}
                  className="block w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 outline-none transition-all duration-200 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="relative w-full flex justify-center items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed mt-4"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{t("Creating Account...")}</span>
                </>
              ) : (
                <span>{t("Sign up")}</span>
              )}
            </button>

            <GoogleSignIn onLogin={finishLogin} onError={setError} />

            {/* Login Link */}
            <div className="text-center pt-2">
              <span className="text-sm text-slate-500">{t("Already have an account?")} </span>
              <Link
                to={loginPath}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                {t("Sign in here")}
              </Link>
            </div>
      </form>
    </div>
  );
}