import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { WorksiteDetail } from '../api/types';
import { Pill } from '../components/Pill';
import { StatTile } from '../components/StatTile';
import { ErrorBox, Loading } from '../components/States';
import { VisitHistory } from '../components/VisitHistory';
import { formatDate, formatDays, formatMetres, t } from '../i18n';
import { useApi } from '../lib/useApi';

// Leaflet is only loaded when a worksite page opens.
const SiteMap = lazy(() => import('../components/SiteMap').then((m) => ({ default: m.SiteMap })));

/** One worksite: registry data, who is assigned, and everyone's visits with photos. */
export function WorksitePage() {
  const { worksiteId } = useParams();
  const detail = useApi<WorksiteDetail>(`/worksites/${worksiteId}/`);
  const d = detail.data;

  if (detail.loading && !d) return <Loading />;
  if (detail.error != null) return <ErrorBox error={detail.error} onRetry={detail.reload} />;
  if (!d) return null;
  const w = d.worksite;
  const mapUrl =
    w.latitude != null && w.longitude != null
      ? `https://www.openstreetmap.org/?mlat=${w.latitude}&mlon=${w.longitude}#map=17/${w.latitude}/${w.longitude}`
      : null;

  return (
    <div className="page-inner">
      <p className="small">
        <Link className="link" to="/supervision">
          ← {t('person.back')}
        </Link>
      </p>
      <div className="page-head">
        <div>
          <h1>{w.name}</h1>
          <p className="page-sub">
            {[w.code, w.village.name, w.commune].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="page-tools">
          {w.is_high_risk && (
            <Pill tone="bad" icon="alert">
              {t('worksite.highRisk')}
            </Pill>
          )}
          <Pill tone={w.status === 'active' ? 'good' : 'neutral'} icon={w.status === 'active' ? 'check' : 'dash'}>
            {t(`worksite.status.${w.status as 'active' | 'completed' | 'suspended'}`)}
          </Pill>
        </div>
      </div>

      <div className="stats">
        <StatTile
          tone={d.visits.days_since_last_verified == null ? 'bad' : 'good'}
          label={t('worksite.stat.lastVerified')}
          value={
            d.visits.days_since_last_verified == null
              ? t('team.lastVerifiedNever')
              : formatDays(d.visits.days_since_last_verified)
          }
          sub={d.visits.last_verified_at ? formatDate(d.visits.last_verified_at, 'long') : '—'}
        />
        <StatTile
          tone="good"
          label={t('worksite.stat.verified4w')}
          value={d.visits.verified_last_4_weeks}
          sub={t('worksite.stat.total', { total: d.visits.total })}
        />
        <StatTile
          tone={d.visits.awaiting_review ? 'warn' : 'neutral'}
          label={t('person.stat.review')}
          value={d.visits.awaiting_review}
          sub={t('worksite.stat.reviewSub')}
        />
        <StatTile
          tone={w.has_coordinate ? 'neutral' : 'warn'}
          label={t('worksite.stat.location')}
          value={w.has_coordinate ? formatMetres(w.tolerance_m) : t('worksite.noCoordinate')}
          sub={
            mapUrl ? (
              <a className="link" href={mapUrl} target="_blank" rel="noreferrer">
                {t('worksite.openMap')}
              </a>
            ) : (
              t('worksite.noCoordinateSub')
            )
          }
        />
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t('worksite.map.title')}</h2>
        </div>
        <div className="card section-card">
          {w.latitude != null && w.longitude != null ? (
            <Suspense fallback={<Loading />}>
              <SiteMap latitude={w.latitude} longitude={w.longitude} toleranceM={w.tolerance_m ?? 100} name={w.name} />
            </Suspense>
          ) : (
            <p className="muted">{t('worksite.map.none')}</p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t('worksite.assigned')}</h2>
        </div>
        <div className="card section-card">
          {d.assigned.length === 0 ? (
            <p className="muted">{t('worksite.noneAssigned')}</p>
          ) : (
            <ul className="plain-list">
              {d.assigned.map((a) => (
                <li key={a.user_id}>
                  <Link className="link" to={`/equipe/${a.user_id}`}>
                    {a.full_name}
                  </Link>
                  <span className="muted">
                    {' · '}
                    {t(`role.${a.role}`)} · {t('worksite.assignedSince', { date: formatDate(a.assigned_on) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t('worksite.history')}</h2>
        </div>
        <div className="card section-card">
          <VisitHistory path={`/worksites/${w.id}/visits/`} show="person" onChanged={detail.reload} />
        </div>
      </section>
    </div>
  );
}
