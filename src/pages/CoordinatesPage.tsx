import { useMemo, useState } from 'react';
import { api } from '../api/client';
import type { CoordinateCapture, PendingCoordinates, ProgrammeConfig } from '../api/types';
import { AuthImage } from '../components/AuthImage';
import { Pill } from '../components/Pill';
import { StatTile } from '../components/StatTile';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDateTime, formatMetres, t, tn } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

/** Story 6.4: until an admin confirms a coordinate, the worksite's location check is not live. */
export function CoordinatesPage() {
  const pending = useApi<PendingCoordinates>('/coordinates/pending/');
  const config = useApi<ProgrammeConfig>('/config/programme/');
  const [notice, setNotice] = useState('');
  // Positions decided on this page stay off the list even if a reload answers with old data
  // (field test, 10 Nov: a proxy served the list from before the decision).
  const [decided, setDecided] = useState<string[]>([]);
  const d = useMemo(() => {
    const raw = pending.data;
    if (!raw) return raw;
    const results = raw.results
      .filter((r) => !decided.includes(r.worksite.id))
      .map((r) => ({ ...r, captures: r.captures.filter((c) => !decided.includes(c.id)) }))
      .filter((r) => r.captures.length > 0);
    return { ...raw, results, count: results.length };
  }, [pending.data, decided]);

  return (
    <div>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{t('coords.title')}</h1>
          <p className="text-secondary mb-0">{t('coords.subtitle')}</p>
        </div>
      </div>
      {pending.loading && !d && <Loading />}
      {pending.error != null && <ErrorBox error={pending.error} onRetry={pending.reload} />}
      {notice && <Notice tone="good">{notice}</Notice>}
      {d && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-6">
              <StatTile
                tone={d.count > 0 ? 'warn' : 'good'}
                icon="geo-alt"
                label={tn('coords.pendingCount', d.count)}
                value={d.count}
              />
            </div>
            <div className="col-12 col-sm-6">
              {d.without_capture ? (
                // Sites with nothing captured yet: nothing to confirm here until someone checks in there.
                <StatTile
                  tone={d.without_capture.length > 0 ? 'neutral' : 'good'}
                  icon="question-circle"
                  label={tn('coords.withoutCapture', d.without_capture.length)}
                  value={d.without_capture.length}
                  sub={
                    d.without_capture.length > 0 && (
                      <>
                        <p className="mb-1">{t('coords.withoutCaptureHint')}</p>
                        <ul className="mb-0 ps-3">
                          {d.without_capture.map((w) => (
                            <li key={w.id}>
                              {w.name} · {w.village}
                            </li>
                          ))}
                        </ul>
                      </>
                    )
                  }
                />
              ) : (
                <StatTile
                  tone={d.worksites_without_coordinate > 0 ? 'bad' : 'good'}
                  icon="question-circle"
                  label={tn('coords.withoutCoordinate', d.worksites_without_coordinate)}
                  value={d.worksites_without_coordinate}
                />
              )}
            </div>
          </div>
          {d.results.length === 0 && <Empty>{t('coords.empty')}</Empty>}
          <ul className="list-unstyled mb-0">
            {d.results.map((g) => {
              const tolerance = g.worksite.tolerance_m ?? config.data?.default_tolerance_m ?? null;
              const high = tolerance != null && g.spread_m > tolerance;
              return (
                <li key={g.worksite.id} className="card mb-4">
                  <div className="card-header bg-white d-flex flex-wrap align-items-start justify-content-between gap-2">
                    <div className="min-w-0">
                      <h2 className="h5 mb-1">{g.worksite.name}</h2>
                      <p className="text-secondary small mb-0">
                        {g.worksite.village.name} · {g.worksite.commune}
                        {tolerance != null && <> · {t('coords.tolerance', { tolerance: formatMetres(tolerance) })}</>}
                      </p>
                    </div>
                    <div className="badge-wrap ms-sm-auto mw-100">
                      {high ? (
                        <Pill tone="bad" icon="alert">
                          {t('coords.spreadHigh', { spread: formatMetres(g.spread_m), tolerance: formatMetres(tolerance) })}
                        </Pill>
                      ) : (
                        <Pill tone="good" icon="check">
                          {t('coords.spread', { spread: formatMetres(g.spread_m) })}
                        </Pill>
                      )}
                    </div>
                  </div>
                  <div className="card-body">
                    <ul className="row g-3 list-unstyled mb-0">
                      {g.captures.map((c) => (
                        <li key={c.id} className="col-12 col-md-6 col-xl-4">
                          <Capture
                            c={c}
                            onDone={(confirmed) => {
                              if (confirmed) setNotice(t('coords.confirmed', { name: g.worksite.name }));
                              // A confirmed position settles the whole site; a rejected one only itself.
                              setDecided((ids) => [...ids, confirmed ? g.worksite.id : c.id]);
                              pending.reload();
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function Capture({ c, onDone }: { c: CoordinateCapture; onDone: (confirmed: boolean) => void }) {
  const [busy, setBusy] = useState<'confirm' | 'reject' | null>(null);
  const [error, setError] = useState('');
  const decide = async (decision: 'confirm' | 'reject') => {
    setBusy(decision);
    setError('');
    try {
      await api.post(`/coordinates/${c.id}/${decision}/`);
      onDone(decision === 'confirm');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const lat = c.latitude.toFixed(6);
  const lng = c.longitude.toFixed(6);
  const photoBox = 'd-flex align-items-center justify-content-center text-secondary small text-center p-2';
  return (
    <article className="card h-100 overflow-hidden">
      {c.has_photo && c.visit_id ? (
        <div className="ratio ratio-16x9 bg-light border-bottom">
          <AuthImage
            className="object-fit-cover"
            path={`/visits/${c.visit_id}/photo/`}
            alt={t('coords.photoAlt', { name: c.captured_by })}
            fallback={<div className={photoBox}>{t('visit.photoError')}</div>}
          />
        </div>
      ) : (
        // No photo (captured in form 1): a short strip, not an empty picture frame.
        <div className="bg-light border-bottom text-secondary small text-center py-2">{t('coords.noPhoto')}</div>
      )}
      <div className="card-body">
        <p className="fw-semibold mb-2">{t('coords.capture', { name: c.captured_by, date: formatDateTime(c.captured_at) })}</p>
        <p className="font-monospace small mb-2">{t('coords.position', { lat, lng, accuracy: formatMetres(c.accuracy_m) })}</p>
        <a
          className="small"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('coords.mapLink')}
        </a>
        {error && (
          <div className="mt-3">
            <Notice tone="bad">{error}</Notice>
          </div>
        )}
      </div>
      <div className="card-footer bg-white d-flex gap-2">
        <button type="button" className="btn btn-primary btn-sm flex-fill" disabled={busy !== null} onClick={() => void decide('confirm')}>
          {busy === 'confirm' ? t('coords.working') : t('coords.confirm')}
        </button>
        <button type="button" className="btn btn-outline-secondary btn-sm flex-fill" disabled={busy !== null} onClick={() => void decide('reject')}>
          {busy === 'reject' ? t('coords.working') : t('coords.reject')}
        </button>
      </div>
    </article>
  );
}
