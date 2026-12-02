import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PlatformBadge from "./PlatformBadge";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowTrendDown,
  faArrowTrendUp,
  faArrowUpRightFromSquare,
  faBullseye,
  faCircleCheck,
  faClock,
  faImage,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const toNumber = (value) => {
  const n = parseInt(String(value ?? "").replace(/\D/g, ""), 10);
  return Number.isNaN(n) ? null : n;
};

const money = (n) => `${n.toLocaleString("vi-VN")} ₫`;

const getLocale = (lang) => (lang?.startsWith("vi") ? "vi-VN" : "en-GB");

const parseDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (value, lang) => {
  const d = parseDate(value);
  if (!d) return null;
  return d.toLocaleDateString(getLocale(lang), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatDateTime = (value, lang) => {
  const d = parseDate(value);
  if (!d) return null;
  return d.toLocaleString(getLocale(lang), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const platformLabel = (platform) => {
  if (!platform) return null;
  if (typeof platform === "string") return platform;
  return platform.name ?? platform.label ?? null;
};

/* Quick-action button shared by "open original" and "delete" */
const iconButton =
  "inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-md shadow-black/10 ring-1 ring-black/5 backdrop-blur transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function ProductItem({
  productId,
  productName,
  image,
  initialPrice,
  latestPrice,
  targetPrice,
  targetReached = false,
  productLink,
  lastUpdatedAt,
  platform,
  isInStock = true,
  outOfStockSince,
  isDelisted = false,
  delistedAt,
  onDelete,
}) {
  const { t, i18n } = useTranslation();

  const [imgError, setImgError] = useState(false);

  // Mount flag → progress bar animates from 0 once on first paint
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const detailPath = `/product/${productId}`;
  const updatedFull = formatDateTime(lastUpdatedAt, i18n.language);

  const initialNum = toNumber(initialPrice);
  const latestNum = toNumber(latestPrice);
  const targetNum = toNumber(targetPrice);

  /* Progress from initial price → target price */
  let progress = null;
  if (targetNum && initialNum && latestNum && initialNum > targetNum) {
    progress = targetReached
      ? 100
      : Math.round(
          Math.min(
            1,
            Math.max(0, (initialNum - latestNum) / (initialNum - targetNum)),
          ) * 100,
        );
  }

  /* Change vs. initial price */
  let delta = null;
  if (initialNum && latestNum && initialNum !== latestNum) {
    const diff = latestNum - initialNum;
    delta = {
      down: diff < 0,
      percent: Math.max(1, Math.round((Math.abs(diff) / initialNum) * 100)),
      amount: Math.abs(diff),
    };
  }

  /* Hint text under the progress bar */
  let hint = null;
  if (progress !== null && latestNum) {
    if (targetReached && initialNum > latestNum) {
      hint = t("You saved {{amount}}", {
        amount: money(initialNum - latestNum),
      });
    } else if (!targetReached && latestNum > targetNum) {
      hint = t("{{amount}} to go", { amount: money(latestNum - targetNum) });
    }
  }

  const platformName = platformLabel(platform);

  let stateBadge = null;
  if (isDelisted) {
    stateBadge = {
      label: t("Delisted"),
      date: formatDate(delistedAt, i18n.language),
      tone: "bg-gray-900/85",
    };
  } else if (!isInStock) {
    stateBadge = {
      label: t("Out of stock"),
      date: formatDate(outOfStockSince, i18n.language),
      tone: "bg-red-600/90",
    };
  }
  const dimmed = Boolean(stateBadge);

  const shownProgress = mounted ? (progress ?? 0) : 0;

  const accentText = targetReached ? "text-emerald-600" : "text-orange-600";

  return (
    <article
      className={`group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl bg-white font-ggf ring-1 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        targetReached
          ? "ring-emerald-300 shadow-[0_8px_24px_-12px_rgba(16,185,129,0.45)] hover:shadow-[0_18px_36px_-14px_rgba(16,185,129,0.55)]"
          : "ring-gray-200 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:ring-gray-300 hover:shadow-[0_18px_36px_-16px_rgba(16,24,40,0.25)]"
      }`}
    >
      {/* ============================ Image ============================ */}
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-gray-100">
        <Link
          to={detailPath}
          aria-label={productName}
          className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
        >
          {image && !imgError ? (
            <img
              src={image}
              alt={productName}
              loading="lazy"
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                dimmed ? "opacity-70 grayscale" : ""
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-gray-300">
              <FontAwesomeIcon icon={faImage} className="text-5xl" />
            </div>
          )}
        </Link>

        {/* Soft scrim so badges stay legible on any photo */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/20 to-transparent" />

        {/* Status badges (left) */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-6.5rem)] flex-col items-start gap-1.5">
          {targetReached && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white shadow-md shadow-emerald-900/20">
              <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />
              {t("Target reached")}
            </span>
          )}
          {stateBadge && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-md shadow-black/10 backdrop-blur ${stateBadge.tone}`}
            >
              {stateBadge.label}
              {stateBadge.date && (
                <span className="font-normal text-white/80">
                  {stateBadge.date}
                </span>
              )}
            </span>
          )}
        </div>

        {/* Quick actions (right) */}
        <div className="absolute right-3 top-3 z-20 flex gap-2">
          {productLink && (
            <a
              href={productLink}
              target="_blank"
              rel="noopener noreferrer"
              title={t("Open original page")}
              aria-label={t("Open original page")}
              className={`${iconButton} hover:bg-white hover:text-orange-600 focus-visible:ring-orange-500`}
            >
              <FontAwesomeIcon
                icon={faArrowUpRightFromSquare}
                className="text-[13px]"
              />
            </a>
          )}
          <button
            type="button"
            onClick={onDelete}
            title={t("Delete")}
            aria-label={t("Delete")}
            className={`${iconButton} cursor-pointer hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-500`}
          >
            <FontAwesomeIcon icon={faTrashCan} className="text-[13px]" />
          </button>
        </div>
      </div>

      {/* ============================ Content ============================ */}
      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* Platform + name */}
        <div>
          {platformName && (
            <div className="mb-2 flex min-h-6 items-center">
              <PlatformBadge platform={platformName} />
            </div>
          )}
          <Link
            to={detailPath}
            title={productName}
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
            className="min-h-[2.75rem] font-gg text-base font-semibold leading-[1.375rem] tracking-[-0.01em] text-gray-900 transition-colors duration-200 hover:text-orange-600 focus:outline-none focus-visible:text-orange-600 focus-visible:underline"
          >
            {productName}
          </Link>
        </div>

        {/* Current price + change */}
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-inter font-semibold text-gray-500">
              {t("Current price")}
            </p>
            <p
              className={`mt-1 truncate font-gg text-[28px] font-bold leading-none tracking-tight tabular-nums ${accentText}`}
            >
              {latestPrice}
            </p>
          </div>

          {delta && (
            <span
              title={`${delta.down ? "−" : "+"}${money(delta.amount)}`}
              className={`mb-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 font-gg text-[13px] font-semibold tabular-nums ${
                delta.down
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                  : "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200"
              }`}
            >
              <FontAwesomeIcon
                icon={delta.down ? faArrowTrendDown : faArrowTrendUp}
                className="text-[11px]"
                aria-hidden="true"
              />
              {delta.percent}%
            </span>
          )}
        </div>

        {/* Price journey: progress + initial → target */}
        <div
          className={`rounded-xl p-3.5 ring-1 ring-inset ${
            targetReached
              ? "bg-emerald-50/60 ring-emerald-200"
              : "bg-gray-50 ring-gray-200"
          }`}
        >
          {progress !== null && (
            <div className="mb-3">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px]">
                <span
                  className={`min-w-0 truncate font-inter font-medium ${
                    targetReached ? "text-emerald-700" : "text-gray-600"
                  }`}
                >
                  {hint}
                </span>
                <span
                  className={`shrink-0 font-gg font-bold tabular-nums ${accentText}`}
                >
                  {progress}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label={t("Target price")}
                className="h-2 w-full overflow-hidden rounded-full bg-gray-200/80"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${
                    targetReached ? "bg-emerald-500" : "bg-orange-500"
                  }`}
                  style={{ width: `${shownProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-medium font-inter text-gray-500">
                {t("Initial price")}
              </p>
              <p className="mt-1 truncate font-inter text-sm font-bold tabular-nums text-gray-700">
                {initialPrice}
              </p>
            </div>

            <div className="min-w-0 text-right">
              <p className="flex items-center justify-end gap-1.5 text-[13px] font-inter font-medium text-gray-500">
                <span className="truncate">{t("Target price")}</span>
              </p>
              <p
                className={`mt-1 truncate font-inter text-sm font-bold tabular-nums ${
                  targetPrice
                    ? targetReached
                      ? "text-emerald-700"
                      : "text-gray-900"
                    : "font-medium text-gray-400"
                }`}
              >
                {targetPrice || t("Not set")}
              </p>
            </div>
          </div>
        </div>

        {/* Footer: last update + CTA */}
        <div className="mt-auto flex flex-col gap-3">
          {updatedFull && (
            <p className="flex items-center gap-2 text-[13px] text-gray-500">
              <FontAwesomeIcon
                icon={faClock}
                className="text-xs text-gray-400"
                aria-hidden="true"
              />
              <span className="">{t("Updated at")} - </span>
              <time
                dateTime={lastUpdatedAt}
                className="truncate font-medium  text-gray-700"
              >
                {updatedFull}
              </time>
            </p>
          )}

          <Link
            to={detailPath}
            className={`inline-flex h-11 w-full items-center justify-center rounded-xl px-4 font-gg text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              targetReached
                ? "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500"
                : "bg-gray-900 text-white hover:bg-orange-600 focus-visible:ring-orange-500"
            }`}
          >
            {t("View details")}
          </Link>
        </div>
      </div>
    </article>
  );
}
