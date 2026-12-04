import { Link } from "react-router-dom";
import { getPublishedEventsPage } from "../api/eventApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faMagnifyingGlass,
    faCalendarAlt,
    faArrowUpRightFromSquare
} from "@fortawesome/free-solid-svg-icons";
import PlatformBadge from "../components/PlatformBadge";
import { EventCardSkeleton, SkeletonGrid } from "../components/CardSkeletons";
import Pagination from "../components/Pagination";
import usePagedResults from "../hooks/usePagedResults";
import { getEventEndLabel } from "../utils/eventTime";
import { useTranslation } from "react-i18next";

const INITIAL_FILTERS = { search: "" };

// Event cover image:
// - ≥ 2 product images (CellphoneS events have no banner of their own) → 2×2 grid
// - Tiki / GearVN banners are landscape → cover the frame; square product images → not cropped
const BANNER_PLATFORMS = ["Tiki", "GearVN"];

function EventCover({ event, platform }) {
    const previews = event.previewImageUrls ?? [];

    if (previews.length >= 2) {
        return (
            <div className="grid grid-cols-2 grid-rows-2 gap-px w-full h-full bg-gray-100">
                {previews.slice(0, 4).map((url, index) => (
                    <div key={url} className="bg-white flex items-center justify-center p-2 overflow-hidden">
                        <img src={url} alt={`${event.title} – ${index + 1}`} loading="lazy" className="max-w-full max-h-full object-contain" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <img
            src={event.imageUrl}
            alt={event.title}
            className={BANNER_PLATFORMS.includes(platform)
                ? "w-full h-full object-cover object-center"
                : "w-full h-full object-contain object-center p-4 bg-white"}
        />
    );
}

export default function EventList() {
    const { t } = useTranslation();
    const { data, loading, error, filters, page, updateFilters, setPage, refresh } =
        usePagedResults(getPublishedEventsPage, INITIAL_FILTERS);
    const events = data?.items ?? [];

    return (
        <div className="min-h-screen bg-gray-50/50 py-8 px-4 sm:px-6 lg:px-8 font-syne relative">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* SECTION 1: HEADER & SEARCH TOOLBAR */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="max-w-2xl">
                        <h1 className="font-urbanist md:text-3xl font-bold text-gray-900 mb-2">
                            {t("Events")}
                        </h1>
                        <p className="text-gray-500 font-ggf text-sm md:text-base">
                            {t("Discover ongoing events across supported platforms and see which products are currently on sale.")}
                        </p>
                    </div>

                    <div className="relative w-full md:w-96">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <FontAwesomeIcon icon={faMagnifyingGlass} className="text-gray-400" />
                        </div>
                        <input
                            className="block w-full pl-11 pr-4 py-3 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors sm:text-base"
                            type="text"
                            placeholder={t("Search events by name...")}
                            aria-label={t("Search events by name...")}
                            value={filters.search}
                            onChange={(e) => updateFilters({ search: e.target.value })}
                        />
                    </div>
                </div>

                {/* SECTION 2: EVENT GRID */}
                <div>
                    {loading ? (
                        <SkeletonGrid count={6} Card={EventCardSkeleton} label={t("Loading events…")}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" />
                    ) : error ? (
                        <div role="alert" className="rounded-2xl border border-red-100 bg-white p-8 text-center font-ggf">
                            <p className="text-gray-700">{t("Failed to load events.")}</p>
                            <button type="button" onClick={refresh} className="mt-4 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-gray-50">{t("Try again")}</button>
                        </div>
                    ) : events.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 bg-white border border-gray-100 rounded-2xl border-dashed">
                            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                <FontAwesomeIcon icon={faCalendarAlt} className="text-3xl text-gray-400" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mb-1">{t("No events found")}</h3>
                            <p className="text-gray-500 max-w-sm text-center mb-6">
                                {t("There are currently no events matching your search.")}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {events.map((evt, index) => {
                                const platform = evt.platform || "Tiki";
                                const endLabel = getEventEndLabel(evt);
                                const detailPath = `/events/${evt.eventId}`;

                                return (
                                <div key={evt.eventId} style={{ "--i": Math.min(index, 11) }} className="anim-item bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col hover:-translate-y-1">
                                    <Link to={detailPath} aria-label={evt.title} className="relative block h-48 overflow-hidden bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-500">
                                        <EventCover event={evt} platform={platform} />
                                        <PlatformBadge platform={platform} className="absolute top-3 left-3 shadow-sm" />
                                    </Link>
                                    <div className="p-5 flex flex-col flex-1">
                                        <h3 className="font-urbanist font-bold text-lg text-gray-900 line-clamp-2 mb-2">
                                            <Link to={detailPath} className="hover:text-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">
                                                {evt.title}
                                            </Link>
                                        </h3>
                                        {endLabel && (
                                            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 font-questrial mb-4">
                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                                {endLabel}
                                            </p>
                                        )}
                                        {!endLabel && <div className="mb-2" />}

                                        <div className="mt-auto flex flex-col sm:flex-row gap-3">
                                            <a
                                                href={evt.eventLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex-1 flex justify-center items-center gap-2 px-4 py-2.5 border-2 border-orange-100 text-orange-600 rounded-xl hover:bg-orange-50 font-questrial font-semibold transition-colors text-sm"
                                            >
                                                <FontAwesomeIcon icon={faArrowUpRightFromSquare} /> {platform}
                                            </a>
                                            <Link
                                                to={detailPath}
                                                className="flex-[2] flex justify-center items-center gap-2 px-4 py-2.5 bg-gradient-to-b from-orange-400 to-orange-600 hover:from-orange-400 hover:to-orange-500 text-white rounded-xl font-questrial font-semibold transition-all shadow-[inset_0px_1px_0px_rgba(255,255,255,0.3),0px_4px_8px_rgba(46,125,255,0.18)] text-sm"
                                            >
                                                <FontAwesomeIcon /> {t("View Products")}
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    )}
                    {!loading && !error && data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
                </div>
            </div>
        </div>
    );
}