import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Visit, VisitPage } from '../api/types';
import { formatDateTime, formatDuration, formatMetres, t } from '../i18n';
import { failureText } from '../lib/visit';
import { AuthImage } from './AuthImage';
import { Pill } from './Pill';
import { Empty, ErrorBox, Loading } from './States';
import { StatePill, VisitDrawer } from './VisitDrawer';

const PAGE = 25;

/**
 * Visit history with photo thumbnails, newest first. `path` is a paged endpoint
 * (`/users/<id>/visits/` or `/worksites/<id>/visits/`, optionally with a query).
 */
export function VisitHistory({
  path,
  show,
  onChanged,
}: {
  path: string;
  show: 'worksite' | 'person';
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<Visit[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [tick, setTick] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  const load = async (offset: number, replace: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const sep = path.includes('?') ? '&' : '?';
      const page = await api.get<VisitPage>(`${path}${sep}limit=${PAGE}&offset=${offset}`);
      setCount(page.count);
      setItems((prev) => (replace ? page.results : [...prev, ...page.results]));
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(0, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick]);

  if (error != null && items.length === 0) return <ErrorBox error={error} onRetry={() => setTick((n) => n + 1)} />;
  if (!loading && items.length === 0) return <Empty>{t('history.empty')}</Empty>;

  return (
    <>
      <p className="text-secondary small">{t('history.count', { shown: items.length, total: count })}</p>
      <ul className="list-unstyled d-grid gap-3 mb-3">
        {items.map((v) => (
          <li key={v.id} className="card">
            <div className="card-body p-3 d-flex flex-column flex-sm-row gap-3">
            <button
              type="button"
              className="visit-thumb-btn btn p-0 border-0 flex-shrink-0"
              onClick={() => setOpen(v.id)}
              aria-label={t('history.openVisit', { date: formatDateTime(v.checked_in_at) })}
            >
              {v.has_photo ? (
                <AuthImage
                  className="thumb"
                  path={`/visits/${v.id}/photo/`}
                  alt={t('visit.photoAlt', { name: v.user.full_name, worksite: v.worksite.name })}
                  fallback={<span className="thumb thumb-empty">{t('history.photoUnavailable')}</span>}
                />
              ) : (
                <span className="thumb thumb-empty">{t('history.noPhoto')}</span>
              )}
            </button>
            <div className="min-w-0 d-flex flex-column gap-1">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="fw-semibold">{formatDateTime(v.checked_in_at)}</span>
                <StatePill state={v.state} />
                {v.awaiting_review && (
                  <Pill tone="warn" icon="alertCircle">
                    {t('history.awaitingReview')}
                  </Pill>
                )}
                {v.short_visit && (
                  <Pill tone="warn" icon="alertCircle">
                    {t('visit.shortVisit')}
                  </Pill>
                )}
              </div>
              <p className="mb-0">
                {show === 'worksite' ? (
                  <Link to={`/chantiers/${v.worksite.id}`}>
                    {v.worksite.name}
                  </Link>
                ) : (
                  <Link to={`/equipe/${v.user.id}`}>
                    {v.user.full_name}
                  </Link>
                )}
                <span className="text-secondary">
                  {' · '}
                  {show === 'worksite' ? v.worksite.village.name : t(`role.${v.user.role}`)}
                </span>
              </p>
              <p className="text-secondary small mb-0">
                {[
                  v.time_on_site_s != null
                    ? t('history.onSite', { duration: formatDuration(v.time_on_site_s) })
                    : t('history.noCheckout'),
                  v.checkin.distance_m != null
                    ? t('history.distance', {
                        distance: formatMetres(v.checkin.distance_m),
                        accuracy: formatMetres(v.checkin.accuracy_m),
                      })
                    : null,
                  v.status ? t(`history.progress.${v.status.works_progress}`) : null,
                  v.status?.issue_reported ? t('history.issue') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {v.state === 'unverified' && <p className="small text-warning mb-0">{failureText(v)}</p>}
              {v.status?.issue_description && (
                <p className="small mb-0">
                  {t('history.issue')} : “{v.status.issue_description}”
                </p>
              )}
              {v.status?.note && <p className="small mb-0">“{v.status.note}”</p>}
            </div>
            </div>
          </li>
        ))}
      </ul>
      {loading && <Loading />}
      {!loading && items.length < count && (
        <button type="button" className="btn btn-outline-secondary" onClick={() => void load(items.length, false)}>
          {t('history.more')}
        </button>
      )}
      {open && (
        <VisitDrawer
          visitId={open}
          onClose={() => setOpen(null)}
          onResolved={() => {
            setOpen(null);
            setTick((n) => n + 1);
            onChanged?.();
          }}
        />
      )}
    </>
  );
}
