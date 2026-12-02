import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BellRing, ChartNoAxesCombined, Sparkles, Target } from "lucide-react";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Brand from "../components/Brand";

const SLIDE = "duration-[1100ms] ease-[cubic-bezier(0.65,0,0.35,1)]";

export default function AuthLayout() {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const isRegister = pathname.startsWith("/register");

  return (
    <div className="user-ui min-h-screen w-full overflow-x-hidden bg-white md:grid md:grid-cols-2">
      <aside
        aria-label={t("Price tracking preview")}
        className={`relative z-10 hidden min-h-screen flex-col justify-between overflow-hidden bg-slate-950 p-6 text-white shadow-2xl transition-transform will-change-transform md:flex ${SLIDE} ${
          isRegister ? "md:translate-x-full md:p-8 lg:p-12" : "md:translate-x-0 md:p-6 lg:px-10"
        }`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(0,180,230,0.28),transparent_38%),radial-gradient(circle_at_90%_85%,rgba(46,125,255,0.18),transparent_40%)]" />
        <div className="pointer-events-none absolute -right-20 top-1/4 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 top-[30%] h-48 w-48 rounded-full border border-white/10" />
        <div className="relative z-10">
          <Brand light />
        </div>

        <div className={`relative z-10 mx-auto w-full max-w-lg ${isRegister ? "py-10" : "py-4"}`}>
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-200">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t("A clearer way to shop online")}
          </p>
          <h2 className={`${isRegister ? "mt-5 text-4xl xl:text-5xl" : "mt-3 text-3xl xl:text-4xl"} font-bold leading-tight tracking-tight`}>
            {t("Shop Smarter, Save Bigger.")}
          </h2>
          <p className={`${isRegister ? "mt-4" : "mt-3"} max-w-md text-base leading-relaxed text-slate-300`}>
            {t("Follow the products you love, choose a price that works for you, and make your next move with confidence.")}
          </p>

          <div className={`${isRegister ? "mt-8 p-5 sm:p-6" : "mt-5 p-4"} rounded-3xl border border-white/15 bg-white/[0.07] shadow-xl backdrop-blur-sm`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-200">{t("PRICE HISTORY")}</p>
                <p className="mt-2 text-lg font-semibold text-white">{t("See the bigger picture")}</p>
              </div>
              <span className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-bold tracking-wider text-slate-300">{t("PREVIEW")}</span>
            </div>
            <svg viewBox="0 0 360 112" className={`${isRegister ? "mt-5 h-28" : "mt-3 h-20"} w-full`} role="img" aria-label={t("Illustrative price history chart")} preserveAspectRatio="none">
              <path d="M0 24H360 M0 56H360 M0 88H360" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 6" />
              <path d="M0 20 L50 33 L95 28 L145 52 L190 45 L240 72 L285 65 L360 92 L360 112 L0 112 Z" fill="rgba(34,211,238,0.12)" />
              <path d="M0 20 L50 33 L95 28 L145 52 L190 45 L240 72 L285 65 L360 92" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="356" cy="90" r="5" fill="#a5f3fc" />
            </svg>
            <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>{t("THEN")}</span>
              <span>{t("OVER TIME")}</span>
              <span>{t("NOW")}</span>
            </div>
          </div>

          <div className={`${isRegister ? "mt-6" : "mt-4"} grid grid-cols-3 gap-3`}>
            {[
              { Icon: ChartNoAxesCombined, label: "Price history" },
              { Icon: Target, label: "Optional target price" },
              { Icon: BellRing, label: "Price alerts" },
            ].map(({ Icon, label }) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                <Icon className="h-5 w-5 text-cyan-200" aria-hidden="true" />
                <p className="mt-2 text-xs font-semibold leading-snug text-slate-200">{t(label)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-sm text-slate-400">
          © {new Date().getFullYear()} ePriTracker. {t("All rights reserved.")}
        </div>
      </aside>

      <main
        className={`relative flex min-h-screen min-w-0 flex-col items-center justify-center bg-white px-5 sm:px-10 md:px-8 lg:px-12 transition-transform will-change-transform ${SLIDE} ${
          isRegister ? "py-20 md:-translate-x-full md:py-16" : "pb-6 pt-20 md:translate-x-0"
        }`}
      >
        <Brand className="absolute left-5 top-5 md:hidden" />
        <LanguageSwitcher className="absolute right-5 top-5 sm:right-8 sm:top-7" />
        <div key={pathname} className="flex w-full justify-center">
          <Outlet />
        </div>
      </main>
    </div>
  );
}