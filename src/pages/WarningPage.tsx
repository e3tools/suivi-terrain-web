import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, downloadFile } from '../api/client';
import type { WarningEntry, WarningPayload, WarningSummary } from '../api/types';
import { isRdpOrAdmin, useAuth } from '../auth/AuthContext';
import { Icon } from '../components/Icon';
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
    <div className="page-inner">
      <div className="page-head">
        <div>
          <h1>{w ? t('warning.title', { week: isoWeek(w.period_start) }) : t('nav.warning')}</h1>
          {w && (
            <p className="page-sub">
              {t('warning.subtitle', {
                period: formatDateRange(w.period_start, w.period_end),
                generated: formatDateTime(w.generated_at),
              })}{' '}
              · {w.filtered_to_team ? t('warning.subtitleSc') : t('warning.subtitleRdp')}
            </p>
          )}
        </div>
        <div className="page-tools">
          {weeks.data && weeks.data.length > 0 && (
            <>
              <label htmlFor="week-pick">{t('warning.weekPicker')}</label>
              <select
                id="week-pick"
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
            <button type="button" className="btn btn-secondary" onClick={() => void exportCsv()} disabled={busy !== null}>
              <Icon name="download" /> {busy === 'export' ? t('warning.exporting') : t('warning.export')}
            </button>
          )}
          {w && wide && (
            <button type="button" className="btn btn-secondary" onClick={() => void regenerate()} disabled={busy !== null}>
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
          <section className="card card-table">
            {w.entries.length === 0 ? (
              <Empty>{t('warning.empty')}</Empty>
            ) : (
              <div className="table-wrap">
                <table className="table warning-table">
                  <caption className="visually-hidden">{t('warning.table.caption')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('warning.col.rank')}</th>
                      <th scope="col">{t('warning.col.name')}</th>
                      <th scope="col">{t('warning.col.role')}</th>
                      <th scope="col">{t('warning.col.area')}</th>
                      <th scope="col">{t('warning.col.since')}</th>
                      <th scope="col">{t('warning.col.delta')}</th>
                      <th scope="col">{t('warning.col.supervisor')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {w.entries.map((e) => (
                      <EntryRow key={`${e.kind}-${e.user_id}-${e.rank}`} e={e} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <div className="info-box">
        <Icon name="info" size={20} />
        <p>{t('warning.footer')}</p>
      </div>
    </div>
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
  return (
    <section className="band" aria-label={t('nav.warning')}>
      <div className="band-item">
        <p className="band-label">{t('warning.band.over')}</p>
        <p className="band-value">
          {s.over_threshold} <span className="band-of">{t('warning.band.overOf', { total: w.total_field_staff })}</span>
        </p>
      </div>
      <div className="band-item">
        <p className="band-label">{t('warning.band.quota')}</p>
        <p className="band-value">{s.quota_at_risk}</p>
      </div>
      <div className="band-item">
        <p className="band-label">{t('warning.band.paused')}</p>
        <p className="band-value">{w.paused_count}</p>
      </div>
      <div className="band-item">
        <p className="band-label">{t('warning.band.highRisk')}</p>
        <p className="band-value">{w.overdue_high_risk_reviews}</p>
      </div>
      {s.rotation > 0 && (
        <div className="band-item">
          <p className="band-label">{t('warning.band.rotation')}</p>
          <p className="band-value">{s.rotation}</p>
        </div>
      )}
      <p className="band-compare">{compare}</p>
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
      <strong className={severe ? 'text-bad' : 'text-warn'}>{formatDays(e.days_since_last_verified ?? 0)}</strong>
    );
    delta = <Delta days={e.delta_days} isNew={Boolean(e.detail.new)} />;
  } else if (e.kind === 'quota' && e.detail.quota === 'regional') {
    since = t('warning.quota.regional', { visits: num(e.detail.visits_in_window) });
    delta = (
      <span className="delta text-warn">
        <Icon name="dash" />
        {e.detail.status === 'failing'
          ? t('warning.quota.regionalFailing')
          : tn('warning.quota.regionalLeft', num(e.detail.days_left))}
      </span>
    );
  } else if (e.kind === 'quota') {
    since = t('warning.quota.national', { month: formatMonth(String(e.detail.month ?? '')) });
    delta = (
      <span className="delta text-warn">
        <Icon name="dash" />
        {tn('warning.quota.nationalDays', num(e.detail.field_days))}
      </span>
    );
  } else {
    since = tn('warning.rotation', num(e.detail.count));
    delta = <span className="muted">{t('app.none')}</span>;
  }

  return (
    <tr className={severe ? 'row-severe' : undefined}>
      <td className={severe ? 'rank text-bad strong' : 'rank'}>{e.rank}</td>
      <th scope="row" className="person">
        <Link className="link" to={`/equipe/${e.user_id}`}>
          {e.full_name}
        </Link>
      </th>
      <td className="muted nowrap">
        {e.threshold_days != null ? t('warning.roleThreshold', { role, days: t('unit.daysShort', { count: e.threshold_days }) }) : role}
      </td>
      <td>{e.area || t('app.none')}</td>
      <td>{since}</td>
      <td className="nowrap">{delta}</td>
      <td className="muted">{e.supervisor ?? (e.role === 'sc' ? t('warning.reportsToRdp') : t('app.none'))}</td>
    </tr>
  );
}

function Delta({ days, isNew }: { days: number | null; isNew: boolean }) {
  if (days == null) {
    return isNew ? (
      <span className="delta text-warn">
        <Icon name="star" />
        {t('warning.delta.new')}
      </span>
    ) : (
      <span className="muted">{t('app.none')}</span>
    );
  }
  if (days > 0)
    return (
      <span className="delta text-bad">
        <Icon name="arrowUp" />
        {t('warning.delta.worse', { days })}
      </span>
    );
  if (days < 0)
    return (
      <span className="delta text-good">
        <Icon name="arrowDown" />
        {t('warning.delta.better', { days: Math.abs(days) })}
      </span>
    );
  return (
    <span className="delta muted">
      <Icon name="dash" />
      {t('warning.delta.same')}
    </span>
  );
}
