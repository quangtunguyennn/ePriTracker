import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import i18n, { getLocale } from "../i18n";
import {
  addProduct,
  getPriceHistory,
  getProduct,
  getReviewVideos,
  getSuggestions,
} from "../api/productApi";
import { Search } from "lucide-react";
import PlatformBadge from "../components/PlatformBadge";
import ProductGallery from "../components/ProductGallery";
import StockBadge from "../components/StockBadge";
import DelistedBadge from "../components/DelistedBadge";
import PriceHistorySection from "./detail/PriceHistorySection";
import DescriptionSection from "./detail/DescriptionSection";
import VideoReviewsSection from "./detail/VideoReviewsSection";
import SuggestionsSection from "./detail/SuggestionsSection";
import { getPlatformFromUrl } from "../utils/platform";
import { askTargetPrice } from "../utils/targetPricePrompt";
import { productActionError } from "../api/userFacingErrors";
import toast, { Toaster } from "react-hot-toast";

/** Detail page of a tracked product: gallery, prices, price history, description, video reviews and cheaper suggestions. */
export default function Detail() {
  const { t } = useTranslation();
  const { id } = useParams();

  // Main Product States
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Price History States
  const [priceHistory, setPriceHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyDays, setHistoryDays] = useState(30);
  const [loadedDays, setLoadedDays] = useState(30); // date range of the data currently shown
  const [errorHistory, setErrorHistory] = useState(null);
  const [historyReload, setHistoryReload] = useState(0);

  // Suggestions States
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [errorSuggestions, setErrorSuggestions] = useState(null);

  // Video Reviews States
  const [videoReviews, setVideoReviews] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [errorVideos, setErrorVideos] = useState(null);
  const [videosReload, setVideosReload] = useState(0);

  // Loading state of the item whose Track button was clicked
  const [trackingId, setTrackingId] = useState(null);

  // Instant scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // Fetch Product Data & Suggestions
  useEffect(() => {
    if (!id) return;

    const fetchProductDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        setProduct(await getProduct(id));
      } catch (err) {
        console.error("Error fetching product details:", err);
        setError(i18n.t("Cannot load product information. Please try again!"));
      } finally {
        setLoading(false);
      }
    };

    const fetchSuggestions = async () => {
      try {
        setLoadingSuggestions(true);
        setErrorSuggestions(null);
        setSuggestions(await getSuggestions(id));
      } catch (err) {
        console.error("Error fetching suggestions:", err);
        setErrorSuggestions(i18n.t("Cannot load recommended products."));
      } finally {
        setLoadingSuggestions(false);
      }
    };

    fetchProductDetail();
    fetchSuggestions();
  }, [id]);

  // Fetch Price History
  useEffect(() => {
    if (!id) return;
    let ignore = false; // ignore stale responses when switching ranges / products quickly

    // Switching product drops the previous product's data; switching range keeps it so the layout does not jump
    setPriceHistory((prev) =>
      prev && String(prev.productId).toLowerCase() === String(id).toLowerCase() ? prev : null,
    );

    const fetchPriceHistory = async () => {
      try {
        setLoadingHistory(true);
        setErrorHistory(null);
        const data = await getPriceHistory(id, historyDays);
        if (ignore) return;
        setPriceHistory(data);
        setLoadedDays(historyDays);
      } catch (err) {
        if (ignore) return;
        console.error("Error fetching price history:", err);
        setErrorHistory(i18n.t("Couldn’t load the price history."));
      } finally {
        if (!ignore) setLoadingHistory(false);
      }
    };

    fetchPriceHistory();
    return () => {
      ignore = true;
    };
  }, [id, historyDays, historyReload]);

  // Fetch Video Reviews
  useEffect(() => {
    if (!id) return;
    let ignore = false;

    const fetchVideoReviews = async () => {
      try {
        setLoadingVideos(true);
        setErrorVideos(null);
        const data = await getReviewVideos(id);
        if (ignore) return;
        setVideoReviews(data);
      } catch (err) {
        if (ignore) return;
        console.error("Error fetching video reviews:", err);
        setErrorVideos(i18n.t("Couldn’t load video reviews."));
      } finally {
        if (!ignore) setLoadingVideos(false);
      }
    };

    fetchVideoReviews();
    return () => {
      ignore = true;
    };
  }, [id, videosReload]);

  // Price 0 = the platform has no price yet (discontinued / out of stock when added)
  const formatPrice = (price) =>
    price > 0 ? `${price.toLocaleString("vi-VN")} ₫` : t("No price yet");

  // Format Date Helper
  const formatDateTime = (dateString) => {
    if (!dateString) return t("Recently");
    return new Date(dateString).toLocaleString(getLocale(), {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Track button handler
  const handleTrackProduct = async (suggestion, itemIdentifier) => {
    if (!suggestion.productLink) {
      toast.error(t("This product can't be tracked right now. Please try again later."), {
        position: "top-right",
      });
      return;
    }

    // Ask for a target price like when adding a product on the Products page; Cancel = do not track
    const choice = await askTargetPrice();
    if (!choice) return;

    setTrackingId(itemIdentifier);
    const toastId = toast.loading(t("Adding product..."), {
      position: "top-right",
    });

    try {
      const result = await addProduct(suggestion.productLink, choice.targetPrice);

      toast.success(t(result.queued ? "Getting this product from the store – you'll get a notification when it's added." : "Added successfully!"), {
        id: toastId,
        position: "top-right",
      });
    } catch (err) {
      console.error("Error tracking product:", err);
      toast.error(t(productActionError(err, "track")), {
        id: toastId,
        position: "top-right",
      });
    } finally {
      setTrackingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 py-10 px-4 sm:px-6 lg:px-8 font-syne selection:bg-orange-100 selection:text-orange-900">
      <Toaster position="top-right" reverseOrder={false} toastOptions={{ className: "font-inter" }} />

      <div className="max-w-6xl mx-auto space-y-8" id="detail">
        {/* Navigation / Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
          <Link
            to="/products"
            className="hover:text-orange-600 transition-colors"
          >
            {t("Products")}
          </Link>
          <span>/</span>
          <span className="text-slate-900">{t("Product Detail")}</span>
        </div>

        {/* 1. MAIN PRODUCT SECTION */}
        {loading ? (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 animate-pulse">
            <div className="w-40 h-8 bg-slate-100 rounded-full mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="aspect-square bg-slate-100 rounded-2xl w-full"></div>
              <div className="space-y-6 pt-4">
                <div className="space-y-3">
                  <div className="h-10 bg-slate-100 rounded-lg w-full"></div>
                  <div className="h-10 bg-slate-100 rounded-lg w-3/4"></div>
                </div>
                <div className="h-32 bg-slate-100 rounded-2xl w-full mt-8"></div>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 rounded-3xl p-10 text-center border border-red-100">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <p className="text-lg font-medium">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-6 py-2 bg-white text-red-600 border border-red-200 rounded-xl hover:bg-red-50 transition-colors font-semibold"
            >
              {t("Try again")}
            </button>
          </div>
        ) : !product ? (
          <div className="bg-white rounded-3xl p-16 text-center shadow-sm border border-slate-100">
            <Search className="mx-auto mb-4 h-16 w-16 text-slate-400" aria-hidden="true" />
            <p className="text-2xl text-slate-700 font-bold mb-2">
              {t("Product not found!")}
            </p>
            <p className="text-slate-500">
              {t("The product you're looking for doesn't exist or has been removed.")}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 lg:p-12">
              <div className="mb-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-widest rounded-full w-max border border-emerald-200/60">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      {t("Product Detail")}
                    </span>
                    <PlatformBadge platform={getPlatformFromUrl(product.productLink)} />
                    {product.isDelisted ? (
                      <DelistedBadge isDelisted delistedAt={product.delistedAt} />
                    ) : (
                      <StockBadge isInStock={product.isInStock} outOfStockSince={product.outOfStockSince} />
                    )}
                  </div>
                  <h1 className="font-questrial text-3xl md:text-4xl lg:text-5xl font-bold leading-tight text-slate-900 break-words">
                    {product.productName}
                  </h1>
                </div>
              </div>

              {/* The platform removed the product: price updates stopped – suggest finding a replacement (maybe the same product with a new link) */}
              {product.isDelisted && (
                <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="text-sm text-slate-600 font-syne">
                    <p className="font-bold text-slate-800 mb-1">{t("This product is no longer available on the platform.")}</p>
                    <p>
                      {product.delistedAt
                        ? t("Price tracking stopped on {{date}}.", { date: new Date(product.delistedAt).toLocaleDateString(getLocale(), { month: "short", day: "numeric", year: "numeric" }) })
                        : t("Price tracking stopped.")}{" "}
                      {t("The price below is the last one we recorded. You can remove it from your list or look for an alternative to track instead.")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => document.getElementById("suggestion")?.scrollIntoView({ behavior: "smooth" })}
                    className="shrink-0 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold font-syne shadow-sm transition-colors"
                  >
                    {t("Find alternatives")}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
                <div className="lg:col-span-5 min-w-0">
                  <ProductGallery
                    name={product.productName}
                    mainImage={product.imageURL}
                    images={product.imageUrls ?? []}
                    highlights={product.highlights ?? []}
                  />
                </div>

                <div className="lg:col-span-7 flex flex-col h-full min-w-0">
                  <div className="bg-gradient-to-br from-orange-50 to-blue-50/30 border border-orange-100/80 rounded-2xl p-6 md:p-8 mb-8 shadow-[inset_0_1px_4px_rgba(255,255,255,0.5)]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6 pb-6 border-b border-orange-200/50">
                      <div className="min-w-0">
                        <span className="text-[11px] text-gray-800 uppercase font-bold tracking-wider mb-1.5 block">
                          {t("Tracked Price")}
                        </span>
                        <span
                          title={`${product.initialPrice} ₫`}
                          className="text-2xl text-slate-400 font-bold font-questrial block truncate"
                        >
                          {formatPrice(product.initialPrice)}
                        </span>

                        {/* Target price of the current viewer (Item table) */}
                        <span className="text-[11px] text-gray-800 uppercase font-bold tracking-wider mt-4 mb-1.5 block">
                          {t("Target Price")}
                        </span>
                        {product.targetPrice > 0 ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xl text-slate-700 font-bold font-questrial">
                              {formatPrice(product.targetPrice)}
                            </span>
                            {product.latestPrice > 0 && product.latestPrice <= product.targetPrice && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                                {t("Target Reached")}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-base text-slate-400 font-questrial italic">
                            {t("Not set")}
                          </span>
                        )}
                      </div>

                      {/* "> 0" instead of "&&": a price of 0 (no price yet) no longer prints a stray "0" */}
                      {product.latestPrice > 0 && (
                        <div className="min-w-0 sm:text-right">
                          <span className="text-[11px] text-orange-600 uppercase font-bold tracking-wider mb-1.5 block">
                            {product.isDelisted || product.isInStock === false ? t("Last Known Price") : t("Current Market Price")}
                          </span>
                          <span
                            title={`${product.latestPrice} ₫`}
                            className="text-4xl text-orange-600 font-black font-questrial leading-none block truncate tracking-tight drop-shadow-sm"
                          >
                            {product.latestPrice?.toLocaleString("vi-VN")} ₫
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 text-sm font-medium">
                      <div className="flex items-center gap-2 text-slate-500 font-urbanist font-bold text-lg">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        {t("Last updated:")}{" "}
                        <span className="text-slate-700 font-urbanist font-medium">
                          {formatDateTime(
                            product.lastUpdatedAt || product.updatedAt,
                          )}
                        </span>
                      </div>

                      {product.productLink && (
                        <a
                          href={product.productLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/20 active:scale-[0.98] transition-all duration-200"
                        >
                          {t("Visit Store")}
                          <svg
                            className="w-4 h-4"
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
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. PRICE HISTORY SECTION */}
            <PriceHistorySection
              data={priceHistory}
              loading={loadingHistory}
              error={errorHistory}
              days={historyDays}
              loadedDays={loadedDays}
              onChangeDays={setHistoryDays}
              onRetry={() => setHistoryReload((k) => k + 1)}
            />

            {/* 3. DESCRIPTION SECTION */}
            <DescriptionSection description={product.description} />

            {/* 4. VIDEO REVIEWS SECTION */}
            <VideoReviewsSection
              videos={videoReviews}
              loading={loadingVideos}
              error={errorVideos}
              productName={product.productName}
              onRetry={() => setVideosReload((k) => k + 1)}
            />
          </>
        )}

        {/* 5. SUGGESTIONS SECTION */}
        <SuggestionsSection
          suggestions={suggestions}
          loading={loadingSuggestions}
          error={errorSuggestions}
          trackingId={trackingId}
          onTrack={handleTrackProduct}
          formatDateTime={formatDateTime}
        />
      </div>
    </div>
  );
}