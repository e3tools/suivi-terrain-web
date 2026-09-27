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
    <div className="page-inner">
      <p className="small">
        <Link className="link" to="/supervision">
          ← {t('person.back')}
        </Link>
      </p>
      <div className="page-head">
        <div>
          <h1>{u.full_name}</h1>
          <p className="page-sub">
            {[t(`role.${u.role}`), area, u.supervisor ? t('person.supervisedBy', { name: u.supervisor }) : null]
              .filter(Boolean)
              .join(' · ')}
            {!u.is_active && ` · ${t('person.inactive')}`}
          </p>
        </div>
      </div>

      <div className="stats">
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
        <StatTile
          tone="good"
          label={t('person.stat.verified')}
          value={p.presence ? p.presence.verified_last_4_weeks : p.visits.verified}
          sub={p.presence ? t('person.stat.verified4w') : t('person.stat.verifiedAll')}
        />
        <StatTile
          tone={p.visits.awaiting_review ? 'warn' : 'neutral'}
          label={t('person.stat.review')}
          value={p.visits.awaiting_review}
          sub={t('person.stat.reviewSub', { missed: p.visits.missed })}
        />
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

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t('person.profile')}</h2>
        </div>
        <div className="card section-card">
          <dl className="kv">
            <dt>{t('person.username')}</dt>
            <dd className="mono">{u.username}</dd>
            <dt>{t('person.email')}</dt>
            <dd>{u.email || '—'}</dd>
            <dt>{t('person.phone')}</dt>
            <dd>{u.phone_number || '—'}</dd>
            <dt>{t('person.device')}</dt>
            <dd>{t(u.device_class === 'issued' ? 'person.deviceIssued' : 'person.devicePersonal')}</dd>
            <dt>{t('person.onboarded')}</dt>
            <dd>{formatDate(u.onboarded_on, 'long')}</dd>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t('person.worksites')}</h2>
        </div>
        <div className="card card-table">
          {worksites.loading && !worksites.data && <Loading />}
          {worksites.error != null && <ErrorBox error={worksites.error} onRetry={worksites.reload} />}
          {worksites.data?.length === 0 && <Empty>{t('person.noWorksites')}</Empty>}
          {!!worksites.data?.length && (
            <div className="table-wrap">
              <table className="table">
                <caption className="visually-hidden">{t('person.worksites')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('person.col.worksite')}</th>
                    <th scope="col">{t('person.col.lastVerified')}</th>
                    <th scope="col" className="num">{t('person.col.visits')}</th>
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
                        <Link className="link" to={`/chantiers/${w.id}`}>
                          {w.name}
                        </Link>
                        <span className="person-role">
                          {w.village.name}
                          {!w.has_coordinate && ` · ${t('worksite.noCoordinate')}`}
                        </span>
                        {w.is_high_risk && (
                          <Pill tone="bad" icon="alert">
                            {t('worksite.highRisk')}
                          </Pill>
                        )}
                      </th>
                      <td className={w.days_since_last_verified == null ? 'text-bad' : undefined}>
                        {w.days_since_last_verified == null
                          ? t('team.lastVerifiedNever')
                          : formatDays(w.days_since_last_verified)}
                      </td>
                      <td className="num nowrap">{t('person.visitsOf', { verified: w.verified, total: w.visits })}</td>
                      <td className="nowrap">
                        {w.assigned ? formatDate(w.assigned_on) : t('person.notAssigned')}
                      </td>
                      <td className="actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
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

      <section className="section" id="history">
        <div className="section-head">
          <h2 className="section-title">
            {selected ? t('person.historyAt', { worksite: selected.name }) : t('person.history')}
          </h2>
          <label className="field history-filter">
            <span className="visually-hidden">{t('person.filterWorksite')}</span>
            <select value={worksite} onChange={(e) => setWorksite(e.target.value)}>
              <option value="">{t('person.allWorksites')}</option>
              {(worksites.data ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="card section-card">
          <VisitHistory path={historyPath} show="worksite" onChanged={refresh} />
        </div>
      </section>
    </div>
  );
}
