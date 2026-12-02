import { useTranslation } from "react-i18next";
import { getLastPage } from "../utils/pagination";

export default function Pagination({ page, pageSize, total, onPageChange }) {
  const { t } = useTranslation();
  const totalPages = getLastPage(total, pageSize);
  if (totalPages <= 1) return null;

  const buttonClass = "rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500";
  return (
    <nav aria-label={t("Pagination")} className="mt-6 flex items-center justify-center gap-4 font-ggf">
      <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>{t("Previous")}</button>
      <span aria-live="polite" className="text-sm text-gray-700">{t("Page {{page}} of {{totalPages}}", { page, totalPages })}</span>
      <button type="button" className={buttonClass} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>{t("Next")}</button>
    </nav>
  );
}
