import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ProgrammeConfig, Role, TeamPresence, TeamRow } from '../api/types';
import { canConfirmPositions, canPause, seesSeveralTeams, useAuth } from '../auth/AuthContext';
import { Pill } from '../components/Pill';
import { PauseDialog } from '../components/PauseDialog';
import { ReviewQueue } from '../components/ReviewQueue';
import { StatTile } from '../components/StatTile';
import { Empty, ErrorBox, Loading } from '../components/States';
import { formatDate, formatDays, formatDuration, isoWeek, t, tn } from '../i18n';
import { useApi } from '../lib/useApi';

const ROLE_ORDER: Role[] = ['ft', 'fc', 'sc'];

function reviewAge(oldest: string | null): string | null {
  if (!oldest) return null;
  const hours = Math.max(0, (Date.now() - new Date(oldest).getTime()) / 3600000);
  return hours < 24 ? t('unit.hours', { count: Math.floor(hours) }) : formatDays(Math.floor(hours / 24));
}

export function SupervisionPage() {
  const { user } = useAuth();
  const wide = seesSeveralTeams(user?.role);
  const pauses = canPause(user?.role);
  const [params, setParams] = useSearchParams();
  const supervisor = wide ? params.get('supervisor') : null;

  // RdP/admin: the unfiltered list doubles as the source of SC choices.
  const all = useApi<TeamPresence>(wide ? '/team/presence/' : null);
  const team = useApi<TeamPresence>(
    supervisor ? `/team/presence/?supervisor=${encodeURIComponent(supervisor)}` : wide ? null : '/team/presence/',
  );
  const presence = supervisor || !wide ? team : all;
  const config = useApi<ProgrammeConfig>('/config/programme/');
  const [pausing, setPausing] = useState<TeamRow | null>(null);

  const supervisors = useMemo(
    () => (all.data?.rows ?? []).filter((r) => r.role === 'sc').sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [all.data],
  );
  const supervisorName = supervisors.find((s) => s.user_id === supervisor)?.full_name;

  const refresh = () => {
    presence.reload();
  };

  const d = presence.data;
  const title = !wide
    ? t('team.title')
    : supervisorName
      ? t('team.titleSupervisor', { name: supervisorName })
      : t('team.titleAll');

  return (
    <div>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{title}</h1>
          {d && (
            <p className="text-secondary mb-0">
              {t('team.subtitle', {
                size: wide && !supervisor ? tn('team.sizeAll', d.rows.length) : tn('team.size', d.rows.length),
                week: t('unit.week', { week: isoWeek(d.today) }),
                thresholds: thresholdsText(d.thresholds),
              })}
            </p>
          )}
        </div>
        {wide && (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <label htmlFor="supervisor-pick" className="form-label fw-semibold mb-0">
              {t('team.supervisorPicker')}
            </label>
            <select
              id="supervisor-pick"
              className="form-select w-auto mw-100"
              value={supervisor ?? ''}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set('supervisor', e.target.value);
                else next.delete('supervisor');
                setParams(next);
              }}
            >
              <option value="">{t('team.supervisorAll')}</option>
              {supervisors.map((s) => (
                <option key={s.user_id} value={s.user_id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {presence.loading && !d && <Loading />}
      {presence.error != null && <ErrorBox error={presence.error} onRetry={presence.reload} />}

      {d && (
        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6 col-lg">
          <StatTile tone="bad" label={t('team.stat.over')} value={d.stats.over_threshold} sub={t('team.stat.overSub')} />
          </div>
          <div className="col-12 col-sm-6 col-lg">
          <StatTile
            tone="warn"
            label={t('team.stat.review')}
            value={d.stats.awaiting_review}
            sub={
              d.stats.oldest_review_at
                ? t('team.stat.reviewSub', { age: reviewAge(d.stats.oldest_review_at) ?? '', hours: d.review_sla_hours })
                : t('team.stat.reviewSubNone', { hours: d.review_sla_hours })
            }
          />
          </div>
          <div className="col-12 col-sm-6 col-lg">
          <StatTile
            tone="good"
            label={t('team.stat.visited')}
            value={d.stats.worksites_visited_7d}
            sub={t(user?.role === 'sc' ? 'team.stat.visitedSubCommune' : 'team.stat.visitedSubAll', {
              count: d.stats.active_worksites,
            })}
          />
          </div>
          {d.stats.pending_positions !== undefined && (
            <div className="col-12 col-sm-6 col-lg">
              <StatTile
                tone={d.stats.pending_positions > 0 ? 'warn' : 'good'}
                label={t('team.stat.positions')}
                value={d.stats.pending_positions}
                sub={
                  canConfirmPositions(user?.role) ? (
                    <Link to="/coordonnees">{t('team.stat.positionsSub')}</Link>
                  ) : (
                    t('team.stat.positionsSubView')
                  )
                }
              />
            </div>
          )}
          <div className="col-12 col-sm-6 col-lg">
          <StatTile
            tone="neutral"
            label={t('team.stat.paused')}
            value={d.stats.paused}
            sub={
              d.stats.next_resume_on
                ? t('team.stat.pausedSub', { date: formatDate(d.stats.next_resume_on) })
                : t('team.stat.pausedSubNone')
            }
          />
          </div>
        </div>
      )}

      <div className="row g-4">
        {d && (
          <div className={user?.role === 'sc' ? 'col-12 col-xl-8' : 'col-12'}>
          <section className="card" aria-label={t('team.table.caption')}>
            {d.rows.length === 0 ? (
              <div className="card-body">
                <Empty>{t('team.empty')}</Empty>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <caption className="visually-hidden">{t('team.table.caption')}</caption>
                  <thead>
                    <tr className="text-secondary small text-uppercase">
                      <th scope="col">{t(wide && !supervisor ? 'team.col.personAll' : 'team.col.person')}</th>
                      <th scope="col">{t('team.col.lastVerified')}</th>
                      <th scope="col" className="text-end">
                        <abbr title={t('team.col.fourWeeksLong')}>{t('team.col.fourWeeks')}</abbr>
                      </th>
                      <th scope="col" className="text-end">{t('team.col.worksites')}</th>
                      <th scope="col" className="text-end">
                        <abbr title={t('team.col.onSiteLong')}>{t('team.col.onSite')}</abbr>
                      </th>
                      {wide && <th scope="col">{t('team.col.commune')}</th>}
                      <th scope="col">{t('team.col.status')}</th>
                      <th scope="col">
                        <span className="visually-hidden">{t('team.col.actions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.rows.map((r) => (
                      <tr key={r.user_id} className={r.paused ? 'table-light text-secondary' : undefined}>
                        <th scope="row" className={r.paused ? 'text-secondary' : undefined}>
                          <Link
                            className={r.paused ? 'link-secondary fw-semibold' : 'fw-semibold'}
                            to={`/equipe/${r.user_id}`}
                            aria-label={t('team.openProfile', { name: r.full_name })}
                          >
                            {r.full_name}
                          </Link>
                          <span className="d-block small text-secondary fw-normal">{t(`role.${r.role}`)}</span>
                        </th>
                        <td
                          className={r.flagged ? 'text-nowrap text-danger fw-semibold' : 'text-nowrap'}
                          title={r.last_verified_on ? t('team.lastVerifiedOn', { date: formatDate(r.last_verified_on, 'long') }) : undefined}
                        >
                          {r.last_verified_on ? formatDays(r.days_since) : t('team.lastVerifiedNever')}
                        </td>
                        <td className="text-end">{r.verified_last_4_weeks}</td>
                        <td className="text-end text-nowrap">{t('unit.xOfY', { x: r.worksites_visited, y: r.worksites_assigned })}</td>
                        <td className="text-end text-nowrap">
                          {formatDuration(r.median_time_on_site_s)}
                          {r.short_visits_4w > 0 && (
                            <span className="text-warning small" title={t('team.shortVisitsTitle', { count: r.short_visits_4w })}>
                              {' · '}
                              {t('team.shortVisits', { count: r.short_visits_4w })}
                            </span>
                          )}
                        </td>
                        {wide && (
                          <td>
                            {r.commune ?? t('app.none')}
                            {r.supervisor && <span className="d-block small text-secondary">{t('team.supervisedBy', { name: r.supervisor })}</span>}
                          </td>
                        )}
                        <td>
                          <StatusPill row={r} />
                        </td>
                        <td className="text-end">
                          {pauses && <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => setPausing(r)}
                            aria-label={t('team.pauseFor', { name: r.full_name })}
                          >
                            {t('team.pause')}
                          </button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="card-footer bg-white text-secondary small">{t('team.pausedNote')}</div>
          </section>
          </div>
        )}
        {user?.role === 'sc' && (
          <div className="col-12 col-xl-4">
            <aside className="card">
              <div className="card-body">
                <ReviewQueue variant="rail" onChange={refresh} />
              </div>
            </aside>
          </div>
        )}
      </div>

      {pausing && d && (
        <PauseDialog
          userId={pausing.user_id}
          name={pausing.full_name}
          today={d.today}
          maxDays={config.data?.max_pause_days ?? 30}
          onClose={() => setPausing(null)}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

function thresholdsText(th: TeamPresence['thresholds']): string {
  const parts = ROLE_ORDER.filter((r) => th[r] != null).map((r) =>
    t('team.threshold', { role: t(`role.${r}`), days: formatDays(th[r] as number) }),
  );
  return parts.length ? parts.join(', ') : t('team.noThresholds');
}

export function StatusPill({ row }: { row: TeamRow }) {
  switch (row.status) {
    case 'over_threshold':
      return (
        <Pill tone="bad" icon="alert">
          {t('status.over_threshold')}
        </Pill>
      );
    case 'unverified':
      return (
        <Pill tone="warn" icon="alertCircle">
          {tn('status.unverified', row.awaiting_review)}
        </Pill>
      );
    case 'paused':
      return (
        <Pill tone="neutral" icon="pause">
          {row.paused_until ? t('status.paused', { date: formatDate(row.paused_until) }) : t('status.pausedNoDate')}
        </Pill>
      );
    default:
      return (
        <Pill tone="good" icon="check">
          {t('status.on_track')}
        </Pill>
      );
  }
}
