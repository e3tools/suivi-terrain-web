import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { UserProfile, UserWorksite } from '../api/types';
import { Pill } from '../components/Pill';
import { StatTile } from '../components/StatTile';
import { Empty, ErrorBox, Loading } from '../components/States';
import { VisitHistory } from '../components/VisitHistory';
import { formatDate, formatDateTime, formatDays, t } from '../i18n';
import { useApi } from '../lib/useApi';

/** One person: profile, presence, assigned worksites and visit history (with photos). */
export function PersonPage() {
  const { userId } = useParams();
  const profile = useApi<UserProfile>(`/users/${userId}/profile/`);
  const worksites = useApi<UserWorksite[]>(`/users/${userId}/worksites/`);
  const [worksite, setWorksite] = useState('');
  const p = profile.data;

  const refresh = () => {
    profile.reload();
    worksites.reload();
  };

  if (profile.loading && !p) return <Loading />;
  if (profile.error != null) return <ErrorBox error={profile.error} onRetry={profile.reload} />;
  if (!p) return null;
  const u = p.user;
  const area = u.commune ?? u.region ?? t('person.national');
  const historyPath = `/users/${u.id}/visits/${worksite ? `?worksite=${worksite}` : ''}`;
  const selected = worksites.data?.find((w) => w.id === worksite);

  return (
    <div>
      <p className="small mb-3">
        <Link to="/supervision">← {t('person.back')}</Link>
      </p>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{u.full_name}</h1>
          <p className="text-secondary mb-0">
            {[t(`role.${u.role}`), area, u.supervisor ? t('person.supervisedBy', { name: u.supervisor }) : null]
              .filter(Boolean)
              .join(' · ')}
            {!u.is_active && ` · ${t('person.inactive')}`}
          </p>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          {p.presence ? (
            <StatTile
              tone={p.presence.paused ? 'neutral' : p.presence.flagged ? 'bad' : 'good'}
              label={t('person.stat.since')}
              value={p.presence.last_verified_on ? formatDays(p.presence.days_since) : t('team.lastVerifiedNever')}
              sub={
                p.presence.paused && p.presence.paused_until
                  ? t('person.stat.pausedUntil', { date: formatDate(p.presence.paused_until) })
                  : t('person.stat.threshold', { days: formatDays(p.presence.threshold_days ?? 0) })
              }
            />
          ) : (
            <StatTile
              tone={p.quota?.status === 'failing' ? 'bad' : p.quota?.status === 'at_risk' ? 'warn' : 'good'}
              label={t('person.stat.quota')}
              value={t(`person.quota.${(p.quota?.status ?? 'ok') as 'met' | 'ok' | 'at_risk' | 'failing'}`)}
              sub={t(p.quota?.kind === 'national' ? 'person.quota.national' : 'person.quota.regional')}
            />
          )}
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone="good"
            label={t('person.stat.verified')}
            value={p.presence ? p.presence.verified_last_4_weeks : p.visits.verified}
            sub={p.presence ? t('person.stat.verified4w') : t('person.stat.verifiedAll')}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone={p.visits.awaiting_review ? 'warn' : 'neutral'}
            label={t('person.stat.review')}
            value={p.visits.awaiting_review}
            sub={t('person.stat.reviewSub', { missed: p.visits.missed })}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone="neutral"
            label={t('person.stat.total')}
            value={p.visits.total}
            sub={
              p.visits.last_visit_at
                ? t('person.stat.lastVisit', { date: formatDateTime(p.visits.last_visit_at) })
                : t('person.stat.noVisits')
            }
          />
        </div>
      </div>

      <section className="card mb-4">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">{t('person.profile')}</h2>
        </div>
        <div className="card-body">
          <dl className="row mb-0">
            <dt className="col-sm-4 text-secondary fw-normal">{t('person.username')}</dt>
            <dd className="col-sm-8 font-monospace small">{u.username}</dd>
            <dt className="col-sm-4 text-secondary fw-normal">{t('person.email')}</dt>
            <dd className="col-sm-8">{u.email || '—'}</dd>
            <dt className="col-sm-4 text-secondary fw-normal">{t('person.phone')}</dt>
            <dd className="col-sm-8">{u.phone_number || '—'}</dd>
            <dt className="col-sm-4 text-secondary fw-normal">{t('person.device')}</dt>
            <dd className="col-sm-8">{t(u.device_class === 'issued' ? 'person.deviceIssued' : 'person.devicePersonal')}</dd>
            <dt className="col-sm-4 text-secondary fw-normal">{t('person.onboarded')}</dt>
            <dd className="col-sm-8 mb-0">{formatDate(u.onboarded_on, 'long')}</dd>
          </dl>
        </div>
      </section>

      <section className="card mb-4">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">{t('person.worksites')}</h2>
        </div>
        <div className="card-body p-0">
          {worksites.loading && !worksites.data && (
            <div className="p-3">
              <Loading />
            </div>
          )}
          {worksites.error != null && (
            <div className="p-3">
              <ErrorBox error={worksites.error} onRetry={worksites.reload} />
            </div>
          )}
          {worksites.data?.length === 0 && (
            <div className="p-3">
              <Empty>{t('person.noWorksites')}</Empty>
            </div>
          )}
          {!!worksites.data?.length && (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <caption className="visually-hidden">{t('person.worksites')}</caption>
                <thead>
                  <tr className="text-secondary small text-uppercase">
                    <th scope="col">{t('person.col.worksite')}</th>
                    <th scope="col">{t('person.col.lastVerified')}</th>
                    <th scope="col" className="text-end">{t('person.col.visits')}</th>
                    <th scope="col">{t('person.col.assigned')}</th>
                    <th scope="col">
                      <span className="visually-hidden">{t('team.col.actions')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {worksites.data.map((w) => (
                    <tr key={w.id}>
                      <th scope="row">
                        <Link className="fw-semibold" to={`/chantiers/${w.id}`}>
                          {w.name}
                        </Link>
                        <span className="d-block small text-secondary fw-normal">
                          {w.village.name}
                          {!w.has_coordinate && ` · ${t('worksite.noCoordinate')}`}
                        </span>
                        {w.is_high_risk && (
                          <span className="d-inline-block mt-1">
                            <Pill tone="bad" icon="alert">
                              {t('worksite.highRisk')}
                            </Pill>
                          </span>
                        )}
                      </th>
                      <td className={w.days_since_last_verified == null ? 'text-danger text-nowrap' : 'text-nowrap'}>
                        {w.days_since_last_verified == null
                          ? t('team.lastVerifiedNever')
                          : formatDays(w.days_since_last_verified)}
                      </td>
                      <td className="text-end text-nowrap">{t('person.visitsOf', { verified: w.verified, total: w.visits })}</td>
                      <td className="text-nowrap">
                        {w.assigned ? formatDate(w.assigned_on) : t('person.notAssigned')}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm text-nowrap"
                          onClick={() => {
                            setWorksite(w.id);
                            document.getElementById('history')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          {t('person.showHistory')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="card mb-4" id="history">
        <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h2 className="h5 mb-0 min-w-0">
            {selected ? t('person.historyAt', { worksite: selected.name }) : t('person.history')}
          </h2>
          <label className="mb-0 mw-100">
            <span className="visually-hidden">{t('person.filterWorksite')}</span>
            <select className="form-select form-select-sm mw-100" value={worksite} onChange={(e) => setWorksite(e.target.value)}>
              <option value="">{t('person.allWorksites')}</option>
              {(worksites.data ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="card-body">
          <VisitHistory path={historyPath} show="worksite" onChanged={refresh} />
        </div>
      </section>
    </div>
  );
}
