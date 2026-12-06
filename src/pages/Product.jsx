import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { addProduct, deleteProduct, getTrackedProductsPage } from "../api/productApi";
import { isLoggedIn } from "../api/authStorage";
import { getPlatformFromUrl } from "../utils/platform";
import { askTargetPrice } from "../utils/targetPricePrompt";
import { DEFAULT_PRODUCT_FILTERS, isValidPrice } from "../utils/trackedProductFilters";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ClipboardCheck } from "lucide-react";
import {
  faMagnifyingGlass,
  faPaste,
  faSpinner,
  faBoxOpen,
} from "@fortawesome/free-solid-svg-icons";
import ProductItem from "../components/ProductItem";
import { ProductCardSkeleton, SkeletonGrid } from "../components/CardSkeletons";
import Pagination from "../components/Pagination";
import usePagedResults from "../hooks/usePagedResults";
import { NOTIFICATIONS_CHANGED_EVENT } from "../hooks/useNotifications";
import { productActionError } from "../api/userFacingErrors";

// Toast notifications and confirmation modal
import toast, { Toaster } from "react-hot-toast";
import Swal from "sweetalert2";
import { useTranslation } from "react-i18next";

export default function Product() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  // 1. State Management
  const [linkProduct, setLinkProduct] = useState(() => location.state?.productLink ?? "");
  const { data, loading, error: loadError, filters, page, updateFilters, setPage, refresh } =
    usePagedResults(getTrackedProductsPage, DEFAULT_PRODUCT_FILTERS, { enabled: isLoggedIn() });
  const products = data?.items ?? [];
  const hasTrackedProducts = data?.hasTrackedProducts;
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Animations: a newly added card (one accent border flash) and a card being removed (fades out before removal) – .anim-new / .anim-exit in index.css
  const [newIds, setNewIds] = useState(() => new Set());
  const [removingIds, setRemovingIds] = useState(() => new Set());
  const pendingHighlight = useRef(null);
  useEffect(() => {
    const pending = pendingHighlight.current;
    if (!data || !pending) return;
    pendingHighlight.current = null;
    if (pending.filters !== filters || pending.page !== page) return;
    const added = data.items.filter((product) => !pending.ids.has(product.productId)).map((product) => product.productId);
    if (added.length === 0) return;
    setNewIds(new Set(added));
    const timer = setTimeout(() => setNewIds(new Set()), 1200);
    return () => clearTimeout(timer);
  }, [data, filters, page]);

  // A product queued in the background was added (or failed) → the server pushes a notification signal → reload the list
  // and flash the new card. The listener reads the latest list through a ref so it does not re-subscribe on every render.
  const latestList = useRef(null);
  latestList.current = { products, filters, page };
  useEffect(() => {
    const onNotificationsChanged = () => {
      const { products: current, filters: currentFilters, page: currentPage } = latestList.current;
      pendingHighlight.current = { ids: new Set(current.map((p) => p.productId)), filters: currentFilters, page: currentPage };
      refresh();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onNotificationsChanged);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onNotificationsChanged);
  }, [refresh]);

  // 3. Add new product with Target Price Popup
  const handleAddProduct = async (e) => {
    e?.preventDefault();
    if (!linkProduct.trim()) {
      toast.error(t("Please enter a product link!"));
      return;
    }

    if (!isLoggedIn()) {
      navigate("/login?redirect=%2Fproducts", {
        state: { productLink: linkProduct.trim() },
      });
      return;
    }

    // Target price popup (shared with the Track button in the suggestions section)
    const choice = await askTargetPrice();
    if (!choice) return;

    const loadingToast = toast.loading(t("Adding product..."));

    try {
      setIsSubmitting(true);
      const result = await addProduct(linkProduct.trim(), choice.targetPrice);

      if (result.queued) {
        // New link: the server reads the store in the background; the list reloads when its notification arrives
        toast.success(t("Getting this product from the store – you'll get a notification when it's added."), {
          id: loadingToast,
          duration: 5000,
        });
        setLinkProduct("");
        return;
      }

      toast.success(t("Product added successfully!"), {
        id: loadingToast,
        duration: 3000,
      });

      setLinkProduct("");
      pendingHighlight.current = { ids: new Set(products.map((p) => p.productId)), filters, page };
      refresh();
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error(t(productActionError(error, "track")), {
        id: loadingToast,
        duration: 4000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete product
  const handleDeleteProduct = async (id) => {
    const result = await Swal.fire({
      title: t("Delete product?"),
      text: t("This action cannot be undone."),
      icon: "warning",
      iconColor: "#2E7DFF",
      showCancelButton: true,
      confirmButtonText: t("Delete"),
      cancelButtonText: t("Cancel"),
      buttonsStyling: false,
      reverseButtons: true,
      focusCancel: true,
      backdrop: `
        rgba(0, 0, 0, 0.4)
        backdrop-filter
        backdrop-blur-sm
      `,
      customClass: {
        container: "!font-inter",
        popup: "!rounded-2xl !shadow-2xl !border !border-gray-100 !p-8 !bg-white !max-w-lg !w-full",
        title: "!text-3xl !font-semibold !font-inter !text-gray-900 !p-0 !m-0 !mt-2",
        htmlContainer: "!text-base !font-inter !italic !text-gray-500 !mt-3 !mb-8 !p-0 !font-normal",
        actions: "!flex !w-full !gap-4 !justify-center !mt-0 !p-0",
        confirmButton: "!bg-[#2E7DFF] !font-inter !cursor-pointer hover:!bg-[#0D2D5B] !text-white !font-bold !rounded-lg !px-8 !py-3 !transition-all !shadow-sm !border !border-transparent",
        cancelButton: "!bg-white !font-inter !font-bold !cursor-pointer hover:!bg-gray-50 !text-gray-700 !rounded-lg !px-8 !py-3 !border !border-gray-200 !transition-all !shadow-sm",
      },
    });

    if (!result.isConfirmed) return;

    try {
      await deleteProduct(id);
      // Fade the card out (150ms) before removing it from the list
      setRemovingIds((prev) => new Set(prev).add(id));
      setTimeout(() => {
        setRemovingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        refresh();
      }, 150);
      toast.success(t("Product deleted successfully!"));
    } catch (error) {
      console.error("Error removing product:", error);
      toast.error(t(productActionError(error, "delete")));
    }
  };

  // 4. Quick paste from Clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setLinkProduct(text);
      toast.success(t("Pasted from clipboard"), {
        icon: <ClipboardCheck size={20} aria-hidden="true" />,
        duration: 2000,
      });
    } catch (err) {
      console.error("Failed to paste from clipboard", err);
      toast.error(t("Failed to paste from clipboard"));
    }
  };

  const hasFilters = Boolean(
    filters.search.trim() || filters.store !== "all" || filters.priceStatus !== "all" ||
    filters.availability !== "all" || filters.sort !== "default"
  );
  const updateFilter = (key, value) => {
    updateFilters({ [key]: value });
  };
  const clearFilters = () => {
    updateFilters(DEFAULT_PRODUCT_FILTERS);
  };
  const fieldClass = "w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500";

  return (
    <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-syne relative">
      <Toaster
        position="top-right"
        toastOptions={{
          className: "font-inter text-sm font-medium",
          duration: 3000,
          style: {
            padding: "16px",
            borderRadius: "12px",
            boxShadow:
              "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
          },
          success: {
            style: {
              background: "#f0fdf4",
              color: "#166534",
              border: "1px solid #bbf7d0",
            },
            iconTheme: { primary: "#22c55e", secondary: "#fff" },
          },
          error: {
            style: {
              background: "#fef2f2",
              color: "#991b1b",
              border: "1px solid #fecaca",
            },
            iconTheme: { primary: "#ef4444", secondary: "#fff" },
          },
        }}
      />

      <div className="max-w-7xl mx-auto space-y-8">
        {/* SECTION 1: HEADER & TRACKING INPUT */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
          <div className="mb-6 max-w-2xl">
            <h1 className="font-urbanist md:text-3xl font-bold text-gray-900 mb-2">
              {t("Product Tracker")}
            </h1>
            <p className="text-gray-500 font-ggf text-sm md:text-base">
              {t("Paste product links from e-commerce platforms to start tracking price changes.")}
            </p>
          </div>

          <form
            onSubmit={handleAddProduct}
            className="flex flex-col md:flex-row gap-3"
          >
            <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className="text-gray-400 group-focus-within:text-orange-500 transition-colors"
                />
              </div>
              <input
                className="block w-full pl-11 pr-12 py-3.5 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-gray-900 sm:text-lg"
                type="url"
                required
                placeholder="https://example.com/product..."
                value={linkProduct}
                onChange={(e) => setLinkProduct(e.target.value)}
              />
              <button
                type="button"
                onClick={handlePaste}
                className="absolute inset-y-0 right-2 flex items-center px-2 text-gray-400 hover:text-gray-700 transition-colors"
                title={t("Paste from clipboard")}
              >
                <FontAwesomeIcon icon={faPaste} className="text-lg" />
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`
                relative group overflow-hidden inline-flex items-center justify-center gap-3 
                px-8 py-3 rounded-xl text-white tracking-wide
                focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2
                transition-all duration-300 ease-out cursor-pointer font-questrial font-semibold text-base
                ${
                  isSubmitting
                    ? "bg-orange-500 opacity-75 cursor-not-allowed shadow-none scale-100"
                    : "bg-gradient-to-b from-orange-400 to-orange-600 hover:from-orange-400 hover:to-orange-500 active:scale-[0.97] hover:-translate-y-[1px] shadow-[inset_0px_1px_0px_rgba(255,255,255,0.3),0px_4px_8px_rgba(0,0,0,0.05),0px_12px_24px_rgba(46,125,255,0.22)] hover:shadow-[inset_0px_1px_0px_rgba(255,255,255,0.5),0px_6px_12px_rgba(0,0,0,0.1),0px_16px_32px_rgba(46,125,255,0.32)]"
                }
              `}
            >
              {!isSubmitting && (
                <span className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-[150%] transition-transform duration-[1.2s] ease-in-out pointer-events-none z-0" />
              )}

              <span className="relative z-10 flex items-center justify-center gap-2.5 w-full">
                {isSubmitting ? (
                  <>
                    <FontAwesomeIcon
                      icon={faSpinner}
                      className="animate-spin text-lg text-white/90"
                    />
                    <span className="animate-pulse">{t("Processing...")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("TRACK")}</span>
                  </>
                )}
              </span>
            </button>
          </form>
        </div>

        {/* SECTION 2: TOOLBAR (FILTER & SEARCH) */}
        <section aria-label={t("Filter tracked products")} className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-gray-100 font-ggf">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
            <div>
              <label htmlFor="product-search" className="block mb-1.5 text-xs font-semibold text-gray-600">{t("Search by name")}</label>
              <div className="relative">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input id="product-search" className={`${fieldClass} pl-10`} type="search" placeholder={t("Search your list...")} value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} />
              </div>
            </div>
            <div>
              <label htmlFor="product-store" className="block mb-1.5 text-xs font-semibold text-gray-600">{t("Store")}</label>
              <select id="product-store" className={fieldClass} value={filters.store} onChange={(event) => updateFilter("store", event.target.value)}>
                <option value="all">{t("All stores")}</option>
                {["Tiki", "CellphoneS", "HACOM", "GearVN"].map((store) => <option key={store} value={store}>{store}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="product-price-status" className="block mb-1.5 text-xs font-semibold text-gray-600">{t("Price Status")}</label>
              <select id="product-price-status" className={fieldClass} value={filters.priceStatus} onChange={(event) => updateFilter("priceStatus", event.target.value)}>
                <option value="all">{t("All price statuses")}</option>
                <option value="target-reached">{t("At or below target")}</option>
                <option value="below-initial">{t("Below initial price")}</option>
                <option value="above-initial">{t("Above initial price")}</option>
                <option value="target-set">{t("Target set")}</option>
                <option value="target-unset">{t("No target set")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="product-availability" className="block mb-1.5 text-xs font-semibold text-gray-600">{t("Product status")}</label>
              <select id="product-availability" className={fieldClass} value={filters.availability} onChange={(event) => updateFilter("availability", event.target.value)}>
                <option value="all">{t("All product statuses")}</option>
                <option value="in-stock">{t("In stock")}</option>
                <option value="out-of-stock">{t("Out of stock")}</option>
                <option value="delisted">{t("Delisted")}</option>
              </select>
            </div>
            <div>
              <label htmlFor="product-sort" className="block mb-1.5 text-xs font-semibold text-gray-600">{t("Sort by")}</label>
              <select id="product-sort" className={fieldClass} value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value)}>
                <option value="default">{t("Default order")}</option>
                <option value="price-asc">{t("Latest price: low to high")}</option>
                <option value="price-desc">{t("Latest price: high to low")}</option>
                <option value="updated">{t("Recently updated")}</option>
                <option value="biggest-drop">{t("Largest drop since tracking")}</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={clearFilters} disabled={!hasFilters} className="rounded-lg px-3 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">
              {t("Clear filters")}
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-gray-500">{t("Filters use the latest recorded price, which may not be available for purchase. Combine with In stock to exclude unavailable products.")}</p>
        </section>

        {/* SECTION 3: PRODUCT GRID */}
        <div>
          {loading ? (
            <SkeletonGrid
              count={8}
              Card={ProductCardSkeleton}
              label={t("Loading products…")}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            />
          ) : loadError ? (
            <div role="alert" className="rounded-2xl border border-red-100 bg-white p-8 text-center font-ggf">
              <p className="text-gray-700">{t("Failed to load products.")}</p>
              <button type="button" onClick={refresh} className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">{t("Try again")}</button>
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white border border-gray-100 rounded-2xl border-dashed">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <FontAwesomeIcon
                  icon={faBoxOpen}
                  className="text-3xl text-gray-400"
                />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">
                {t(!isLoggedIn() || hasTrackedProducts === false ? "No tracked products yet" : "No products match your filters")}
              </h3>
              <p className="text-gray-500 max-w-sm text-center mb-6">
                {t(!isLoggedIn() || hasTrackedProducts === false ? "Add a product link above to start tracking." : "Try changing or clearing your filters.")}
              </p>
              {isLoggedIn() && hasTrackedProducts !== false && <button type="button" onClick={clearFilters} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">{t("Clear filters")}</button>}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((item, index) => (
                <div
                  key={item.productId}
                  className={`${newIds.has(item.productId) ? "anim-new" : "anim-item"} ${removingIds.has(item.productId) ? "anim-exit" : ""} flex min-w-0 justify-center`}
                  style={{ "--i": Math.min(index, 11) }}
                >
                  <ProductItem
                    productId={item.productId}
                    productName={item.productName}
                    image={item.imageURL}
                    images={item.imageUrls ?? []}
                    desc={item.desc}
                    initialPrice={
                      item.initialPrice
                        ? `${item.initialPrice.toLocaleString("vi-VN")} ₫`
                        : t("No price yet")
                    }
                    latestPrice={
                      item.latestPrice
                        ? `${item.latestPrice.toLocaleString("vi-VN")} ₫`
                        : t("No price yet")
                    }
                    targetPrice={
                      item.targetPrice > 0
                        ? `${item.targetPrice.toLocaleString("vi-VN")} ₫`
                        : null
                    }
                    targetReached={isValidPrice(item.targetPrice) && isValidPrice(item.latestPrice) && item.latestPrice <= item.targetPrice}
                    productLink={item.productLink}
                    lastUpdatedAt={item.lastUpdatedAt}
                    platform={getPlatformFromUrl(item.productLink)}
                    isInStock={item.isInStock !== false}
                    outOfStockSince={item.outOfStockSince}
                    isDelisted={item.isDelisted === true}
                    delistedAt={item.delistedAt}
                    onDelete={() => handleDeleteProduct(item.productId)}
                  />
                </div>
              ))}
            </div>
          )}
          {!loading && !loadError && data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
        </div>
      </div>
    </div>
  );
}