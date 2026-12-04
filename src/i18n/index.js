// Localization (i18next). TRANSLATION KEY = the English sentence itself: t("Sign in") → English shows the sentence as is,
// Vietnamese is looked up in locales/vi.json (missing translation → English is shown, the UI never breaks).
// New sentence: write t(English sentence) in the component, then add the "English sentence": translation pair to vi.json.
// When changing an English sentence, change its key in vi.json too.
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import vi from "./locales/vi.json";
import { getLanguagePreference, saveLanguagePreference } from "../api/authStorage";

export const LANGUAGES = [
  { code: "en", label: "EN", name: "English" },
  { code: "vi", label: "VI", name: "Tiếng Việt" },
];
export const DEFAULT_LANGUAGE = "en";

const isSupported = (code) => LANGUAGES.some((l) => l.code === code);

/** Previously chosen → reuse it; not chosen → follow the browser language; otherwise English. */
function detectLanguage() {
  const saved = getLanguagePreference();
  if (isSupported(saved)) return saved;
  const browser = (navigator.language || "").toLowerCase();
  return browser.startsWith("vi") ? "vi" : DEFAULT_LANGUAGE;
}

i18n.use(initReactI18next).init({
  resources: { vi: { translation: vi } },
  lng: detectLanguage(),
  fallbackLng: false, // English has no file: missing key → the English sentence itself is returned
  keySeparator: false, // sentences containing "." / ":" are still one key
  nsSeparator: false,
  interpolation: { escapeValue: false }, // React already prevents XSS
  returnEmptyString: false,
});

document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
  saveLanguagePreference(lng);
});

/** Current language ("en" | "vi") – for code that cannot use the hook (axios, number formatting…). */
export const getLanguage = () => (isSupported(i18n.language) ? i18n.language : DEFAULT_LANGUAGE);

export const setLanguage = (code) => {
  if (isSupported(code)) i18n.changeLanguage(code);
};

/** Locale for Intl / toLocaleString in the current language. */
export const getLocale = () => (getLanguage() === "vi" ? "vi-VN" : "en-US");

export default i18n;
