import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Brand({ light = false, className = "", imageClassName = "" }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/"
      aria-label={t("ePriTracker home")}
      className={`inline-flex shrink-0 items-center ${className}`}
    >
      <img
        src="/epritracker-logo.png"
        alt=""
        className={`h-10 w-44 object-contain sm:h-11 sm:w-48 ${light ? "rounded-lg ring-1 ring-white/15" : ""} ${imageClassName}`}
      />
    </Link>
  );
}