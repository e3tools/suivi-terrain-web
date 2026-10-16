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
    <div>
      <p className="small mb-3">
        <Link to="/supervision">← {t('person.back')}</Link>
      </p>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{w.name}</h1>
          <p className="text-secondary mb-0">
            {[w.code, w.village.name, w.commune].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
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

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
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
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone="good"
            label={t('worksite.stat.verified4w')}
            value={d.visits.verified_last_4_weeks}
            sub={t('worksite.stat.total', { total: d.visits.total })}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone={d.visits.awaiting_review ? 'warn' : 'neutral'}
            label={t('person.stat.review')}
            value={d.visits.awaiting_review}
            sub={t('worksite.stat.reviewSub')}
          />
        </div>
        <div className="col-12 col-sm-6 col-lg-3">
          <StatTile
            tone={w.has_coordinate ? 'neutral' : 'warn'}
            label={t('worksite.stat.location')}
            value={w.has_coordinate ? formatMetres(w.tolerance_m) : t('worksite.noCoordinate')}
            sub={
              mapUrl ? (
                <a className="fw-medium" href={mapUrl} target="_blank" rel="noreferrer">
                  {t('worksite.openMap')}
                </a>
              ) : (
                t('worksite.noCoordinateSub')
              )
            }
          />
        </div>
      </div>

      <section className="card mb-4">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">{t('worksite.map.title')}</h2>
        </div>
        <div className="card-body">
          {w.latitude != null && w.longitude != null ? (
            <Suspense fallback={<Loading />}>
              <SiteMap latitude={w.latitude} longitude={w.longitude} toleranceM={w.tolerance_m ?? 100} name={w.name} />
            </Suspense>
          ) : (
            <p className="text-secondary mb-0">{t('worksite.map.none')}</p>
          )}
        </div>
      </section>

      <section className="card mb-4">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">{t('worksite.assigned')}</h2>
        </div>
        {d.assigned.length === 0 ? (
          <div className="card-body">
            <p className="text-secondary mb-0">{t('worksite.noneAssigned')}</p>
          </div>
        ) : (
          <ul className="list-group list-group-flush">
            {d.assigned.map((a) => (
              <li key={a.user_id} className="list-group-item">
                <Link className="fw-semibold" to={`/equipe/${a.user_id}`}>
                  {a.full_name}
                </Link>
                <span className="text-secondary">
                  {' · '}
                  {t(`role.${a.role}`)} · {t('worksite.assignedSince', { date: formatDate(a.assigned_on) })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card mb-4">
        <div className="card-header bg-white">
          <h2 className="h5 mb-0">{t('worksite.history')}</h2>
        </div>
        <div className="card-body">
          <VisitHistory path={`/worksites/${w.id}/visits/`} show="person" onChanged={detail.reload} />
        </div>
      </section>
    </div>
  );
}
