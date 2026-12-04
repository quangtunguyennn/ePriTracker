import { useTranslation } from "react-i18next";

/** Product description: sanitized HTML from the platform (cleaned by the backend before saving). */
export default function DescriptionSection({ description }) {
  const { t } = useTranslation();

  return (
    <div
      className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 mt-8"
      id="description"
    >
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
          <svg
            className="w-5 h-5 text-slate-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16M4 18h7"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 font-questrial">
          {t("Product Description")}
        </h2>
      </div>

      {description &&
      typeof description === "string" ? (
        <div
          className="prose prose-slate prose-lg  max-w-none text-slate-600 font-ggf leading-relaxed marker:text-orange-500"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      ) : (
        <div className="bg-slate-50 rounded-2xl text-center py-12 border border-slate-100 border-dashed">
          <svg
            className="w-12 h-12 text-slate-300 mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-slate-500 font-medium">
            {t("No detailed description available for this product.")}
          </p>
        </div>
      )}
    </div>
  );
}
