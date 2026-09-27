import { useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Visit } from '../api/types';
import { formatDateTime, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';
import { evidenceText, failureText, isMock, reasonText } from '../lib/visit';
import { Icon } from './Icon';
import { Empty, ErrorBox, Loading } from './States';
import { VisitDrawer } from './VisitDrawer';

export type Resolution = 'verified' | 'missed';

export function resolveError(err: unknown): string {
  if (err instanceof ApiError && err.code === 'not_awaiting_review') return t('review.error.not_awaiting_review');
  if (err instanceof ApiError && err.body && typeof err.body === 'object' && 'note' in err.body)
    return t('review.error.noteRequired');
  return errorMessage(err);
}

/**
 * BR-10 review queue. Used as the SC's right rail and as the RdP's full page.
 * Reviewing is a data decision (does this visit count?), not a performance process.
 */
export function ReviewQueue({ variant, onChange }: { variant: 'rail' | 'page'; onChange?: () => void }) {
  const queue = useApi<Visit[]>('/review/queue/');
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const resolved = (id: string, resolution: Resolution) => {
    queue.setData(queue.data?.filter((v) => v.id !== id));
    setMessage(t(resolution === 'verified' ? 'review.resolved.verified' : 'review.resolved.missed'));
    onChange?.();
  };

  const items = queue.data ?? [];

  return (
    <section className={`review review-${variant}`} aria-labelledby="review-heading">
      <div className="review-head">
        <h2 id="review-heading" className={variant === 'page' ? 'visually-hidden' : undefined}>
          {t('review.title')}
        </h2>
        {queue.data && (
          <span className="review-count">
            <span aria-hidden="true">{items.length}</span>
            <span className="visually-hidden">{t('review.count', { count: items.length })}</span>
          </span>
        )}
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {message}
      </p>
      {queue.loading && !queue.data && <Loading />}
      {queue.error != null && <ErrorBox error={queue.error} onRetry={queue.reload} />}
      {queue.data && items.length === 0 && <Empty>{t('review.empty')}</Empty>}
      <ul className="review-list">
        {items.map((v) => (
          <li key={v.id}>
            <ReviewCard visit={v} onResolved={resolved} onOpen={() => setOpenId(v.id)} />
          </li>
        ))}
      </ul>
      <p className="review-footer">{t('review.footer')}</p>
      {openId && (
        <VisitDrawer
          visitId={openId}
          onClose={() => setOpenId(null)}
          onResolved={(res) => {
            resolved(openId, res);
            setOpenId(null);
          }}
        />
      )}
    </section>
  );
}

function ReviewCard({
  visit: v,
  onResolved,
  onOpen,
}: {
  visit: Visit;
  onResolved: (id: string, r: Resolution) => void;
  onOpen: () => void;
}) {
  const [busy, setBusy] = useState<Resolution | null>(null);
  const [error, setError] = useState('');
  const mock = isMock(v);
  const evidence = mock ? null : evidenceText(v);

  const resolve = async (resolution: Resolution) => {
    setBusy(resolution);
    setError('');
    try {
      await api.post(`/review/${v.id}/`, { resolution, note: '' });
      onResolved(v.id, resolution);
    } catch (err) {
      setError(resolveError(err));
      setBusy(null);
    }
  };

  return (
    <article className={`review-card ${mock ? 'review-card-bad' : 'review-card-warn'}`}>
      <h3 className="review-name">
        {v.user.full_name} <span className="muted">· {t(`role.${v.user.role}`)}</span>
      </h3>
      <p className="review-site">
        {v.worksite.name} · {v.worksite.village.name}
      </p>
      <p className="review-meta">{t('review.checkedIn', { date: formatDateTime(v.checked_in_at) })}</p>
      <p className="review-failure">
        <Icon name={mock ? 'alert' : 'alertCircle'} size={15} /> {failureText(v)}
        {!mock && <> {reasonText(v)}</>}
        {evidence && <> {evidence}</>}
      </p>
      {mock && (
        <p className="review-device">
          {t('device.label', { weight: t(`device.${v.user.device_class}`) })}
        </p>
      )}
      {v.queued_submission && v.client_captured_at && (
        <p className="review-meta">
          {t('review.queued', {
            captured: formatDateTime(v.client_captured_at),
            received: formatDateTime(v.checked_in_at),
          })}
        </p>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {mock ? (
        <div className="review-actions">
          <button type="button" className="btn btn-secondary btn-block" onClick={onOpen}>
            {t('review.openCase')}
          </button>
        </div>
      ) : (
        <div className="review-actions">
          <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void resolve('verified')}>
            {busy === 'verified' ? t('review.working') : t('review.accept')}
          </button>
          <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => void resolve('missed')}>
            {busy === 'missed' ? t('review.working') : t('review.missed')}
          </button>
        </div>
      )}
    </article>
  );
}
