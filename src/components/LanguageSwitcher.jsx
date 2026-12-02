import { useTranslation } from "react-i18next";
import { LANGUAGES, setLanguage } from "../i18n";

function LanguageFlag({ code }) {
  if (code === "vi") {
    return (
      <svg viewBox="0 0 30 20" className="h-full w-full" aria-hidden="true">
        <rect width="30" height="20" fill="#da251d" />
        <polygon
          points="15,4 16.35,8.15 20.71,8.15 17.18,10.71 18.53,14.85 15,12.29 11.47,14.85 12.82,10.71 9.29,8.15 13.65,8.15"
          fill="#ff0"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 30 20" className="h-full w-full" aria-hidden="true">
      <rect width="30" height="20" fill="#012169" />
      <path d="m0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4.5" />
      <path d="m0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="1.8" />
      <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6.5" />
      <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.3" />
    </svg>
  );
}

export default function LanguageSwitcher({ className = "" }) {
  const { i18n, t } = useTranslation();
  const current = i18n.language;

  return (
    <div
      role="group"
      aria-label={t("Language")}
      className={`inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-white p-1 shadow-sm ${className}`}
    >
      {LANGUAGES.map(({ code, name }) => {
        const active = current === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            aria-pressed={active}
            aria-label={name}
            title={name}
            lang={code}
            className={`grid h-8 w-9 cursor-pointer place-items-center rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-1 ${
              active ? "bg-slate-900" : "hover:bg-slate-100"
            }`}
          >
            <span className="block h-4 w-6 overflow-hidden rounded-[3px] border border-black/10 shadow-sm">
              <LanguageFlag code={code} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
