import { CircleCheck, CircleHelp, OctagonX, TriangleAlert } from 'lucide-react';
import { getLocale } from '../../i18n';

// Tokens, formatters and scales of the "Golden Signals" tab (no components here, so React Fast Refresh keeps working).
// Labels are English sentences (translation keys) – translated at render time with t(...).

// ---------- Tokens ----------

// Status: a fixed scale with reserved meaning, always shown with an icon and a label – never colour alone
export const STATUS = {
  good: { color: '#0aac23', label: 'Healthy', Icon: CircleCheck },
  warning: { color: '#fbb315', label: 'Warning', Icon: TriangleAlert },
  critical: { color: '#dc3c3d', label: 'Critical', Icon: OctagonX },
  unknown: { color: '#94a3b8', label: 'Not enough data', Icon: CircleHelp },
};
export const statusOf = (status) => STATUS[status] ?? STATUS.unknown;
export const STATUS_RANK = { unknown: 0, good: 1, warning: 2, critical: 3 };

// Chart chrome in the admin's slate greys; text always wears these inks, never a series colour
export const INK = { primary: '#0f172a', secondary: '#64748b', grid: '#e2e8f0', axis: '#cbd5e1', surface: '#ffffff', hover: '#f1f5f9' };

// Series: validated categorical slots, always assigned in this order
export const SERIES = { first: '#257de0', second: '#f47230' };

// Percentiles are ordered, so they share one blue ramp, light p50 → dark p99 (validated as an ordinal ramp)
export const PERCENTILE = { p50: '#84b9f3', p95: '#257de0', p99: '#0f4a96' };

export const CHART_HEIGHT = 240;

// ---------- Formatters ----------

const number = (value, digits) => new Intl.NumberFormat(getLocale(), { maximumFractionDigits: digits }).format(value);
const missing = (value) => value == null || Number.isNaN(value);

export function formatMs(ms) {
  if (missing(ms)) return '—';
  if (ms < 10) return `${number(ms, 1)} ms`;
  if (ms < 1000) return `${number(ms, 0)} ms`;
  if (ms < 60000) return `${number(ms / 1000, 1)} s`;
  return `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;
}

export function formatPercent(value, digits = 1) {
  if (missing(value)) return '—';
  if (value > 0 && value < 0.1) return '<0.1%';
  return `${number(value, digits)}%`;
}

export const formatCount = (value) => (missing(value) ? '—' : number(value, 0));
export const formatDecimal = (value, digits = 1) => (missing(value) ? '—' : number(value, digits));

export function formatBytes(bytes) {
  if (missing(bytes)) return '—';
  const gb = bytes / 1024 ** 3;
  return gb >= 1 ? `${number(gb, 1)} GB` : `${number(bytes / 1024 ** 2, 0)} MB`;
}

export const formatClock = (iso, withSeconds = false) => new Date(iso).toLocaleTimeString(getLocale(), {
  hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}), hour12: false,
});

// ---------- Scales ----------

/** Rounds up to 1, 2, 2.5 or 5 × 10^k, so the five gridline steps are round numbers. */
export function niceCeil(value) {
  if (!(value > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const n = value / power;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * power;
}

export const maxOf = (rows, keys) => rows.reduce(
  (max, row) => keys.reduce((m, key) => (row[key] != null && row[key] > m ? row[key] : m), max), 0);

/** Six round gridline values from 0 to yMax (yMax comes from niceCeil). */
export const yTicks = (yMax) => [0, 1, 2, 3, 4, 5].map((i) => (yMax * i) / 5);

/** One row per minute for recharts, with a clock label; x-axis ticks fall on every tenth minute. */
export function toRows(minutes) {
  const rows = minutes.map((m) => ({ ...m, label: formatClock(m.minute) }));
  const ticks = rows.filter((r) => new Date(r.minute).getMinutes() % 10 === 0).map((r) => r.label);
  return { rows, ticks };
}

/** Thresholds above the plotted range, for the caption under the chart. */
export const hiddenThresholds = (thresholds, yMax) => thresholds.filter((th) => th.value > yMax);

// Outcome of a request: these series mean good / bad, so they wear the status colours (with icon + label in the legend)
export const OUTCOMES = [
  { key: 'success', label: 'Successful (2xx–3xx)', status: 'good' },
  { key: 'clientErrors', label: 'Client errors (4xx)', status: 'warning' },
  { key: 'serverErrors', label: 'Server errors (5xx)', status: 'critical' },
];
