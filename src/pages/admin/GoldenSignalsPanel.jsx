import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Cpu, Gauge, HardDrive, Hourglass, Info, Layers, ListOrdered, MemoryStick, OctagonX, RefreshCw, Timer, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '../../api/client';
import { getGoldenSignals } from '../../api/adminApi';
import { ErrorBox, LoadingRow, PANEL, Panel, SECONDARY_BUTTON } from './ui';
import { formatDateTime } from './format';
import { ChartCard, Legend, LineTimeChart, Segmented, StatusLabel, TrafficChart, TrafficLight } from './GoldenSignalsCharts';
import {
  OUTCOMES, PERCENTILE, SERIES, STATUS, STATUS_RANK, formatBytes, formatClock, formatCount, formatDecimal, formatMs, formatPercent,
  hiddenThresholds, maxOf, niceCeil, statusOf, toRows,
} from './goldenSignals';

// "Golden Signals" tab: latency, traffic, errors and saturation of the last 60 minutes, measured inside the backend.
// Labels are English sentences (translation keys) – translated at render time with t(...).

const REFRESH_MS = 15000;

const SIGNALS = { latency: 'Latency', errors: 'Errors', saturation: 'Saturation' };

const RESOURCES = {
  cpu: { label: 'CPU', Icon: Cpu, judged: '5-min average' },
  memory: { label: 'Memory', Icon: MemoryStick, judged: '5-min average' },
  disk: { label: 'Disk', Icon: HardDrive, judged: 'Latest reading' },
  threadPool: { label: 'Thread pool queue', Icon: Layers, judged: '5-min average' },
  crawlQueue: { label: 'Crawl queue (late products)', short: 'Crawl queue', Icon: Hourglass, judged: 'Latest count' },
};

const LATENCY_GROUPS = [
  { value: 'successful', label: 'Successful', keys: ['p50', 'p95', 'p99'], count: 'apiCount' },
  { value: 'failed', label: 'Failed (5xx)', keys: ['failedP50', 'failedP95', 'failedP99'], count: 'failedCount' },
  { value: 'external', label: 'Waiting on stores & services', keys: ['externalP50', 'externalP95', 'externalP99'], count: 'externalCount' },
];
const PERCENTILES = ['p50', 'p95', 'p99'];

const isProblem = (status) => status === 'warning' || status === 'critical';
const hasValues = (rows, keys) => rows.some((r) => keys.some((k) => r[k] != null));

function resourceValue(t, resource, value = resource?.value) {
  if (value == null) return '—';
  if (resource.key === 'threadPool') return formatDecimal(value, 1);
  if (resource.key === 'crawlQueue') return t('{{n}} late', { n: formatCount(value) });
  return formatPercent(value, 0);
}

function uptime(t, since, now) {
  const minutes = Math.max(0, Math.floor((new Date(now) - new Date(since)) / 60000));
  return minutes < 60 ? t('{{m}} min', { m: minutes }) : t('{{h}} h {{m}} min', { h: Math.floor(minutes / 60), m: minutes % 60 });
}

export default function GoldenSignalsPanel() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return; // previous refresh still running → skip this one
    loadingRef.current = true;
    setLoading(true);
    const slowTimer = setTimeout(() => setSlow(true), 400); // only a slow refresh dims the old figures; no flash on a fast one
    try {
      setData(await getGoldenSignals());
      setError(null);
    } catch (err) {
      console.error(err);
      setError(err.response ? getErrorMessage(err, 'Couldn\'t load the golden signals.') : 'Can\'t reach the backend server.');
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Every 15 s while the browser tab is visible; at once when it becomes visible again
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const chart = useMemo(() => (data ? toRows(data.minutes) : null), [data]);

  if (error && !data) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <LoadingRow text={t('Loading golden signals…')} />;

  return (
    <div className={`space-y-6 transition-opacity duration-200 ${slow ? 'opacity-60' : ''}`} aria-busy={loading}>
      <OverallBanner data={data} loading={loading} error={error} onRefresh={load} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <LatencyTile data={data} />
        <TrafficTile data={data} />
        <ErrorsTile data={data} />
        <SaturationTile data={data} />
      </div>

      <LatencySection data={data} chart={chart} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <TrafficSection chart={chart} />
        <ErrorsSection data={data} chart={chart} />
      </div>

      <SaturationSection data={data} chart={chart} />

      <RoutesSection data={data} />
    </div>
  );
}

// ===== Overall status =====

function OverallBanner({ data, loading, error, onRefresh }) {
  const { t } = useTranslation();
  const overall = data.overall;
  const s = statusOf(overall);

  const resourceProblems = data.saturation.resources.filter((r) => isProblem(r.status))
    .map((r) => t(RESOURCES[r.key]?.short ?? RESOURCES[r.key]?.label ?? r.key));
  const problems = Object.keys(SIGNALS)
    .filter((key) => isProblem(data[key].status))
    .sort((a, b) => STATUS_RANK[data[b].status] - STATUS_RANK[data[a].status])
    .map((key) => `${t(SIGNALS[key])}${key === 'saturation' && resourceProblems.length ? ` (${resourceProblems.join(', ')})` : ''}: ${t(statusOf(data[key].status).label).toLowerCase()}`);

  const unjudged = Object.keys(SIGNALS).filter((key) => data[key].status === 'unknown').map((key) => t(SIGNALS[key]));
  const title = overall === 'good' && unjudged.length
    ? 'No problems found'
    : { good: 'All signals healthy', warning: 'Needs attention', critical: 'Critical problem' }[overall] ?? 'Waiting for data';
  const detail = overall === 'good'
    ? unjudged.length
      ? t('Nothing is over its threshold. Not judged yet, waiting for more requests: {{signals}}.', { signals: unjudged.join(', ') })
      : t('Latency, errors and saturation are all within their thresholds.')
    : isProblem(overall)
      ? problems.join(' · ')
      : t('Open a few pages of the site to create traffic. CPU and memory readings appear within 15 seconds.');

  return (
    <section className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-l-4 p-5" style={{ borderLeftColor: s.color }}>
        <TrafficLight status={overall} size={16} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <s.Icon size={20} style={{ color: s.color }} aria-hidden="true" />
            {t(title)}
          </h3>
          <p className="mt-0.5 text-sm text-slate-700">{detail}</p>
          <p className="mt-2 text-xs text-slate-500">
            {t('Judged on the last {{n}} minutes · collecting since {{since}} ({{uptime}}) · updated {{time}} · refreshes every 15 s', {
              n: data.windowMinutes,
              since: formatDateTime(data.collectingSince),
              uptime: uptime(t, data.collectingSince, data.generatedAt),
              time: formatClock(data.generatedAt, true),
            })}
            {error && <span className="ml-1 text-rose-700">· {t('last refresh failed')}</span>}
          </p>
        </div>
        <button onClick={onRefresh} disabled={loading} className={SECONDARY_BUTTON}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          {loading ? t('Refreshing') : t('Refresh')}
        </button>
      </div>
      <p className="flex items-start gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs leading-relaxed text-slate-500">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        {t('Measured inside the backend and kept in memory for the last 60 minutes: a restart or deploy starts the charts again from empty, and there is no long-term history. This page\'s own refreshes are not counted.')}
      </p>
    </section>
  );
}

// ===== The four tiles =====

function Fact({ label, value }) {
  return (
    <p className="flex items-baseline justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{value}</span>
    </p>
  );
}

/** Clicking a tile scrolls to its charts. */
function SignalTile({ target, Icon, title, status, statusText, value, unit, caption, children, footer }) {
  const { t } = useTranslation();
  const s = statusOf(status);
  const scroll = (e) => {
    e.preventDefault();
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <a href={`#${target}`} onClick={scroll}
      className={`${PANEL} relative flex flex-col overflow-hidden p-5 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500`}>
      <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: status === 'info' ? INFO_BAR : s.color }} aria-hidden="true" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
          <Icon size={16} aria-hidden="true" />
          {title}
        </p>
        {status === 'info' ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Info size={13} aria-hidden="true" />
            {t('No threshold')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-2">
            <TrafficLight status={status} />
            <span className="text-sm font-medium text-slate-800">{statusText ?? t(s.label)}</span>
          </span>
        )}
      </div>
      <p className="mt-4 text-[30px] font-semibold leading-none text-slate-900">
        {value}
        {unit && <span className="ml-1.5 text-base font-medium text-slate-500">{unit}</span>}
      </p>
      <p className="mt-1.5 text-xs text-slate-500">{caption}</p>
      <div className="mt-4 flex-1 space-y-1.5 text-sm">{children}</div>
      {footer && <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">{footer}</p>}
    </a>
  );
}

const INFO_BAR = '#cbd5e1';

function LatencyTile({ data }) {
  const { t } = useTranslation();
  const l = data.latency;
  const tooFew = l.status === 'unknown';
  return (
    <SignalTile target="gs-latency" Icon={Timer} title={t('Latency')} status={l.status}
      statusText={tooFew ? t('Too few requests') : undefined}
      value={formatMs(l.successful.p95)}
      caption={t('p95 of successful API requests · last {{n}} min', { n: data.windowMinutes })}
      footer={tooFew
        ? t('Judged once there are {{min}} successful requests in the window ({{count}} so far)', { min: l.minRequests, count: l.successful.count })
        : t('Amber from {{warn}} · red from {{critical}}', { warn: formatMs(l.warnMs), critical: formatMs(l.criticalMs) })}>
      <Fact label="p50 · p99" value={`${formatMs(l.successful.p50)} · ${formatMs(l.successful.p99)}`} />
      <Fact label={t('Failed requests (5xx), p95')} value={formatMs(l.failed.p95)} />
      <Fact label={t('Waiting on stores & services, p95')} value={formatMs(l.external.p95)} />
    </SignalTile>
  );
}

function TrafficTile({ data }) {
  const { t } = useTranslation();
  const tr = data.traffic;
  return (
    <SignalTile target="gs-traffic" Icon={Activity} title={t('Traffic')} status="info"
      value={formatDecimal(tr.requestsPerMinute, 1)} unit={t('req/min')}
      caption={t('Average of the last {{n}} min ({{count}} requests)', { n: data.windowMinutes, count: formatCount(tr.requests) })}
      footer={t('Traffic is demand, not health, so it has no threshold.')}>
      <Fact label={t('Last 60 min')} value={t('{{count}} requests · {{rate}}/min', { count: formatCount(tr.hourRequests), rate: formatDecimal(tr.hourRequestsPerMinute, 1) })} />
      <Fact label={t('Busiest minute')} value={tr.peakMinute ? t('{{count}} at {{time}}', { count: formatCount(tr.peakRequestsPerMinute), time: formatClock(tr.peakMinute) }) : '—'} />
      <Fact label={t('In progress now · most at once')} value={`${formatCount(tr.inFlight)} · ${formatCount(tr.maxInFlight)}`} />
    </SignalTile>
  );
}

function ErrorsTile({ data }) {
  const { t } = useTranslation();
  const e = data.errors;
  return (
    <SignalTile target="gs-errors" Icon={OctagonX} title={t('Errors')} status={e.status}
      statusText={e.status === 'unknown' ? t('No requests') : undefined}
      value={formatPercent(e.ratePercent, 1)}
      caption={t('Share of requests answered 5xx · last {{n}} min', { n: data.windowMinutes })}
      footer={t('Amber from {{warn}} · red from {{critical}} with at least {{min}} errors', {
        warn: formatPercent(e.warnPercent), critical: formatPercent(e.criticalPercent), min: e.criticalMinErrors,
      })}>
      <Fact label={t('5xx answers')} value={t('{{errors}} of {{requests}}', { errors: formatCount(e.serverErrors), requests: formatCount(e.requests) })} />
      <Fact label={t('4xx answers (client side, not errors)')} value={formatCount(e.clientErrors)} />
      <Fact label={t('Last 60 min')} value={e.hourRequests
        ? `${formatPercent(e.hourRatePercent, 1)} · ${t('{{errors}} of {{requests}}', { errors: formatCount(e.hourServerErrors), requests: formatCount(e.hourRequests) })}`
        : t('No requests')} />
    </SignalTile>
  );
}

function SaturationTile({ data }) {
  const { t } = useTranslation();
  const sat = data.saturation;
  const known = sat.resources.filter((r) => r.value != null);
  // Headline: the resource closest to trouble (worst light, then nearest to its amber threshold)
  const headline = [...known].sort((a, b) =>
    (STATUS_RANK[b.status] - STATUS_RANK[a.status]) || (b.value / (b.warn || 1)) - (a.value / (a.warn || 1)))[0];

  return (
    <SignalTile target="gs-saturation" Icon={Gauge} title={t('Saturation')} status={sat.status}
      value={headline ? resourceValue(t, headline) : '—'}
      unit={headline ? t(RESOURCES[headline.key]?.label ?? headline.key) : null}
      caption={headline ? t('Closest to its threshold · {{judged}}', { judged: t(RESOURCES[headline.key]?.judged ?? '').toLowerCase() }) : t('Waiting for the first reading')}
      footer={t('The light is the worst of the five resources.')}>
      {sat.resources.map((r) => (
        <p key={r.key} className="flex items-center justify-between gap-3">
          <StatusLabel status={r.status} size={14} className="text-slate-600" label={<span className="font-normal text-slate-500">{t(RESOURCES[r.key]?.label ?? r.key)}</span>} />
          <span className="font-medium text-slate-900">{resourceValue(t, r)}</span>
        </p>
      ))}
    </SignalTile>
  );
}

// ===== Latency =====

function LatencySection({ data, chart }) {
  const { t } = useTranslation();
  const [group, setGroup] = useState('successful');
  const g = LATENCY_GROUPS.find((x) => x.value === group);
  const l = data.latency;
  const summary = l[group];

  const series = g.keys.map((key, i) => ({
    key, label: PERCENTILES[i], color: PERCENTILE[PERCENTILES[i]], swatch: 'line', format: (v) => formatMs(v),
  }));
  const thresholds = group === 'successful'
    ? [
      { value: l.warnMs, label: `${t('Warning')} ${formatMs(l.warnMs)}` },
      { value: l.criticalMs, label: `${t('Critical')} ${formatMs(l.criticalMs)}` },
    ]
    : [];
  const yMax = niceCeil(Math.max(10, maxOf(chart.rows, g.keys) * 1.15));
  const above = hasValues(chart.rows, g.keys) ? hiddenThresholds(thresholds, yMax) : [];
  const hourCounts = { successful: l.successfulHour.count, failed: l.failedHour.count, external: l.externalHour.count };
  const emptyText = {
    successful: t('No successful API requests in the last 60 minutes yet'),
    failed: t('No failed requests in the last 60 minutes'),
    external: t('No requests to stores or other services in the last 60 minutes'),
  }[group];

  return (
    <ChartCard id="gs-latency" Icon={Timer} title={t('Latency')} subtitle={t('p50 / p95 / p99 per minute · last 60 minutes')}
      actions={(
        <Segmented value={group} onChange={setGroup} label={t('Requests shown')}
          options={LATENCY_GROUPS.map((x) => ({ value: x.value, label: t(x.label), count: formatCount(hourCounts[x.value]) }))} />
      )}
      legend={<Legend title={t('Last {{n}} min:', { n: data.windowMinutes })} items={series.map((s) => ({ ...s, type: 'line', value: formatMs(summary[s.label]) }))} />}
      table={{
        rows: chart.rows,
        columns: [
          ...series.map((s) => ({ key: s.key, label: s.label, format: formatMs })),
          { key: g.count, label: t('Requests'), format: formatCount },
        ],
      }}
      note={(
        <div className="space-y-3">
          <LatencyBreakdown data={data} />
          <p>
            {t('Successful = answered below 500 by our server and database alone; this group drives the light. Requests that wait on a store page, YouTube, Cloudinary or the mail server are measured apart, and every 5xx answer counts as failed.')}
            {above.length > 0 && <> {t('Above the plotted range: {{thresholds}}.', { thresholds: above.map((th) => th.label).join(', ') })}</>}
          </p>
        </div>
      )}>
      <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={series} yMax={yMax} yFormat={formatMs} thresholds={thresholds}
        emptyText={emptyText}
        footer={(row) => <p className="mt-1 border-t border-slate-100 pt-1 text-xs text-slate-500">{t('{{n}} requests in this minute', { n: formatCount(row[g.count]) })}</p>} />
    </ChartCard>
  );
}

/** Successful, failed and external requests side by side: the window and the hour. */
function LatencyBreakdown({ data }) {
  const { t } = useTranslation();
  const l = data.latency;
  const rows = LATENCY_GROUPS.map((g) => ({ ...g, window: l[g.value], hour: l[`${g.value}Hour`] }));

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2 text-left font-medium">{t('Requests')}</th>
            <th className="px-3 py-2 text-right font-medium">{t('Count · {{n}} min', { n: data.windowMinutes })}</th>
            <th className="px-3 py-2 text-right font-medium">p50</th>
            <th className="px-3 py-2 text-right font-medium">p95</th>
            <th className="px-3 py-2 text-right font-medium">p99</th>
            <th className="px-3 py-2 text-right font-medium">{t('Slowest')}</th>
            <th className="px-3 py-2 text-right font-medium">{t('Count · 60 min')}</th>
            <th className="px-3 py-2 text-right font-medium">{t('p95 · 60 min')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-900">
          {rows.map((r) => (
            <tr key={r.value}>
              <td className="px-3 py-2 text-left font-medium text-slate-700">
                {t(r.label)}
                {r.value === 'successful' && <span className="ml-2 text-xs font-normal text-slate-500">{t('drives the light')}</span>}
              </td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatCount(r.window.count)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMs(r.window.p50)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMs(r.window.p95)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMs(r.window.p99)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMs(r.window.max)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatCount(r.hour.count)}</td>
              <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{formatMs(r.hour.p95)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ===== Traffic and errors =====

function TrafficSection({ chart }) {
  const { t } = useTranslation();
  const series = OUTCOMES.map((o) => ({
    key: o.key, label: t(o.label), color: statusOf(o.status).color, Icon: statusOf(o.status).Icon, swatch: 'bar', format: formatCount,
  }));
  const hour = OUTCOMES.reduce((sum, o) => ({ ...sum, [o.key]: chart.rows.reduce((n, r) => n + (r[o.key] ?? 0), 0) }), {});

  return (
    <ChartCard id="gs-traffic" Icon={Activity} title={t('Traffic')} subtitle={t('Requests per minute by outcome · last 60 minutes')}
      legend={<Legend title={t('Last 60 min:')} items={series.map((s) => ({ ...s, type: 'bar', value: formatCount(hour[s.key]) }))} />}
      table={{
        rows: chart.rows,
        columns: [
          { key: 'requests', label: t('Requests'), format: formatCount },
          ...series.map((s) => ({ key: s.key, label: s.label, format: formatCount })),
        ],
      }}
      note={t('Each bar is one minute; the lighter bar on the right is the current minute, still filling up. 4xx answers are the visitor\'s side (wrong input, not signed in, not found), so only 5xx count as errors.')}>
      <TrafficChart rows={chart.rows} ticks={chart.ticks} series={series}
        emptyText={t('No requests in the last 60 minutes yet')}
        footer={(row) => <p className="mt-1 border-t border-slate-100 pt-1 text-xs text-slate-500">{t('{{n}} requests in total', { n: formatCount(row.requests) })}</p>} />
    </ChartCard>
  );
}

function ErrorShare({ label, rate, errors, requests }) {
  const { t } = useTranslation();
  return (
    <span className="whitespace-nowrap">
      {label}{' '}
      {requests ? (
        <>
          <span className="font-semibold text-slate-900">{formatPercent(rate, 2)}</span>{' '}
          <span className="text-slate-500">({t('{{errors}} of {{requests}}', { errors: formatCount(errors), requests: formatCount(requests) })})</span>
        </>
      ) : <span className="text-slate-500">{t('No requests')}</span>}
    </span>
  );
}

function ErrorsSection({ data, chart }) {
  const { t } = useTranslation();
  const e = data.errors;
  const thresholds = [
    { value: e.warnPercent, label: `${t('Warning')} ${formatPercent(e.warnPercent)}` },
    { value: e.criticalPercent, label: `${t('Critical')} ${formatPercent(e.criticalPercent)}` },
  ];
  const yMax = niceCeil(Math.max(maxOf(chart.rows, ['errorRatePercent']), e.criticalPercent) * 1.2);
  const series = [{
    key: 'errorRatePercent', label: t('answered 5xx'), color: STATUS.critical.color, swatch: 'line',
    format: (v, row) => `${formatPercent(v, 2)} · ${t('{{errors}} of {{requests}}', { errors: formatCount(row.serverErrors), requests: formatCount(row.requests) })}`,
  }];

  return (
    <ChartCard id="gs-errors" Icon={OctagonX} title={t('Errors')} subtitle={t('Share of requests answered 5xx, per minute · last 60 minutes')}
      legend={(
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
          <ErrorShare label={t('Last {{n}} min:', { n: data.windowMinutes })} rate={e.ratePercent} errors={e.serverErrors} requests={e.requests} />
          <ErrorShare label={t('Last 60 min:')} rate={e.hourRatePercent} errors={e.hourServerErrors} requests={e.hourRequests} />
        </p>
      )}
      table={{
        rows: chart.rows,
        columns: [
          { key: 'errorRatePercent', label: t('5xx share'), format: (v) => formatPercent(v, 2) },
          { key: 'serverErrors', label: t('5xx answers'), format: formatCount },
          { key: 'requests', label: t('Requests'), format: formatCount },
        ],
      }}
      note={t('A minute without requests is a gap, not 0%. Red also needs at least {{min}} errors, so one failure among a handful of requests stays amber.', { min: e.criticalMinErrors })}>
      <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={series} yMax={yMax} yFormat={(v) => formatPercent(v, 1)}
        thresholds={thresholds} emptyText={t('No requests in the last 60 minutes yet')} />
    </ChartCard>
  );
}

// ===== Saturation =====

function SaturationSection({ data, chart }) {
  const { t } = useTranslation();
  const sat = data.saturation;
  const resource = (key) => sat.resources.find((r) => r.key === key) ?? { key, warn: 0, critical: 0 };
  const cpu = resource('cpu');
  const memory = resource('memory');
  const pool = resource('threadPool');
  const queue = resource('crawlQueue');
  const percent = (v) => formatPercent(v, 1);
  const thresholdLines = (r, format) => [
    { value: r.warn, label: `${t('Warning')} ${format(r.warn)}` },
    { value: r.critical, label: `${t('Critical')} ${format(r.critical)}` },
  ];

  const cpuSeries = [
    { key: 'hostCpu', label: t('Whole server'), color: SERIES.first, swatch: 'line', format: percent },
    { key: 'processCpu', label: t('Backend process'), color: SERIES.second, swatch: 'line', format: percent },
  ];
  const memorySeries = [
    { key: 'hostMemory', label: t('Whole server'), color: SERIES.first, swatch: 'line', format: percent },
    { key: 'processMemory', label: t('Backend process'), color: SERIES.second, swatch: 'line', format: percent },
  ];
  const poolSeries = [
    { key: 'threadPoolQueue', label: t('Average'), color: SERIES.first, swatch: 'line', format: (v) => formatDecimal(v, 1) },
    { key: 'threadPoolQueueMax', label: t('Highest reading'), color: SERIES.second, swatch: 'line', format: (v) => formatDecimal(v, 0) },
  ];
  const queueSeries = [
    { key: 'crawlDue', label: t('Due now'), color: SERIES.first, swatch: 'line', format: formatCount },
    { key: 'crawlOverdue', label: t('Late by more than 15 min'), color: SERIES.second, swatch: 'line', format: formatCount },
  ];

  const poolThresholds = thresholdLines(pool, (v) => formatDecimal(v, 0));
  const poolMax = niceCeil(Math.max(maxOf(chart.rows, ['threadPoolQueue', 'threadPoolQueueMax']), pool.warn || 1) * 1.2);
  const queueThresholds = [
    { value: queue.warn, label: t('Warning from {{n}} late', { n: queue.warn }) },
    { value: queue.critical, label: t('Critical from {{n}} late', { n: queue.critical }) },
  ];
  const queueMax = niceCeil(Math.max(maxOf(chart.rows, ['crawlDue', 'crawlOverdue']), queue.critical || 1) * 1.2);
  const noReading = t('Waiting for the first reading (every 15 s)');
  const tableOf = (series) => ({ rows: chart.rows, columns: series.map((s) => ({ key: s.key, label: s.label, format: s.format })) });
  const aboveNote = (thresholds, yMax, keys) => {
    const above = hasValues(chart.rows, keys) ? hiddenThresholds(thresholds, yMax) : [];
    return above.length ? ` ${t('Above the plotted range: {{thresholds}}.', { thresholds: above.map((th) => th.label).join(', ') })}` : '';
  };

  return (
    <section className="space-y-4">
      <div id="gs-saturation" className="scroll-mt-6">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <Gauge size={19} className="text-slate-500" aria-hidden="true" />
          {t('Saturation')}
        </h3>
        <p className="mt-0.5 text-sm text-slate-500">{t('How full the server is: CPU, memory, disk, the .NET thread pool and the crawl queue')}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartCard id="gs-cpu" Icon={Cpu} title={t('CPU')} subtitle={t('Busy share of all cores, average per minute')}
          legend={<Legend title={t('Now:')} items={[
            { ...cpuSeries[0], type: 'line', value: percent(sat.host?.cpuPercent) },
            { ...cpuSeries[1], type: 'line', value: percent(sat.process?.cpuPercent) },
          ]} />}
          table={tableOf([...cpuSeries, { key: 'hostCpuMax', label: t('Whole server, highest'), format: percent }])}
          note={cpu.source === 'process'
            ? t('This system gives no whole-server figure, so the light uses the backend process.')
            : t('Read every 15 s. The whole-server figure includes the database and the crawler\'s browser, which share the machine with the API.')}>
          <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={cpuSeries} yMax={100} yFormat={(v) => `${v}%`}
            thresholds={thresholdLines(cpu, (v) => formatPercent(v, 0))} emptyText={noReading} />
        </ChartCard>

        <ChartCard id="gs-memory" Icon={MemoryStick} title={t('Memory (RAM)')} subtitle={t('Used memory, % of the server\'s total')}
          legend={<Legend title={t('Now:')} items={[
            { ...memorySeries[0], type: 'line', value: sat.host?.memoryTotalBytes ? t('{{used}} of {{total}}', { used: formatBytes(sat.host.memoryUsedBytes), total: formatBytes(sat.host.memoryTotalBytes) }) : '—' },
            { ...memorySeries[1], type: 'line', value: formatBytes(sat.process?.workingSetBytes) },
          ]} />}
          table={tableOf(memorySeries)}
          note={t('Used = total minus available: file cache the system can free at once is not counted.')}>
          <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={memorySeries} yMax={100} yFormat={(v) => `${v}%`}
            thresholds={thresholdLines(memory, (v) => formatPercent(v, 0))} emptyText={noReading} />
        </ChartCard>

        <ChartCard id="gs-thread-pool" Icon={Layers} title={t('Thread pool queue')} subtitle={t('.NET work items waiting for a free thread')}
          legend={<Legend title={t('Per minute:')} items={[
            { ...poolSeries[0], type: 'line' },
            { ...poolSeries[1], type: 'line' },
            { label: t('Queued now'), type: 'none', value: formatDecimal(sat.process?.threadPoolQueue, 0) },
            { label: t('Threads'), type: 'none', value: formatCount(sat.process?.threadPoolThreads) },
          ]} />}
          table={tableOf(poolSeries)}
          note={t('Stays at 0 while the server keeps up; a growing queue means requests wait before they even start.') + aboveNote(poolThresholds, poolMax, ['threadPoolQueue', 'threadPoolQueueMax'])}>
          <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={poolSeries} yMax={poolMax} yFormat={(v) => formatDecimal(v, 1)}
            thresholds={poolThresholds} emptyText={noReading} />
        </ChartCard>

        <ChartCard id="gs-crawl-queue" Icon={Hourglass} title={t('Crawl queue')} subtitle={t('Tracked products waiting for their price check')}
          legend={<Legend title={t('Now:')} items={[
            { ...queueSeries[0], type: 'line', value: formatCount(sat.crawlQueue?.due) },
            { ...queueSeries[1], type: 'line', value: formatCount(sat.crawlQueue?.overdue) },
            { label: t('Tracked'), type: 'none', value: formatCount(sat.crawlQueue?.tracked) },
          ]} />}
          table={tableOf(queueSeries)}
          note={t('Counted once a minute. The price job runs every minute, so a few products are due at any moment; late means more than 15 minutes past their check time (same rule as Scraper Monitoring).') + aboveNote(queueThresholds, queueMax, ['crawlDue', 'crawlOverdue'])}>
          <LineTimeChart rows={chart.rows} ticks={chart.ticks} series={queueSeries} yMax={queueMax} yFormat={(v) => formatDecimal(v, 0)}
            thresholds={queueThresholds} emptyText={t('Waiting for the first count (every minute)')} />
        </ChartCard>
      </div>

      <SaturationDetails data={data} />
    </section>
  );
}

function SaturationDetails({ data }) {
  const { t } = useTranslation();
  const { host, process, crawlQueue } = data.saturation;
  const threshold = (r) => `${resourceValue(t, r, r.warn)} · ${resourceValue(t, r, r.critical)}`;
  const details = {
    cpu: host ? t('{{cores}} cores · backend process {{cpu}}', { cores: host.processorCount, cpu: formatPercent(process?.cpuPercent) }) : '—',
    memory: host?.memoryTotalBytes
      ? t('{{used}} of {{total}} used · backend {{process}} (managed heap {{heap}})', {
        used: formatBytes(host.memoryUsedBytes), total: formatBytes(host.memoryTotalBytes),
        process: formatBytes(process?.workingSetBytes), heap: formatBytes(process?.gcHeapBytes),
      })
      : '—',
    disk: host?.diskTotalBytes ? t('{{free}} free of {{total}}', { free: formatBytes(host.diskFreeBytes), total: formatBytes(host.diskTotalBytes) }) : '—',
    threadPool: process ? t('{{n}} threads', { n: formatCount(process.threadPoolThreads) }) : '—',
    crawlQueue: crawlQueue
      ? t('{{tracked}} tracked · {{due}} due now · counted at {{time}}', { tracked: formatCount(crawlQueue.tracked), due: formatCount(crawlQueue.due), time: formatClock(crawlQueue.at, true) })
      : '—',
  };

  return (
    <Panel title={t('Saturation details')} subtitle={t('What each light is judged on, and its thresholds')}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="py-2 pr-3 text-left font-medium">{t('Resource')}</th>
              <th className="px-3 py-2 text-left font-medium">{t('Status')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Judged on')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Now')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Highest · 5 min')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('Amber · red from')}</th>
              <th className="py-2 pl-3 text-left font-medium">{t('Details')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.saturation.resources.map((r) => {
              const meta = RESOURCES[r.key] ?? { label: r.key, Icon: Gauge, judged: '' };
              return (
                <tr key={r.key} className="align-top">
                  <td className="py-2.5 pr-3">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <meta.Icon size={15} className="text-slate-400" aria-hidden="true" />
                      {t(meta.label)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5"><StatusLabel status={r.status} size={15} className="text-sm" /></td>
                  <td className="px-3 py-2.5 text-right text-slate-900 tabular-nums whitespace-nowrap">
                    {resourceValue(t, r)}
                    <span className="block text-xs text-slate-500">{t(meta.judged)}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-900 tabular-nums whitespace-nowrap">{resourceValue(t, r, r.current)}</td>
                  <td className="px-3 py-2.5 text-right text-slate-900 tabular-nums whitespace-nowrap">{resourceValue(t, r, r.max)}</td>
                  <td className="px-3 py-2.5 text-right text-slate-700 tabular-nums whitespace-nowrap">{threshold(r)}</td>
                  <td className="py-2.5 pl-3 text-slate-600">{details[r.key] ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ===== Routes =====

function RouteName({ route, external }) {
  const { t } = useTranslation();
  const special = route.startsWith('(');
  const space = route.indexOf(' ');
  const method = special || space < 0 ? null : route.slice(0, space);
  const path = method ? route.slice(space + 1) : route;
  const text = route === '(unmatched)' ? t('No matching route (wrong URLs, scanners)')
    : route === '(other routes)' ? t('Other routes') : path;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {method && <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">{method}</span>}
      <span className={`truncate font-mono text-[13px] ${method ? 'text-slate-800' : 'italic text-slate-500'}`} title={path}>{text}</span>
      {external && (
        <span className="shrink-0 rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-800">{t('Waits on a store or service')}</span>
      )}
    </div>
  );
}

function RoutesSection({ data }) {
  const { t } = useTranslation();
  const [sort, setSort] = useState('requests');
  const [expanded, setExpanded] = useState(false);
  const warnMs = data.latency.warnMs;
  const routes = [...data.routes].sort(sort === 'requests'
    ? (a, b) => b.requests - a.requests
    : (a, b) => (b.p95 ?? -1) - (a.p95 ?? -1));
  const shown = expanded ? routes : routes.slice(0, 10);

  return (
    <Panel title={<span id="gs-routes" className="flex scroll-mt-6 items-center gap-2"><ListOrdered size={17} className="text-slate-500" aria-hidden="true" />{t('Routes · last 60 minutes')}</span>}
      subtitle={t('Grouped by route template, so ids in the URL do not split a route; latency covers every outcome')}
      actions={(
        <Segmented value={sort} onChange={setSort} label={t('Sort routes')}
          options={[{ value: 'requests', label: t('Most requested') }, { value: 'p95', label: t('Slowest (p95)') }]} />
      )}>
      {routes.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{t('No requests in the last 60 minutes yet')}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col />
                <col className="w-24" /><col className="w-16" /><col className="w-20" /><col className="w-24" /><col className="w-24" /><col className="w-24" />
              </colgroup>
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3 text-left font-medium">{t('Route')}</th>
                  <th className="px-3 py-2 text-right font-medium">{t('Requests')}</th>
                  <th className="px-3 py-2 text-right font-medium">4xx</th>
                  <th className="px-3 py-2 text-right font-medium">5xx</th>
                  <th className="px-3 py-2 text-right font-medium">p50</th>
                  <th className="px-3 py-2 text-right font-medium">p95</th>
                  <th className="py-2 pl-3 text-right font-medium">p99</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((r) => (
                  <tr key={r.route}>
                    <td className="py-2 pr-3"><RouteName route={r.route} external={r.external} /></td>
                    <td className="px-3 py-2 text-right text-slate-900 tabular-nums whitespace-nowrap">{formatCount(r.requests)}</td>
                    <td className="px-3 py-2 text-right text-slate-600 tabular-nums whitespace-nowrap">{formatCount(r.clientErrors)}</td>
                    <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">
                      {r.serverErrors > 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                          <OctagonX size={13} style={{ color: STATUS.critical.color }} aria-hidden="true" />
                          {formatCount(r.serverErrors)}
                        </span>
                      ) : <span className="text-slate-400">0</span>}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-900 tabular-nums whitespace-nowrap">{formatMs(r.p50)}</td>
                    <td className="px-3 py-2 text-right text-slate-900 tabular-nums whitespace-nowrap">
                      {!r.external && r.p95 >= warnMs && (
                        <TriangleAlert size={13} className="mr-1 inline -translate-y-px" style={{ color: STATUS.warning.color }}
                          aria-label={t('Above the latency warning threshold')} />
                      )}
                      {formatMs(r.p95)}
                    </td>
                    <td className="py-2 pl-3 text-right text-slate-900 tabular-nums whitespace-nowrap">{formatMs(r.p99)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {routes.length > 10 && (
            <button type="button" onClick={() => setExpanded((v) => !v)}
              className="mt-3 text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline">
              {expanded ? t('Show fewer routes') : t('Show all {{n}} routes', { n: routes.length })}
            </button>
          )}
        </>
      )}
    </Panel>
  );
}

