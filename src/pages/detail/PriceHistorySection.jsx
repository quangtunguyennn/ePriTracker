import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { getLocale } from "../../i18n";
import { RefreshCw, TrendingUp, TrendingDown, Minus, Activity } from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

/* =====================================================================
 *  PRICE HISTORY — helpers
 * ===================================================================== */
const DAY = 86_400_000;
const HOUR = 3_600_000;
const RANGES = [7, 30, 90];
const MAX_POINTS = 400; // more points than this → grouped per day so the chart stays smooth
const BRAND_BLUE = "#2E7DFF";
const GREEN = "#059669";

const vnd = (n) => `${Math.round(n).toLocaleString("vi-VN")} ₫`;

// 12.500.000 -> "12.5M", 850.000 -> "850K"
const compactVnd = (n) => {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${n}`;
};

const shortDate = (t) =>
  new Date(t).toLocaleDateString(getLocale(), { month: "short", day: "numeric" });

const longDate = (t) =>
  new Date(t).toLocaleString(getLocale(), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// "Nice" Y axis: round steps (1/2/2.5/5 × 10^n) with padding – a flat price still sits in the middle of the chart
function niceAxis(lo, hi) {
  const span = Math.max(hi - lo, hi * 0.04);
  const mid = (hi + lo) / 2;
  const rawStep = (span * 1.4) / 4;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rawStep) ?? 10 * mag;
  const min = Math.max(0, Math.floor((mid - span * 0.7) / step) * step);
  const max = Math.ceil((mid + span * 0.7) / step) * step;
  const ticks = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(Math.round(v));
  return { domain: [min, max], ticks };
}

function buildChartModel(data, days) {
  const raw = (data?.points ?? [])
    .map((p) => ({ t: new Date(p.checkedAt).getTime(), price: Number(p.price) }))
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.price) && p.price > 0)
    .sort((a, b) => a.t - b.t);
  if (raw.length === 0) return null;

  const first = raw[0];
  const last = raw[raw.length - 1];
  const now = Date.now();
  const end = Math.max(now, last.t);
  const start = end - days * DAY; // the X axis always covers exactly the range the user picked

  const current = data.currentPrice > 0 ? data.currentPrice : last.price;
  let low = data.lowestPrice > 0 ? data.lowestPrice : Math.min(...raw.map((p) => p.price));
  let high = data.highestPrice > 0 ? data.highestPrice : Math.max(...raw.map((p) => p.price));
  low = Math.min(low, current);
  high = Math.max(high, current);

  // Latest time the price hit the low / high (to show the date)
  const lastTimeAt = (price) => {
    for (let i = raw.length - 1; i >= 0; i--) if (raw[i].price === price) return raw[i].t;
    return null;
  };

  // Series to draw: too many points (hourly crawls) → take the last price of each day
  let series = raw;
  if (series.length > MAX_POINTS) {
    const byDay = new Map();
    for (const p of series) byDay.set(new Date(p.t).toDateString(), p);
    series = [...byDay.values()];
  }
  // The price is still valid now -> extend the line to the right edge
  const lastS = series[series.length - 1];
  if (end - lastS.t > 6 * HOUR) series = [...series, { t: end, price: current, isNow: true }];

  const { domain, ticks: yTicks } = niceAxis(low, high);

  const n = days === 7 ? 7 : 6;
  const xTicks = Array.from({ length: n }, (_, i) => Math.round(start + ((end - start) * i) / (n - 1)));

  return {
    raw,
    series,
    current,
    low,
    high,
    lowAt: lastTimeAt(low),
    highAt: lastTimeAt(high),
    first,
    last,
    start,
    end,
    domain,
    yTicks,
    xTicks,
    markers: raw.length <= 40 ? raw.filter((p) => p.t >= start) : [],
    startedLate: first.t - start > DAY, // history shorter than the selected range
  };
}

/* =====================================================================
 *  PRICE HISTORY — components
 * ===================================================================== */
function StatCard({ label, value, hint, tone = "neutral", icon }) {
  const tones = {
    neutral: "bg-slate-50 border-slate-100 text-slate-900",
    good: "bg-emerald-50 border-emerald-100 text-emerald-700",
    bad: "bg-rose-50 border-rose-100 text-rose-700",
  };
  return (
    <div className={`rounded-2xl border p-4 sm:p-5 min-w-0 ${tones[tone]}`}>
      <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5 flex items-center gap-1.5">
        {icon}
        {label}
      </p>
      <p
        title={value}
        className="text-xl sm:text-2xl font-black font-questrial leading-tight truncate"
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs font-medium opacity-70 truncate">{hint}</p>}
    </div>
  );
}

function ChartTooltip({ active, payload, lowest, showLowest }) {
  const { t } = useTranslation();
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white/95 backdrop-blur p-3.5 border border-slate-200 shadow-xl rounded-xl min-w-[170px]">
      <p className="text-slate-500 text-xs mb-1">{point.isNow ? t("Now") : longDate(point.t)}</p>
      <p className="text-orange-600 font-black text-lg font-questrial">{vnd(point.price)}</p>
      {showLowest && point.price === lowest && (
        <span className="mt-1.5 inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
          {t("Lowest in period")}
        </span>
      )}
    </div>
  );
}

export default function PriceHistorySection({ data, loading, error, days, loadedDays, onChangeDays, onRetry }) {
  const { t } = useTranslation();
  const gradientId = useId().replace(/:/g, "");
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // Use the range of the data ALREADY loaded (not the button just clicked) so the chart does not "jump" while waiting
  const model = useMemo(() => buildChartModel(data, loadedDays), [data, loadedDays]);
  const refreshing = loading && !!model;

  const header = (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center">
          <Activity className="w-5 h-5 text-orange-600" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-questrial leading-tight">
            {t("Price History")}
          </h2>
          <p className="text-sm text-slate-500">{t("Last {{count}} days", { count: days })}</p>
        </div>
      </div>

      <div
        role="group"
        aria-label={t("Time range")}
        className="inline-flex items-center bg-slate-50 p-1 rounded-xl border border-slate-100 self-start sm:self-auto"
      >
        {RANGES.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onChangeDays(d)}
            aria-pressed={days === d}
            aria-label={t("{{count}} days", { count: d })}
            className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-sm font-questrial font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
              days === d ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t("{{count}} Days", { count: d })}
          </button>
        ))}
      </div>
    </div>
  );

  const shell = (children, busy = false) => (
    <section
      id="pricechart"
      aria-busy={busy}
      className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10"
    >
      {header}
      {children}
    </section>
  );

  /* ---- first load: skeleton with the real layout ---- */
  if (loading && !model) {
    return (
      <div
        className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 animate-pulse"
        aria-busy="true"
        aria-label={t("Loading price history")}
      >
        <div className="flex justify-between mb-8">
          <div className="h-10 w-48 bg-slate-100 rounded-xl" />
          <div className="h-10 w-56 bg-slate-100 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
          ))}
        </div>
        <div className="h-[300px] sm:h-[360px] bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  /* ---- error ---- */
  if (error) {
    return shell(
      <div className="bg-red-50 border border-red-100 rounded-2xl text-center py-12 px-4">
        <p className="text-red-600 font-semibold mb-4">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2 bg-white text-red-600 border border-red-200 rounded-xl font-semibold hover:bg-red-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> {t("Try again")}
        </button>
      </div>,
    );
  }

  /* ---- no price points yet ---- */
  if (!model) {
    return shell(
      <div className="bg-slate-50 rounded-2xl text-center py-14 px-4 border border-slate-100 border-dashed">
        <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" aria-hidden="true" />
        <p className="text-slate-700 font-semibold mb-1">{t("No price data in the last {{count}} days", { count: days })}</p>
        <p className="text-slate-500 text-sm max-w-md mx-auto">
          {t("We check prices regularly. Try a longer range, or come back later.")}
        </p>
      </div>,
    );
  }

  const { series, current, low, high, first, last, start, end, domain, yTicks, xTicks, markers } = model;

  const flat = low === high;
  const atLow = !flat && current <= low;
  const aboveLow = low > 0 ? ((current - low) / low) * 100 : 0;
  const delta = current - first.price;
  const pct = first.price > 0 ? (delta / first.price) * 100 : 0;
  const changeTone = delta < 0 ? "good" : delta > 0 ? "bad" : "neutral"; // a price drop is good for the buyer
  const ChangeIcon = delta < 0 ? TrendingDown : delta > 0 ? TrendingUp : Minus;

  const insight = flat
    ? { text: t("Price has been stable"), cls: "bg-slate-50 text-slate-600 border-slate-200" }
    : atLow
      ? { text: t("Lowest price in this period"), cls: "bg-emerald-50 text-emerald-700 border-emerald-100" }
      : {
          text: t("{{pct}}% above the period low", { pct: aboveLow.toFixed(1) }),
          cls:
            aboveLow <= 5
              ? "bg-amber-50 text-amber-700 border-amber-100"
              : "bg-slate-50 text-slate-600 border-slate-200",
        };

  return shell(
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center text-sm font-bold rounded-full px-3 py-1 border ${insight.cls}`}>
          {insight.text}
        </span>
        {model.startedLate && (
          <span className="text-xs text-slate-500">
            {t("Tracking since {{date}} — earlier prices aren’t available.", { date: shortDate(first.t) })}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <StatCard label={t("Current price")} value={vnd(current)} hint={t("Updated {{date}}", { date: shortDate(last.t) })} />
        <StatCard
          label={t("Lowest")}
          tone="good"
          value={vnd(low)}
          hint={model.lowAt ? shortDate(model.lowAt) : undefined}
        />
        <StatCard
          label={t("Highest")}
          tone="bad"
          value={vnd(high)}
          hint={model.highAt ? shortDate(model.highAt) : undefined}
        />
        <StatCard
          label={t("Change · {{count}}D", { count: loadedDays })}
          tone={changeTone}
          icon={<ChangeIcon className="w-3.5 h-3.5" aria-hidden="true" />}
          value={delta === 0 ? t("No change") : `${delta < 0 ? "−" : "+"}${vnd(Math.abs(delta))}`}
          hint={
            delta === 0
              ? t("Since {{date}}", { date: shortDate(first.t) })
              : t("{{pct}}% since {{date}}", { pct: Math.abs(pct).toFixed(1), date: shortDate(first.t) })
          }
        />
      </div>

      <div
        role="img"
        aria-label={t("Price chart for the last {{count}} days. Current {{current}}, lowest {{low}}, highest {{high}}.", { count: loadedDays, current: vnd(current), low: vnd(low), high: vnd(high) })}
        className={`relative h-[300px] sm:h-[360px] w-full transition-opacity duration-200 ${
          refreshing ? "opacity-50" : "opacity-100"
        }`}
      >
        {refreshing && (
          <RefreshCw
            className="absolute top-2 right-2 z-10 w-4 h-4 text-orange-500 animate-spin"
            aria-hidden="true"
          />
        )}

        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={BRAND_BLUE} stopOpacity={0.25} />
                <stop offset="95%" stopColor={BRAND_BLUE} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />

            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={[start, end]}
              ticks={xTicks}
              allowDataOverflow
              tickFormatter={shortDate}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 12 }}
              minTickGap={24}
              dy={8}
            />
            <YAxis
              domain={domain}
              ticks={yTicks}
              tickFormatter={compactVnd}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 12 }}
              width={52}
            />

            <Tooltip
              content={<ChartTooltip lowest={low} showLowest={!flat} />}
              cursor={{ stroke: BRAND_BLUE, strokeWidth: 1, strokeDasharray: "4 4" }}
            />

            {/* Period low (not drawn when the price is flat because it would overlap the price line) */}
            {!flat && (
              <ReferenceLine
                y={low}
                stroke={GREEN}
                strokeDasharray="5 5"
                strokeOpacity={0.7}
                label={{
                  value: "Lowest",
                  position: "insideBottomRight",
                  fill: GREEN,
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
            )}

            {/* Prices change in steps, so use stepAfter: never "interpolate" a price that never existed */}
            <Area
              type="stepAfter"
              dataKey="price"
              stroke={BRAND_BLUE}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 6, fill: BRAND_BLUE, stroke: "#fff", strokeWidth: 2 }}
              isAnimationActive={!reducedMotion}
            />

            {/* Dots for each real price record (not for the synthetic "now" point) */}
            {markers.map((p) => (
              <ReferenceDot
                key={p.t}
                x={p.t}
                y={p.price}
                r={4}
                fill={BRAND_BLUE}
                stroke="#fff"
                strokeWidth={2}
                ifOverflow="hidden"
              />
            ))}

            {!flat && model.lowAt && (
              <ReferenceDot
                x={model.lowAt}
                y={low}
                r={6}
                fill={GREEN}
                stroke="#fff"
                strokeWidth={2}
                ifOverflow="hidden"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {model.raw.length === 1 && (
        <p className="mt-4 text-sm text-slate-500 text-center">
          {t("Only one price has been recorded so far — the chart fills in as the price changes.")}
        </p>
      )}
    </>,
    refreshing,
  );
}
