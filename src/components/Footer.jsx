import { ArrowRight, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Brand from "./Brand";

const navigationLinks = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About Us" },
  { to: "/products", label: "Price Tracker" },
  { to: "/events", label: "Events" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
];

export default function Footer() {
  const { t } = useTranslation();
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();

  return (
    <footer className="relative isolate overflow-hidden border-t border-white/10 bg-gradient-to-br from-brand-navy via-brand-navy to-slate-950 text-white">
      <div className="pointer-events-none absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-brand-blue/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 left-1/4 -z-10 h-80 w-80 rounded-full bg-brand-cyan/10 blur-3xl" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-cyan/70 to-transparent" />

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 sm:py-14 md:grid-cols-2 lg:grid-cols-3 lg:gap-14 lg:px-8 lg:py-16">
        <section className="min-w-0 md:col-span-2 lg:col-span-1">
          <div className="mb-5 inline-flex rounded-xl bg-white p-1.5 shadow-lg shadow-black/10 ring-1 ring-white/70">
            <Brand imageClassName="h-9 w-40 sm:h-10 sm:w-44" />
          </div>
          <h2 className="font-urbanist text-2xl font-bold tracking-tight sm:text-3xl">
            {t("Track Prices Automagically.")}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
            {t("ePriTracker helps you follow product prices, see the latest updates, and keep your target prices in one place.")}
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-cyan px-5 py-2.5 text-sm font-bold text-brand-navy shadow-lg shadow-brand-cyan/15 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
          >
            {t("Start Tracking Now!")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        <nav aria-label={t("Explore")} className="min-w-0">
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-white">
            {t("Explore")}
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3">
            {navigationLinks.map(({ to, label }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="inline-flex min-h-8 items-center text-sm text-slate-300 transition-colors hover:text-brand-cyan focus:outline-none focus-visible:text-brand-cyan focus-visible:underline"
                >
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section className="min-w-0">
          <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-white">
            {t("Support")}
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-6 text-slate-300">
            {t("Have a question about tracking prices or using ePriTracker? We'd be glad to hear from you.")}
          </p>
          <Link
            to="/contact"
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-brand-cyan transition-colors hover:text-white focus:outline-none focus-visible:underline"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            {t("Get in touch")}
          </Link>
          {contactEmail && (
            <div>
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(t("ePriTracker support request"))}`}
                className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-lg text-sm text-slate-300 transition-colors hover:text-brand-cyan focus:outline-none focus-visible:underline"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="break-all">{contactEmail}</span>
              </a>
            </div>
          )}
        </section>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-center text-xs text-slate-400 sm:px-8 md:flex-row md:items-center md:justify-between md:text-left">
          <p>© {new Date().getFullYear()} ePriTracker. {t("All rights reserved.")}</p>
          <p>{t("Shop Smarter, Save Bigger.")}</p>
        </div>
      </div>
    </footer>
  );
}
