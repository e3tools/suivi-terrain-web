import { useEffect, useMemo, useState } from 'react';
import { downloadFile } from '../api/client';
import type { Baseline, Role, Threshold } from '../api/types';
import { Icon } from '../components/Icon';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDate, t, tn } from '../i18n';
import { exportErrorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

const ROLES: Role[] = ['ft', 'fc', 'sc'];
const MAX_DAY = 21; // bars for 0…20 days, then one "21+" bar
const WEEK_CHOICES = [4, 8, 12, 26];

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo));
}

/** Story 5.6: the observed distribution that will replace the placeholder thresholds. */
export function BaselinePage() {
  const [weeks, setWeeks] = useState(8);
  const res = useApi<Baseline>(`/compliance/baseline/?weeks=${weeks}`);
  const thresholds = useApi<Threshold[]>('/config/thresholds/');
  const [week, setWeek] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    if (res.data?.weeks.length && !res.data.weeks.includes(week)) setWeek(res.data.weeks[res.data.weeks.length - 1]);
  }, [res.data, week]);

  const rows = useMemo(() => (res.data?.rows ?? []).filter((r) => r.week_ending === week), [res.data, week]);
  const pausedCount = rows.filter((r) => r.paused).length;
  const thresholdFor = (role: Role) => thresholds.data?.find((th) => th.role === role)?.days;

  const exportCsv = async () => {
    setExporting(true);
    setExportError('');
    try {
      await downloadFile(`/compliance/baseline/?weeks=${weeks}&format=csv`, 'baseline.csv');
    } catch (err) {
      setExportError(exportErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{t('baseline.title')}</h1>
          <p className="text-secondary mb-0">{t('baseline.subtitle')}</p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2 mw-100">
          <label htmlFor="bl-weeks" className="form-label fw-semibold mb-0">
            {t('baseline.weeks')}
          </label>
          <select id="bl-weeks" className="form-select w-auto mw-100" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
            {WEEK_CHOICES.map((n) => (
              <option key={n} value={n}>
                {t('baseline.weeksOption', { count: n })}
              </option>
            ))}
          </select>
          {res.data && (
            <>
              <label htmlFor="bl-week" className="form-label fw-semibold mb-0">
                {t('baseline.week')}
              </label>
              <select id="bl-week" className="form-select w-auto mw-100" value={week} onChange={(e) => setWeek(e.target.value)}>
                {[...res.data.weeks].reverse().map((w) => (
                  <option key={w} value={w}>
                    {formatDate(w, 'long')}
                  </option>
                ))}
              </select>
            </>
          )}
          <button type="button" className="btn btn-outline-secondary" onClick={() => void exportCsv()} disabled={exporting}>
            <Icon name="download" /> {t('baseline.export')}
          </button>
        </div>
      </div>
      {exportError && <Notice tone="bad">{exportError}</Notice>}
      {res.loading && !res.data && <Loading />}
      {res.error != null && <ErrorBox error={res.error} onRetry={res.reload} />}
      {res.data && week && (
        <>
          <h2 className="h5 mb-1">{t('baseline.chartTitle', { date: formatDate(week, 'long') })}</h2>
          <p className="text-secondary mb-1">{t('baseline.chartDesc')}</p>
          {pausedCount > 0 && <p className="text-secondary mb-1">{tn('baseline.pausedExcluded', pausedCount)}</p>}
          {rows.length === 0 && <Empty>{t('baseline.empty')}</Empty>}
          <div className="row g-3 mt-2 mb-4">
            {ROLES.map((role) => (
              <div key={role} className="col-12 col-md-6 col-xl-4">
                <Histogram
                  role={role}
                  values={rows.filter((r) => r.role === role && !r.paused).map((r) => r.days_since_last_verified)}
                  threshold={thresholdFor(role)}
                />
              </div>
            ))}
          </div>
          {rows.length > 0 && (
            <details className="card mb-4 baseline-details">
              <summary className="card-header bg-white fw-semibold">{t('baseline.tableCaption')}</summary>
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <caption className="visually-hidden">{t('baseline.tableCaption')}</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="text-secondary small text-uppercase">{t('baseline.col.name')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('baseline.col.role')}</th>
                        <th scope="col" className="text-secondary small text-uppercase text-end">{t('baseline.col.days')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('baseline.col.paused')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...rows]
                        .sort((a, b) => b.days_since_last_verified - a.days_since_last_verified)
                        .map((r) => (
                          <tr key={r.user_id}>
                            <th scope="row" className={r.paused ? 'fw-normal text-secondary' : undefined}>{r.full_name}</th>
                            <td className={r.paused ? 'text-secondary' : undefined}>{t(`role.${r.role}`)}</td>
                            <td className={r.paused ? 'text-end text-secondary' : 'text-end'}>{r.days_since_last_verified}</td>
                            <td className={r.paused ? 'text-secondary' : undefined}>{r.paused ? t('visit.yes') : t('visit.no')}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          )}
        </>
      )}
    </>
  );
}

function Histogram({ role, values, threshold }: { role: Role; values: number[]; threshold?: number }) {
  const counts = Array.from({ length: MAX_DAY + 1 }, () => 0);
  values.forEach((v) => (counts[Math.min(Math.max(v, 0), MAX_DAY)] += 1));
  const peak = Math.max(1, ...counts);
  const sorted = [...values].sort((a, b) => a - b);
  const W = 440;
  const H = 170;
  const padL = 8;
  const padB = 26;
  const padT = 18;
  const bw = (W - padL * 2) / counts.length;
  const barH = (n: number) => ((H - padB - padT) * n) / peak;
  const titleId = `hist-${role}`;

  return (
    <figure className="card h-100 mb-0" aria-labelledby={titleId}>
      <div className="card-body d-flex flex-column gap-1">
        <figcaption id={titleId}>
          <span className="fw-semibold">{t(`roleLong.${role}`)}</span> · {tn('baseline.people', values.length)}
          {threshold != null && <span className="text-secondary"> · {t('baseline.threshold', { days: threshold })}</span>}
        </figcaption>
        {values.length > 0 && (
          <p className="text-secondary small mb-1">
            {t('baseline.stats', { median: quantile(sorted, 0.5), p75: quantile(sorted, 0.75), max: sorted[sorted.length - 1] })}
          </p>
        )}
        <svg viewBox={`0 0 ${W} ${H}`} className="hist-svg" role="img" aria-label={histLabel(counts)}>
          <line x1={padL} x2={W - padL} y1={H - padB} y2={H - padB} className="hist-axis" />
          {counts.map((n, i) => {
            const x = padL + i * bw;
            const over = threshold != null && i > threshold;
            const h = barH(n);
            return (
              <g key={i}>
                {n > 0 && (
                  <>
                    <rect x={x + 1.5} y={H - padB - h} width={bw - 3} height={h} rx={2} className={over ? 'hist-bar hist-over' : 'hist-bar'} />
                    <text x={x + bw / 2} y={H - padB - h - 4} textAnchor="middle" className="hist-count">
                      {n}
                    </text>
                  </>
                )}
                {(i % 5 === 0 || i === MAX_DAY) && (
                  <text x={x + bw / 2} y={H - padB + 15} textAnchor="middle" className="hist-tick">
                    {i === MAX_DAY ? `${MAX_DAY}+` : i}
                  </text>
                )}
              </g>
            );
          })}
          {threshold != null && threshold < MAX_DAY && (
            <g>
              <line
                x1={padL + (threshold + 1) * bw}
                x2={padL + (threshold + 1) * bw}
                y1={padT - 10}
                y2={H - padB}
                className="hist-threshold"
              />
              <text x={padL + (threshold + 1) * bw + 4} y={padT - 2} className="hist-tick">
                {t('baseline.thresholdShort')}
              </text>
            </g>
          )}
        </svg>
      </div>
    </figure>
  );
}

function histLabel(counts: number[]): string {
  return counts
    .map((n, i) => (n ? `${i === MAX_DAY ? `${MAX_DAY}+` : i} : ${n}` : null))
    .filter(Boolean)
    .join(', ');
}
