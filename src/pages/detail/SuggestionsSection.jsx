import { useTranslation } from "react-i18next";
import { RefreshCw, Tag } from "lucide-react";
import PlatformBadge from "../../components/PlatformBadge";
import { getPlatformFromUrl } from "../../utils/platform";

/**
 * Cheaper similar products from every supported platform.
 * @param trackingId key of the card whose Track button is busy
 * @param onTrack (suggestion, itemKey) => void
 * @param formatDateTime formats the scrape time of a suggestion
 */
export default function SuggestionsSection({ suggestions, loading, error, trackingId, onTrack, formatDateTime }) {
  const { t } = useTranslation();

  return (
    <div className="pt-4" id="suggestion">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <span className="inline-block py-1 bg-gray-100 text-gray-600 text-xl font-bold uppercase tracking-widest rounded-full w-max mb-4">
            {t("Suggested Deals")}
          </span>
          <p className="text-slate-500 text-lg font-syne">
            {t("Similar products with better pricing options.")}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm animate-pulse"
            >
              <div className="w-full h-48 bg-slate-100 rounded-2xl mb-5"></div>
              <div className="h-4 bg-slate-100 rounded w-full mb-2"></div>
              <div className="h-4 bg-slate-100 rounded w-2/3 mb-6"></div>
              <div className="h-8 bg-slate-100 rounded w-1/2 mb-4"></div>
              <div className="h-11 bg-slate-100 rounded-xl w-full"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-50 p-8 rounded-3xl font-questrial text-xl border border-red-100 text-center text-red-500 font-medium">
          {error}
        </div>
      ) : suggestions.length === 0 ? (
        <div className="bg-white py-16 px-4 rounded-3xl shadow-sm border border-slate-100 border-dashed text-center">
          <Tag className="mx-auto mb-4 h-12 w-12 text-slate-400" aria-hidden="true" />
          <h3 className="text-xl font-bold text-slate-900 mb-2 font-questrial">
            {t("No cheaper similar products found")}
          </h3>
          <p className="text-slate-500 max-w-md mx-auto">
            {t("We couldn't find a similar product at a lower price on the other supported platforms right now. Prices change often – please check again later.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {suggestions.map((item, index) => {
            const itemKey = item.id || item.productLink || index;
            const isItemTracking = trackingId === itemKey;

            return (
              <div
                key={itemKey}
                className="group relative bg-white border border-slate-100 p-5 rounded-3xl shadow-sm hover:shadow-xl hover:border-slate-300 hover:-translate-y-1.5 transition-all duration-300 flex flex-col h-full overflow-hidden"
              >
                {item.savingsAmount > 0 && (
                  <div className="absolute top-4 left-4 bg-rose-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-full z-10 shadow-sm border border-rose-400">
                    {t("Save {{amount}}", { amount: `${item.savingsAmount?.toLocaleString("vi-VN")} ₫` })}
                  </div>
                )}

                <div className="relative aspect-[4/3] w-full bg-slate-50 rounded-2xl mb-5 p-4 overflow-hidden">
                  {/* Suggestions may come from a different platform than the original product */}
                  <PlatformBadge
                    platform={item.platform || getPlatformFromUrl(item.productLink)}
                    className="absolute top-3 right-3 z-10"
                  />
                  <img
                    src={item.imageURL || "https://via.placeholder.com/200"}
                    alt={item.productName || "Product"}
                    className="w-full h-full object-contain mix-blend-multiply group-hover:scale-110 transition-transform duration-500 ease-out"
                  />
                </div>

                <h3
                  title={item.productName}
                  className="font-bold font-questrial text-slate-800 text-base mb-3 line-clamp-2 leading-snug flex-grow group-hover:text-orange-600 transition-colors break-words"
                >
                  {item.productName}
                </h3>

                <div className="mt-auto pt-4 border-t border-slate-100">
                  <p
                    title={`${item.price} ₫`}
                    className="text-orange-600 font-questrial font-black text-2xl mb-4 truncate"
                  >
                    {item.price?.toLocaleString("vi-VN")} ₫
                  </p>
                  <div className="mb-4">
                    <p className="text-sm font-questrial font-bold text-slate-800">
                      {t("Last updated at ")}
                    </p>
                    <p className="text-sm font-extrabold font-urbanist text-slate-600">
                      {formatDateTime(item.lastUpdatedAt)}
                    </p>
                  </div>

                  <div className="flex gap-2 mt-6">
                    <button
                      onClick={() => onTrack(item, itemKey)}
                      disabled={isItemTracking}
                      className="group relative flex-1 inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl font-urbanist font-semibold text-xs tracking-wider uppercase text-slate-100 bg-slate-900 hover:bg-slate-950 border border-slate-800 hover:border-blue-500/50 shadow-[0_1px_3px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-[0_4px_20px_-2px_rgba(46,125,255,0.25)] active:scale-[0.98] transition-all duration-300 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer overflow-hidden"
                    >
                      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                      {isItemTracking ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                          <span className="text-slate-300 lowercase text-xs font-medium">
                            {t("TRACKING")}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                          </span>
                          <span className="group-hover:text-amber-300 transition-colors duration-200">
                            {t("Track")}
                          </span>
                        </>
                      )}
                    </button>

                    {item.productLink ? (
                      <a
                        href={item.productLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center bg-slate-100 text-slate-800 py-3 rounded-xl font-bold text-sm hover:bg-slate-900 hover:text-white active:scale-[0.98] transition-all duration-200"
                      >
                        {t("View")}
                        <svg
                          className="w-4 h-4 ml-1.5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                          />
                        </svg>
                      </a>
                    ) : (
                      <button
                        disabled
                        className="flex-1 bg-slate-50 text-slate-400 py-3 rounded-xl font-bold text-sm cursor-not-allowed border border-slate-100"
                      >
                        N/A
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
