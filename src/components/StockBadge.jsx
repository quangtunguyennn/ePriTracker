import { useTranslation } from "react-i18next";
import { getLocale } from "../i18n";

// "Out of stock" badge: the product is still tracked, the price shown is the last one before it went out of stock
const formatSince = (date) =>
  new Date(date).toLocaleDateString(getLocale(), { month: "short", day: "numeric", year: "numeric" });

/**
 * @param compact Small card (product list): only shows "Out of stock", the out-of-stock date is in the tooltip.
 */
export default function StockBadge({ isInStock, outOfStockSince, compact = false, className = "" }) {
  const { t } = useTranslation();
  if (isInStock !== false) return null;

  const since = outOfStockSince ? " " + t("since {{date}}", { date: formatSince(outOfStockSince) }) : "";

  return (
    <span
      title={`${t("Out of stock")}${since} – ${t("still tracking, price updates automatically when it is back in stock")}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/90 backdrop-blur-md text-[12px] font-medium font-syne text-white shadow-sm whitespace-nowrap ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      {t("Out of stock")}{compact ? "" : since}
    </span>
  );
}
