import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLine, Table2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CHART_HEIGHT, INK, OUTCOMES, STATUS, formatCount, maxOf, niceCeil, statusOf, yTicks } from './goldenSignals';
import { PANEL } from './ui';

// Components of the "Golden Signals" tab: status light, legend, chart card and the 60-minute charts.
// Labels are English sentences (translation keys) – translated at render time with t(...).

// ---------- Status light ----------

const LAMPS = ['good', 'warning', 'critical'];

/** A traffic light: green · amber · red, the lit lamp is the status. Position and the label next to it carry the meaning too. */
export function TrafficLight({ status, size = 10 }) {
  const { t } = useTranslation();
  return (
    <span role="img" aria-label={t('Status: {{status}}', { status: t(statusOf(status).label) })}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-800 px-1.5 py-1">
      {LAMPS.map((lamp) => {
        const on = lamp === status;
        return (
          <span key={lamp} className="rounded-full" style={{
            width: size, height: size,
            backgroundColor: on ? STATUS[lamp].color : '#475569',
            boxShadow: on ? `0 0 ${Math.round(size * 0.9)}px ${STATUS[lamp].color}` : 'inset 0 1px 2px rgba(0,0,0,.45)',
          }} />
        );
      })}
    </span>
  );
}

/** Icon + label in text ink; the icon wears the status colour. */
export function StatusLabel({ status, label, size = 16, className = '' }) {
  const { t } = useTranslation();
  const s = statusOf(status);
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium text-slate-800 ${className}`}>
      <s.Icon size={size} style={{ color: s.color }} aria-hidden="true" />
      {label ?? t(s.label)}
    </span>
  );
}

// ---------- Legend, tooltip, card ----------

export function Swatch({ type = 'line', color }) {
  if (type === 'none') return null;
  if (type === 'bar') return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden="true" />;
  return <span className="inline-block h-0.5 w-4 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />;
}

/** Legend above the plot: key, name, and the figure it currently stands at. */
export function Legend({ items, title }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
      {title && <li className="text-xs text-slate-500">{title}</li>}
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-2">
          <Swatch type={item.type} color={item.color} />
          {item.Icon && <item.Icon size={14} style={{ color: item.color }} aria-hidden="true" />}
          <span className="text-slate-600">{item.label}</span>
          {item.value != null && <span className="font-semibold text-slate-900">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function SeriesTooltip({ active, payload, label, series, footer }) {
  const { t } = useTranslation();
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const anyValue = series.some((s) => row[s.key] != null);

  return (
    <div className="min-w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="mb-1.5 text-xs text-slate-500">
        {label}{row.partial ? ` · ${t('in progress')}` : ''}
      </p>
      {!row.collected ? (
        <p className="text-slate-500">{t('Not measured: the server was not running yet')}</p>
      ) : !anyValue ? (
        <p className="text-slate-500">{t('No data in this minute')}</p>
      ) : (
        series.map((s) => (
          <p key={s.key} className="flex items-center gap-2 py-0.5">
            <Swatch type={s.swatch} color={s.color} />
            {s.Icon && <s.Icon size={13} style={{ color: s.color }} aria-hidden="true" />}
            <span className="font-semibold text-slate-900">{s.format(row[s.key], row)}</span>
            <span className="text-slate-500">{s.label}</span>
          </p>
        ))
      )}
      {row.collected && footer?.(row)}
    </div>
  );
}

/** Newest minute first; only minutes the server was running. */
function MinuteTable({ rows, columns, height }) {
  const { t } = useTranslation();
  const visible = rows.filter((r) => r.collected).reverse();
  return (
    <div className="overflow-auto rounded-lg border border-slate-200" style={{ maxHeight: height }}>
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2 text-left font-medium">{t('Minute')}</th>
            {columns.map((c) => <th key={c.key} className="px-3 py-2 text-right font-medium">{c.label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {visible.map((row) => (
            <tr key={row.minute}>
              <td className="px-3 py-1.5 text-slate-700 tabular-nums">
                {row.label}{row.partial && <span className="ml-1.5 text-xs text-slate-500">{t('in progress')}</span>}
              </td>
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-1.5 text-right text-slate-900 tabular-nums">{c.format(row[c.key], row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** White card with a header, an optional legend, the chart (or its table twin) and a note. */
export function ChartCard({ id, title, Icon, subtitle, actions, legend, table, note, children, height = CHART_HEIGHT, className = '' }) {
  const { t } = useTranslation();
  const [showTable, setShowTable] = useState(false);

  return (
    <section id={id} className={`${PANEL} scroll-mt-6 p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* basis-0 + min width: a long subtitle wraps inside the title block instead of pushing the buttons onto their own line */}
        <div className="min-w-56 flex-1 basis-0">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            {Icon && <Icon size={17} className="text-slate-500" aria-hidden="true" />}
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {table && (
            <button type="button" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900">
              {showTable ? <ChartLine size={15} aria-hidden="true" /> : <Table2 size={15} aria-hidden="true" />}
              {showTable ? t('Chart') : t('Table')}
            </button>
          )}
        </div>
      </div>
      {legend && <div className="mt-3">{legend}</div>}
      <div className="mt-3" style={{ height }}>
        {showTable && table ? <MinuteTable rows={table.rows} columns={table.columns} height={height} /> : children}
      </div>
      {note && <div className="mt-3 text-xs leading-relaxed text-slate-500">{note}</div>}
    </section>
  );
}

/** Segmented control (one choice). */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`rounded-md px-2.5 py-1 text-sm font-medium transition-colors ${value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          {o.label}
          {o.count != null && <span className="ml-1.5 text-xs font-normal text-slate-500 tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

function EmptyOverlay({ text }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-6">
      <p className="max-w-xs rounded-lg bg-white/90 px-3 py-2 text-center text-sm text-slate-500">{text}</p>
    </div>
  );
}

// ---------- Charts ----------

const axisTick = { fill: INK.secondary, fontSize: 12 };

// A point whose neighbours are gaps gets a dot (≥ 8 px, white ring): a lone request in a quiet minute stays visible
function lonePointDot(rows, key, color) {
  return function LonePoint({ cx, cy, index }) {
    const lone = rows[index]?.[key] != null && rows[index - 1]?.[key] == null && rows[index + 1]?.[key] == null;
    if (!lone || cx == null || cy == null) return <g key={`${key}-${index}`} />;
    return <circle key={`${key}-${index}`} cx={cx} cy={cy} r={4} fill={color} stroke={INK.surface} strokeWidth={2} />;
  };
}

// Threshold name + value at the left end of its line, with a white halo so it stays readable over a data line.
// The left end holds the oldest minutes, so the label never covers what just happened.
function ThresholdLabel({ viewBox, text, dx = 0 }) {
  if (!viewBox) return null;
  return (
    <text x={viewBox.x + 6 + dx} y={viewBox.y - 5} fill={INK.secondary} fontSize={11} stroke={INK.surface} strokeWidth={4}
      strokeLinejoin="round" paintOrder="stroke">
      {text}
    </text>
  );
}

const PLOT_HEIGHT = CHART_HEIGHT - 18 - 30; // chart height minus the top margin and the x-axis
const LABEL_CLEARANCE = 20; // px between two threshold lines below which their labels would touch
const labelWidth = (text) => text.length * 6.2 + 12; // 11 px Inter, plus a gap

// Two thresholds close together on a tall axis (e.g. 1% and 5% when a burst pushes the axis to 50%) would stack their
// labels; the lower one then moves right, past the label above it.
function labelOffsets(thresholds, yMax) {
  const offsets = new Map();
  let above = null;
  for (const th of [...thresholds].filter((x) => x.value <= yMax).sort((a, b) => b.value - a.value)) {
    const close = above && ((above.value - th.value) / yMax) * PLOT_HEIGHT < LABEL_CLEARANCE;
    const dx = close ? offsets.get(above.label) + labelWidth(above.label) : 0;
    offsets.set(th.label, dx);
    above = th;
  }
  return offsets;
}

/**
 * Lines over the last 60 minutes on one axis. A minute without data is a gap, not a zero.
 * Thresholds are dashed reference lines (1.5 px, 6 on / 4 off) ending in their name and value.
 */
export function LineTimeChart({ rows, ticks, series, yMax, yFormat, thresholds = [], emptyText, footer }) {
  const hasData = rows.some((r) => series.some((s) => r[s.key] != null));
  const offsets = labelOffsets(thresholds, yMax);
  return (
    <div className="relative h-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 18, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={INK.grid} vertical={false} />
          <XAxis dataKey="label" ticks={ticks} interval={0} tick={axisTick} tickLine={false} axisLine={{ stroke: INK.axis }} />
          <YAxis domain={[0, yMax]} ticks={yTicks(yMax)} tickFormatter={yFormat} tick={axisTick} tickLine={false} axisLine={false}
            width={62} allowDataOverflow />
          <Tooltip content={(props) => <SeriesTooltip {...props} series={series} footer={footer} />}
            cursor={{ stroke: INK.axis, strokeWidth: 1 }} isAnimationActive={false} wrapperStyle={{ outline: 'none' }} />
          {hasData && thresholds.map((th) => (
            <ReferenceLine key={th.label} y={th.value} stroke={INK.secondary} strokeWidth={1.5} strokeDasharray="6 4" ifOverflow="discard"
              label={(props) => <ThresholdLabel {...props} text={th.label} dx={offsets.get(th.label) ?? 0} />} />
          ))}
          {series.map((s) => (
            <Line key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} connectNulls={false}
              dot={lonePointDot(rows, s.key, s.color)} activeDot={{ r: 4, stroke: INK.surface, strokeWidth: 2 }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      {!hasData && emptyText && <EmptyOverlay text={emptyText} />}
    </div>
  );
}

function topRoundedRect(x, y, w, h, r) {
  if (r <= 0) return `M${x},${y}h${w}v${h}h${-w}Z`;
  return `M${x},${y + h}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h}Z`;
}

// Stacked segment: 2 px surface gap above the segment below, 4 px rounded top on the bar's top segment only,
// square at the baseline; the unfinished current minute is lighter
function OutcomeSegment({ x, y, width, height, fill, payload, dataKey }) {
  if (!(height > 0) || !(width > 0)) return null;
  const present = OUTCOMES.filter((o) => payload[o.key] > 0).map((o) => o.key);
  const isBottom = present[0] === dataKey;
  const isTop = present[present.length - 1] === dataKey;
  const h = isBottom ? height : Math.max(1.5, height - 2);
  const r = isTop ? Math.min(4, width / 2, h) : 0;
  return <path d={topRoundedRect(x, y, width, h, r)} fill={fill} fillOpacity={payload.partial ? 0.45 : 1} />;
}

/** Requests per minute, stacked by outcome. */
export function TrafficChart({ rows, ticks, series, footer, emptyText }) {
  const yMax = niceCeil(Math.max(5, maxOf(rows, ['requests'])) * 1.1);
  const hasData = rows.some((r) => r.requests > 0);
  return (
    <div className="relative h-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 18, right: 12, bottom: 0, left: 0 }} barCategoryGap="14%">
          <CartesianGrid stroke={INK.grid} vertical={false} />
          <XAxis dataKey="label" ticks={ticks} interval={0} tick={axisTick} tickLine={false} axisLine={{ stroke: INK.axis }} />
          <YAxis domain={[0, yMax]} ticks={yTicks(yMax)} tickFormatter={formatCount} tick={axisTick} tickLine={false} axisLine={false} width={62} />
          <Tooltip content={(props) => <SeriesTooltip {...props} series={series} footer={footer} />}
            cursor={{ fill: INK.hover }} isAnimationActive={false} wrapperStyle={{ outline: 'none' }} />
          {OUTCOMES.map((o) => (
            <Bar key={o.key} dataKey={o.key} stackId="requests" fill={statusOf(o.status).color} maxBarSize={24}
              shape={OutcomeSegment} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      {!hasData && emptyText && <EmptyOverlay text={emptyText} />}
    </div>
  );
}
