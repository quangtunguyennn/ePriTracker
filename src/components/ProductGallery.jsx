import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const PLACEHOLDER = "https://via.placeholder.com/400";

/**
 * Detail page gallery: the large frame shows "Key features" or the selected image, with a thumbnail strip below to switch.
 * - empty highlights → no star tile, opens the first image.
 * - empty images (older product not re-scraped yet) → uses the mainImage thumbnail.
 */
export default function ProductGallery({ name, mainImage, images = [], highlights = [] }) {
  const { t } = useTranslation();
  const photos = useMemo(() => {
    const list = images.filter(Boolean);
    return list.length > 0 ? list : [mainImage || PLACEHOLDER];
  }, [images, mainImage]);
  const hasHighlights = highlights.length > 0;

  // Slide list: [highlights?, image 1, image 2, ...]
  const slides = useMemo(
    () => [...(hasHighlights ? [{ type: "highlights" }] : []), ...photos.map((url) => ({ type: "image", url }))],
    [hasHighlights, photos],
  );
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(() => new Set());
  const [canScroll, setCanScroll] = useState({ left: false, right: false });
  const stripRef = useRef(null);

  // Strip scroll buttons only show when images are hidden on that side
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return undefined;
    const update = () => setCanScroll({
      left: strip.scrollLeft > 4,
      right: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4,
    });
    update();
    strip.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    return () => {
      strip.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [slides]);

  const scrollStrip = (direction) =>
    stripRef.current?.scrollBy({ left: direction * stripRef.current.clientWidth * 0.8, behavior: "smooth" });

  // Product changed (new data) → back to the first slide
  useEffect(() => setIndex(0), [slides]);

  // Keep the selected tile visible in the strip
  useEffect(() => {
    stripRef.current?.querySelector(`[data-slide="${index}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [index]);

  const current = slides[Math.min(index, slides.length - 1)];
  const go = (delta) => setIndex((i) => (i + delta + slides.length) % slides.length);
  const imageNumber = (slideIndex) => slideIndex - (hasHighlights ? 1 : 0) + 1;
  const srcOf = (url) => (failed.has(url) ? PLACEHOLDER : url);
  const markFailed = (url) => setFailed((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));

  const onKeyDown = (e) => {
    if (slides.length < 2) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  };

  return (
    <div className="w-full min-w-0 space-y-3">
      {/* Large frame */}
      <div
        className="group relative w-full aspect-square overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
        tabIndex={slides.length > 1 ? 0 : -1}
        onKeyDown={onKeyDown}
        role="region"
        aria-roledescription="carousel"
        aria-label={t("Product images")}
      >
        {current.type === "highlights" ? (
          <div className="flex h-full flex-col bg-gradient-to-br from-brand-navy via-brand-blue to-brand-cyan p-5 text-white sm:p-7">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm">
                <img src={srcOf(photos[0])} alt="" className="h-full w-full object-contain" onError={() => markFailed(photos[0])} />
              </div>
              <h3 className="text-lg font-bold uppercase tracking-wide sm:text-xl">{t("Key features")}</h3>
            </div>
            <ul className="flex-1 space-y-2.5 overflow-y-auto pr-1 text-[15px] leading-relaxed text-white/95 [scrollbar-width:thin]">
              {highlights.map((line, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-6">
            <img
              key={current.url}
              src={srcOf(current.url)}
              alt={t("{{name}} – image {{n}} of {{total}}", { name: name || t("Product"), n: imageNumber(index), total: photos.length })}
              onError={() => markFailed(current.url)}
              className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-105"
            />
          </div>
        )}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t("Previous image")}
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md opacity-0 transition-opacity hover:bg-white focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t("Next image")}
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-md opacity-0 transition-opacity hover:bg-white focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      {slides.length > 1 && (
        <div className="relative">
          <div ref={stripRef} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {slides.map((slide, i) => {
              const active = i === index;
              const ring = active ? "border-brand-blue ring-2 ring-brand-blue/20" : "border-slate-200 hover:border-slate-300";
              return slide.type === "highlights" ? (
                <button
                  key="highlights"
                  type="button"
                  data-slide={i}
                  onClick={() => setIndex(i)}
                  aria-current={active}
                  className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border bg-white text-[10px] font-bold leading-tight text-slate-700 transition ${ring}`}
                >
                  <Star size={18} className={active ? "text-brand-blue" : "text-slate-500"} aria-hidden="true" />
                  <span className="px-0.5 text-center">{t("Key features")}</span>
                </button>
              ) : (
                <button
                  key={slide.url}
                  type="button"
                  data-slide={i}
                  onClick={() => setIndex(i)}
                  aria-current={active}
                  aria-label={t("Show image {{n}}", { n: imageNumber(i) })}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-white p-1 transition ${ring}`}
                >
                  <img src={srcOf(slide.url)} alt="" loading="lazy" onError={() => markFailed(slide.url)} className="h-full w-full object-contain" />
                </button>
              );
            })}
          </div>
          {canScroll.left && (
            <>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white to-transparent" aria-hidden="true" />
              <button
                type="button"
                onClick={() => scrollStrip(-1)}
                aria-label={t("Scroll thumbnails left")}
                className="absolute left-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {canScroll.right && (
            <>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent" aria-hidden="true" />
              <button
                type="button"
                onClick={() => scrollStrip(1)}
                aria-label={t("Scroll thumbnails right")}
                className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
