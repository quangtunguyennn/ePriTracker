import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw, Play, ExternalLink, Search } from "lucide-react";

/* =====================================================================
 *  VIDEO REVIEWS — helpers & component
 * ===================================================================== */
// YouTube titles may contain "&amp;", "&#39;" – React prints them literally unless decoded
const decodeEntities = (s = "") =>
  new DOMParser().parseFromString(s, "text/html").documentElement.textContent ?? s;

const withAutoplay = (url) => `${url}${url.includes("?") ? "&" : "?"}autoplay=1&rel=0`;

function normalizeVideos(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((v) => ({
      id: v.videoId,
      title: decodeEntities(v.title || "Untitled video"),
      thumb: v.thumbnailUrl || (v.videoId ? `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` : null),
      embedUrl: v.embedUrl || (v.videoId ? `https://www.youtube.com/embed/${v.videoId}` : null),
      watchUrl: v.videoId ? `https://www.youtube.com/watch?v=${v.videoId}` : v.embedUrl || null,
    }))
    .filter((v) => v.embedUrl);
}

export default function VideoReviewsSection({ videos, loading, error, productName, onRetry }) {
  const { t } = useTranslation();
  const items = useMemo(() => normalizeVideos(videos), [videos]);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setActive(0);
    setPlaying(false);
  }, [videos]);

  const current = items[active];
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${productName ?? ""} review`.trim(),
  )}`;

  const select = (index) => {
    setActive(index);
    setPlaying(true); // picking a video from the list = wanting to watch it now
  };

  return (
    <section
      id="video-reviews"
      className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center">
            <Play className="w-5 h-5 text-rose-600" fill="currentColor" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 font-questrial leading-tight">
              {t("Video Reviews")}
              {!loading && !error && items.length > 0 && (
                <span className="ml-2 align-middle text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-full px-2 py-0.5">
                  {items.length}
                </span>
              )}
            </h2>
            <p className="text-sm text-slate-500">{t("Top YouTube reviews for this product")}</p>
          </div>
        </div>

        {productName && (
          <a
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-rose-600 transition-colors self-start sm:self-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded"
          >
            {t("More on YouTube")} <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </div>

      {loading ? (
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse"
          aria-busy="true"
          aria-label={t("Loading video reviews")}
        >
          <div className="lg:col-span-8 space-y-3">
            <div className="aspect-video bg-slate-100 rounded-2xl" />
            <div className="h-5 bg-slate-100 rounded w-3/4" />
          </div>
          <div className="lg:col-span-4 space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-36 aspect-video bg-slate-100 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-4 bg-slate-100 rounded" />
                  <div className="h-4 bg-slate-100 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-100 rounded-2xl text-center py-12 px-4">
          <p className="text-red-600 font-semibold mb-4">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-5 py-2 bg-white text-red-600 border border-red-200 rounded-xl font-semibold hover:bg-red-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" /> {t("Try again")}
          </button>
        </div>
      ) : current ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={items.length > 1 ? "lg:col-span-8" : "lg:col-span-12"}>
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-slate-100 shadow-sm">
              {playing ? (
                <iframe
                  key={current.id || current.embedUrl}
                  src={withAutoplay(current.embedUrl)}
                  title={current.title}
                  className="absolute inset-0 w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                // Only load the iframe when play is clicked: the page is much lighter and faster than embedding many videos up front
                <button
                  type="button"
                  onClick={() => setPlaying(true)}
                  aria-label={t("Play video: {{title}}", { title: current.title })}
                  className="group absolute inset-0 w-full h-full focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/60"
                >
                  {current.thumb && (
                    <img
                      src={current.thumb}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-[1.02] transition duration-300"
                    />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-rose-500 transition duration-200">
                      <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1" fill="currentColor" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              )}
            </div>

            <div className="mt-4 flex items-start justify-between gap-4">
              <h3
                className="min-w-0 font-bold text-slate-900 font-questrial text-lg leading-snug line-clamp-2"
                title={current.title}
              >
                {current.title}
              </h3>
              {current.watchUrl && (
                <a
                  href={current.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-rose-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded"
                >
                  YouTube <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {items.length > 1 && (
            <ul className="lg:col-span-4 space-y-2" aria-label={t("More video reviews")}>
              {items.map((v, i) => {
                const isActive = i === active;
                return (
                  <li key={v.id || v.embedUrl}>
                    <button
                      type="button"
                      onClick={() => select(i)}
                      aria-current={isActive ? "true" : undefined}
                      aria-label={`${isActive ? "Selected: " : "Play: "}${v.title}`}
                      className={`group w-full flex gap-3 p-2 rounded-2xl text-left border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                        isActive
                          ? "bg-rose-50/60 border-rose-200"
                          : "bg-white border-transparent hover:bg-slate-50 hover:border-slate-200"
                      }`}
                    >
                      <span className="relative w-36 shrink-0 aspect-video rounded-xl overflow-hidden bg-slate-200">
                        {v.thumb && (
                          <img src={v.thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
                        )}
                        <span className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/25 transition-colors">
                          <Play
                            className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow"
                            fill="currentColor"
                            aria-hidden="true"
                          />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1 py-0.5">
                        <span
                          className={`block text-sm font-semibold leading-snug line-clamp-3 ${
                            isActive ? "text-rose-700" : "text-slate-800 group-hover:text-rose-600"
                          }`}
                        >
                          {v.title}
                        </span>
                        {isActive && (
                          <span className="mt-1 inline-block text-[11px] font-bold text-rose-600 uppercase tracking-wide">
                            {playing ? t("Now playing") : t("Selected")}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="bg-slate-50 rounded-2xl text-center py-14 px-4 border border-slate-100 border-dashed">
          <Play className="w-12 h-12 text-slate-300 mx-auto mb-3" aria-hidden="true" />
          <p className="text-slate-700 font-semibold mb-1">{t("No video reviews found for this product")}</p>
          <p className="text-slate-500 text-sm mb-5">{t("We couldn’t find a review that matches it yet.")}</p>
          {productName && (
            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-rose-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Search className="w-4 h-4" aria-hidden="true" /> {t("Search on YouTube")}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
