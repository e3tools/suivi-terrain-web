import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, downloadFile } from '../api/client';
import type { WarningEntry, WarningPayload, WarningSummary } from '../api/types';
import { canConfirmPositions, isRdpOrAdmin, useAuth } from '../auth/AuthContext';
import { Icon } from '../components/Icon';
import { StatTile } from '../components/StatTile';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDate, formatDateRange, formatDateTime, formatMonth, formatDays, isoWeek, t, tn } from '../i18n';
import { errorMessage, exportErrorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/**
 * BR-14 weekly warning. Information only (DEC-6): no acknowledge button, no action column,
 * no escalation state. Do not add them.
 */
export function WarningPage() {
  const { user } = useAuth();
  const wide = isRdpOrAdmin(user?.role);
  const [params, setParams] = useSearchParams();
  const week = params.get('week');
  const weeks = useApi<WarningSummary[]>('/warnings/');
  const warning = useApi<WarningPayload | null>(week ? `/warnings/${week}/` : '/warnings/latest/');
  const [busy, setBusy] = useState<'export' | 'regen' | null>(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const w = warning.data;

  const exportCsv = async () => {
    if (!w) return;
    setBusy('export');
    setActionError('');
    setNotice('');
    try {
      await downloadFile(`/warnings/${w.week_of}/?format=csv`, `warning-${w.week_of}.csv`);
    } catch (err) {
      setActionError(exportErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const regenerate = async () => {
    if (!w) return;
    if (!window.confirm(t('warning.regenerateConfirm', { date: formatDate(w.week_of, 'long') }))) return;
    setBusy('regen');
    setActionError('');
    setNotice('');
    try {
      const fresh = await api.post<WarningPayload>('/warnings/generate/', { week_of: w.week_of });
      warning.setData(fresh);
      weeks.reload();
      setNotice(t('warning.regenerated'));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{w ? t('warning.title', { week: isoWeek(w.period_start) }) : t('nav.warning')}</h1>
          {w && (
            <p className="text-secondary mb-0">
              {t('warning.subtitle', {
                period: formatDateRange(w.period_start, w.period_end),
                generated: formatDateTime(w.generated_at),
              })}{' '}
              · {w.filtered_to_region ? t('warning.subtitleRegion') : w.filtered_to_team ? t('warning.subtitleSc') : t('warning.subtitleRdp')}
            </p>
          )}
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2 mw-100">
          {weeks.data && weeks.data.length > 0 && (
            <>
              <label htmlFor="week-pick" className="form-label fw-semibold mb-0">
                {t('warning.weekPicker')}
              </label>
              <select
                id="week-pick"
                className="form-select w-auto mw-100"
                value={week ?? w?.week_of ?? ''}
                onChange={(e) => {
                  setNotice('');
                  setActionError('');
                  setParams({ week: e.target.value });
                }}
              >
                {weeks.data.map((s) => (
                  <option key={s.week_of} value={s.week_of}>
                    {t('warning.weekOption', {
                      week: isoWeek(s.period_start),
                      period: formatDateRange(s.period_start, s.period_end),
                    })}
                  </option>
                ))}
              </select>
            </>
          )}
          {w && (
            <button type="button" className="btn btn-outline-secondary" onClick={() => void exportCsv()} disabled={busy !== null}>
              <Icon name="download" /> {busy === 'export' ? t('warning.exporting') : t('warning.export')}
            </button>
          )}
          {w && wide && (
            <button type="button" className="btn btn-outline-secondary" onClick={() => void regenerate()} disabled={busy !== null}>
              <Icon name="refresh" /> {busy === 'regen' ? t('warning.regenerating') : t('warning.regenerate')}
            </button>
          )}
        </div>
      </div>

      {actionError && <Notice tone="bad">{actionError}</Notice>}
      {notice && <Notice tone="good">{notice}</Notice>}
      {warning.loading && !w && <Loading />}
      {warning.error != null && <ErrorBox error={warning.error} onRetry={warning.reload} />}
      {!warning.loading && warning.error == null && !w && <Empty>{t('warning.none')}</Empty>}

      {w && (
        <>
          <SummaryBand w={w} />
          <section className="card mb-4">
            {w.entries.length === 0 ? (
              <div className="card-body">
                <Empty>{t('warning.empty')}</Empty>
              </div>
            ) : (
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <caption className="visually-hidden">{t('warning.table.caption')}</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.rank')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.name')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.role')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.area')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.since')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.delta')}</th>
                        <th scope="col" className="text-secondary small text-uppercase">{t('warning.col.supervisor')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {w.entries.map((e) => (
                        <EntryRow key={`${e.kind}-${e.user_id}-${e.rank}`} e={e} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {w?.activity && (
        // The week's field activity, for information (DEC-6: nothing to acknowledge or act on here).
        <section className="card mb-4" aria-labelledby="activity-heading">
          <div className="card-header bg-white">
            <h2 id="activity-heading" className="h5 mb-0">
              {t(w.filtered_to_team ? 'warning.activity.titleTeam' : 'warning.activity.title')}
            </h2>
          </div>
          <div className="card-body">
            <div className="row g-3">
              <div className="col-12 col-sm-6 col-lg-3">
                <p className="text-secondary small fw-semibold text-uppercase mb-1">{t('warning.activity.checkins')}</p>
                <p className="stat-value mb-0">{w.activity.checkins}</p>
                <p className="text-secondary small mb-0">
                  {t('warning.activity.verified', { count: w.activity.checkins_verified })}
                </p>
                {!!w.activity.checkins_cancelled && (
                  <p className="text-secondary small mb-0">
                    {t('warning.activity.cancelled', { count: w.activity.checkins_cancelled })}
                  </p>
                )}
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <p className="text-secondary small fw-semibold text-uppercase mb-1">{t('warning.activity.newSites')}</p>
                <p className="stat-value mb-0">{w.activity.new_sites}</p>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <p className="text-secondary small fw-semibold text-uppercase mb-1">{t('warning.activity.positions')}</p>
                <p className="stat-value mb-0">{w.activity.pending_positions}</p>
                {w.activity.pending_positions > 0 && canConfirmPositions(user?.role) && (
                  <Link className="small" to="/coordonnees">
                    {t('warning.activity.positionsLink')}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="alert alert-info mb-0">
        <Icon name="info" size={20} />
        <p className="mb-0 text-body">{t('warning.footer')}</p>
      </div>
    </>
  );
}

function SummaryBand({ w }: { w: WarningPayload }) {
  const s = w.summary;
  const prevWeek = isoWeek(addDays(w.period_start, -7));
  let compare = t('warning.compare.none');
  if (s.previous_over_threshold != null) {
    const key =
      s.over_threshold > s.previous_over_threshold
        ? 'warning.compare.worse'
        : s.over_threshold < s.previous_over_threshold
          ? 'warning.compare.better'
          : 'warning.compare.same';
    compare = t(key, { week: prevWeek, count: s.previous_over_threshold });
  }
  const tiles: { label: string; value: React.ReactNode }[] = [
    {
      label: t('warning.band.over'),
      value: (
        <>
          {s.over_threshold}{' '}
          <span className="band-of">{t('warning.band.overOf', { total: w.total_field_staff })}</span>
        </>
      ),
    },
    { label: t('warning.band.quota'), value: s.quota_at_risk },
    { label: t('warning.band.paused'), value: w.paused_count },
    { label: t('warning.band.highRisk'), value: w.overdue_high_risk_reviews },
  ];
  if (s.rotation > 0) tiles.push({ label: t('warning.band.rotation'), value: s.rotation });
  return (
    <section className="mb-4" aria-label={t('nav.warning')}>
      <div className="row g-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="col-12 col-sm-6 col-lg">
            <StatTile tone="neutral" icon="people" label={tile.label} value={tile.value} />
          </div>
        ))}
      </div>
      <p className="text-secondary mt-3 mb-0">{compare}</p>
    </section>
  );
}

const num = (v: unknown): number => (typeof v === 'number' ? v : 0);

function EntryRow({ e }: { e: WarningEntry }) {
  const role = t(`role.${e.role}`);
  const severe =
    e.kind === 'regularity' &&
    e.days_since_last_verified != null &&
    e.threshold_days != null &&
    e.days_since_last_verified >= e.threshold_days * 1.5;

  let since: React.ReactNode;
  let delta: React.ReactNode;
  if (e.kind === 'regularity') {
    since = (
      <span className={`fw-semibold text-nowrap ${severe ? 'text-danger' : 'text-warning'}`}>{formatDays(e.days_since_last_verified ?? 0)}</span>
    );
    delta = <Delta days={e.delta_days} isNew={Boolean(e.detail.new)} />;
  } else if (e.kind === 'quota' && e.detail.quota === 'regional') {
    since = t('warning.quota.regional', { visits: num(e.detail.visits_in_window) });
    delta = (
      <span className="d-inline-flex align-items-center gap-1 fw-medium text-warning">
        <Icon name="dash" />
        {e.detail.status === 'failing'
          ? t('warning.quota.regionalFailing')
          : tn('warning.quota.regionalLeft', num(e.detail.days_left))}
      </span>
    );
  } else if (e.kind === 'quota') {
    since = t('warning.quota.national', { month: formatMonth(String(e.detail.month ?? '')) });
    delta = (
      <span className="d-inline-flex align-items-center gap-1 fw-medium text-warning">
        <Icon name="dash" />
        {tn('warning.quota.nationalDays', num(e.detail.field_days))}
      </span>
    );
  } else {
    since = tn('warning.rotation', num(e.detail.count));
    delta = <span className="text-secondary">{t('app.none')}</span>;
  }

  return (
    <tr className={severe ? 'table-danger' : undefined}>
      <td className={severe ? 'text-danger fw-bold' : 'text-secondary fw-semibold'}>{e.rank}</td>
      <th scope="row" className="fw-bold">
        <Link to={`/equipe/${e.user_id}`}>
          {e.full_name}
        </Link>
      </th>
      <td className="text-secondary text-nowrap">
        {e.threshold_days != null ? t('warning.roleThreshold', { role, days: t('unit.daysShort', { count: e.threshold_days }) }) : role}
      </td>
      <td>{e.area || t('app.none')}</td>
      <td>{since}</td>
      <td className="text-nowrap">{delta}</td>
      <td className="text-secondary">{e.supervisor ?? (e.role === 'sc' ? t('warning.reportsToRdp') : t('app.none'))}</td>
    </tr>
  );
}

function Delta({ days, isNew }: { days: number | null; isNew: boolean }) {
  if (days == null) {
    return isNew ? (
      <span className="d-inline-flex align-items-center gap-1 fw-medium text-warning">
        <Icon name="star" />
        {t('warning.delta.new')}
      </span>
    ) : (
      <span className="text-secondary">{t('app.none')}</span>
    );
  }
  if (days > 0)
    return (
      <span className="d-inline-flex align-items-center gap-1 fw-medium text-danger">
        <Icon name="arrowUp" />
        {t('warning.delta.worse', { days })}
      </span>
    );
  if (days < 0)
    return (
      <span className="d-inline-flex align-items-center gap-1 fw-medium text-success">
        <Icon name="arrowDown" />
        {t('warning.delta.better', { days: Math.abs(days) })}
      </span>
    );
  return (
    <span className="d-inline-flex align-items-center gap-1 fw-medium text-secondary">
      <Icon name="dash" />
      {t('warning.delta.same')}
    </span>
  );
}
