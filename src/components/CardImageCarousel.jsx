import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImage } from "@fortawesome/free-solid-svg-icons";

const MAX_THUMBS = 5;
const SWIPE_PX = 40;

/**
 * Image area of a product card (list page): one large image + a row of thumbnails below (at most 5 tiles, the last one "+N" when there are more).
 * Hover / tap a thumbnail → change the large image; click the large image → detail page; swipe the large image on phones to change it.
 * children = overlays on the large image (status badges, quick action buttons).
 * The thumbnail row always keeps its height (even with a single image) so names/prices of cards in the same row line up.
 */
export default function CardImageCarousel({ images = [], fallback, alt, to, className = "", imgClassName = "", children }) {
  const { t } = useTranslation();
  const photos = useMemo(() => {
    const list = images.filter(Boolean);
    return list.length > 0 ? list : fallback ? [fallback] : [];
  }, [images, fallback]);

  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(() => new Set());
  const swipe = useRef({ x: null, moved: false });

  const count = photos.length;
  const multiple = count > 1;
  const current = photos[Math.min(index, count - 1)];
  const showImage = current && !failed.has(current);
  const markFailed = (url) => setFailed((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));

  // Thumbnail tiles: more than 5 images → the first 4 + a "+N" tile (opens image 5, browse further with ‹ › or swipe)
  const overflow = count > MAX_THUMBS;
  const thumbs = overflow ? photos.slice(0, MAX_THUMBS - 1) : photos;
  const moreIndex = MAX_THUMBS - 1;

  const go = (delta, e) => {
    e?.preventDefault();
    e?.stopPropagation();
    setIndex((index + delta + count) % count);
  };

  const onPointerDown = (e) => {
    if (multiple && e.pointerType !== "mouse") swipe.current = { x: e.clientX, moved: false };
  };
  const onPointerUp = (e) => {
    const start = swipe.current.x;
    swipe.current.x = null;
    if (start == null) return;
    const dx = e.clientX - start;
    if (Math.abs(dx) >= SWIPE_PX) {
      swipe.current.moved = true;
      go(dx < 0 ? 1 : -1);
    }
  };
  const onClickCapture = (e) => {
    if (swipe.current.moved) {
      swipe.current.moved = false;
      e.preventDefault(); // just swiped to change the image → do not open the detail page
    }
  };

  const arrowClass =
    "absolute top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-gray-700 shadow-md ring-1 ring-black/5 opacity-0 transition-opacity hover:bg-white focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-orange-500 group-hover/img:opacity-100 sm:flex";
  const thumbClass = (active) =>
    `relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border bg-white p-0.5 transition ${
      active ? "border-brand-blue ring-2 ring-brand-blue/20" : "border-gray-200 hover:border-gray-300"
    }`;

  return (
    <div className="shrink-0">
      {/* Large image */}
      <div
        className={`group/img relative touch-pan-y ${className}`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { swipe.current.x = null; }}
      >
        <Link
          to={to}
          aria-label={alt}
          onClickCapture={onClickCapture}
          draggable={false}
          className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        >
          {showImage ? (
            <img
              key={current}
              src={current}
              alt={multiple ? t("{{name}} – image {{n}} of {{total}}", { name: alt, n: index + 1, total: count }) : alt}
              loading="lazy"
              draggable={false}
              onError={() => markFailed(current)}
              className={`h-full w-full object-cover ${imgClassName}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gray-300">
              <FontAwesomeIcon icon={faImage} className="text-5xl" />
            </div>
          )}
        </Link>

        {count > MAX_THUMBS && (
          <>
            <button type="button" onClick={(e) => go(-1, e)} aria-label={t("Previous image")} className={`${arrowClass} left-2`}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={(e) => go(1, e)} aria-label={t("Next image")} className={`${arrowClass} right-2`}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </>
        )}

        {children}
      </div>

      {/* Thumbnail row (keeps its height even with a single image) */}
      <div className="flex h-14 items-center gap-1.5 px-5 pt-3" role={multiple ? "group" : undefined} aria-label={multiple ? t("Product images") : undefined}>
        {multiple && thumbs.map((url, i) => (
          <button
            key={url}
            type="button"
            onMouseEnter={() => setIndex(i)}
            onFocus={() => setIndex(i)}
            onClick={() => setIndex(i)}
            aria-label={t("Show image {{n}}", { n: i + 1 })}
            aria-current={i === index}
            className={thumbClass(i === index)}
          >
            <img
              src={failed.has(url) ? undefined : url}
              alt=""
              loading="lazy"
              draggable={false}
              onError={() => markFailed(url)}
              className="h-full w-full rounded-md object-contain"
            />
          </button>
        ))}
        {multiple && overflow && (
          <button
            type="button"
            onMouseEnter={() => index < moreIndex && setIndex(moreIndex)}
            onClick={() => setIndex(index < moreIndex ? moreIndex : (index + 1) % count)}
            aria-label={t("Show more images ({{count}} more)", { count: count - moreIndex })}
            aria-current={index >= moreIndex}
            className={thumbClass(index >= moreIndex)}
          >
            <img
              src={failed.has(photos[moreIndex]) ? undefined : photos[moreIndex]}
              alt=""
              loading="lazy"
              draggable={false}
              className="h-full w-full rounded-md object-contain opacity-40"
            />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-700">
              +{count - moreIndex}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
