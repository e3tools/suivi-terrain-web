import { useState } from 'react';
import { api } from '../api/client';
import type { CoordinateCapture, PendingCoordinates, ProgrammeConfig } from '../api/types';
import { AuthImage } from '../components/AuthImage';
import { Pill } from '../components/Pill';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDateTime, formatMetres, t, tn } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

/** Story 6.4: until an admin confirms a coordinate, the worksite's location check is not live. */
export function CoordinatesPage() {
  const pending = useApi<PendingCoordinates>('/coordinates/pending/');
  const config = useApi<ProgrammeConfig>('/config/programme/');
  const [notice, setNotice] = useState('');
  const d = pending.data;

  return (
    <div className="page-inner">
      <div className="page-head">
        <div>
          <h1>{t('coords.title')}</h1>
          <p className="page-sub">{t('coords.subtitle')}</p>
        </div>
      </div>
      {pending.loading && !d && <Loading />}
      {pending.error != null && <ErrorBox error={pending.error} onRetry={pending.reload} />}
      {notice && <Notice tone="good">{notice}</Notice>}
      {d && (
        <>
          <div className="stats stats-2">
            <div className={`stat ${d.count > 0 ? 'stat-warn' : 'stat-good'}`}>
              <p className="stat-value">{d.count}</p>
              <p className="stat-sub">{tn('coords.pendingCount', d.count)}</p>
            </div>
            <div className={`stat ${d.worksites_without_coordinate > 0 ? 'stat-bad' : 'stat-good'}`}>
              <p className="stat-value">{d.worksites_without_coordinate}</p>
              <p className="stat-sub">{tn('coords.withoutCoordinate', d.worksites_without_coordinate)}</p>
            </div>
          </div>
          {d.results.length === 0 && <Empty>{t('coords.empty')}</Empty>}
          <ul className="coord-list">
            {d.results.map((g) => {
              const tolerance = g.worksite.tolerance_m ?? config.data?.default_tolerance_m ?? null;
              const high = tolerance != null && g.spread_m > tolerance;
              return (
                <li key={g.worksite.id} className="card coord-group">
                  <div className="coord-head">
                    <div>
                      <h2>{g.worksite.name}</h2>
                      <p className="muted">
                        {g.worksite.village.name} · {g.worksite.commune}
                        {tolerance != null && <> · {t('coords.tolerance', { tolerance: formatMetres(tolerance) })}</>}
                      </p>
                    </div>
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
                  <ul className="capture-list">
                    {g.captures.map((c) => (
                      <li key={c.id}>
                        <Capture
                          c={c}
                          onDone={(confirmed) => {
                            if (confirmed) setNotice(t('coords.confirmed', { name: g.worksite.name }));
                            pending.reload();
                          }}
                        />
                      </li>
                    ))}
                  </ul>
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
      setBusy(null);
    }
  };
  const lat = c.latitude.toFixed(6);
  const lng = c.longitude.toFixed(6);
  return (
    <article className="capture">
      <div className="capture-photo">
        {c.has_photo && c.visit_id ? (
          <AuthImage className="thumb" path={`/visits/${c.visit_id}/photo/`} alt={t('coords.photoAlt', { name: c.captured_by })} />
        ) : (
          <div className="thumb thumb-empty">{t('coords.noPhoto')}</div>
        )}
      </div>
      <div className="capture-body">
        <p className="strong">{t('coords.capture', { name: c.captured_by, date: formatDateTime(c.captured_at) })}</p>
        <p className="mono">{t('coords.position', { lat, lng, accuracy: formatMetres(c.accuracy_m) })}</p>
        <a
          className="link"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          {t('coords.mapLink')}
        </a>
        {error && <Notice tone="bad">{error}</Notice>}
        <div className="review-actions">
          <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void decide('confirm')}>
            {busy === 'confirm' ? t('coords.working') : t('coords.confirm')}
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => void decide('reject')}>
            {busy === 'reject' ? t('coords.working') : t('coords.reject')}
          </button>
        </div>
      </div>
    </article>
  );
}
