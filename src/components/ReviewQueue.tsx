import { useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Visit } from '../api/types';
import { canDecide, seesSeveralTeams, useAuth } from '../auth/AuthContext';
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
    <section className="d-flex flex-column gap-3" aria-labelledby="review-heading">
      <div className="d-flex justify-content-between align-items-baseline gap-2">
        <h2 id="review-heading" className={variant === 'page' ? 'visually-hidden' : 'h5 mb-0'}>
          {t('review.title')}
        </h2>
        {queue.data && (
          <span className="badge rounded-pill text-bg-light border fw-semibold">
            <span aria-hidden="true">{items.length}</span>
            <span className="visually-hidden">{t('review.count', { count: items.length })}</span>
          </span>
        )}
      </div>
      <p className="visually-hidden m-0" role="status" aria-live="polite">
        {message}
      </p>
      {queue.loading && !queue.data && <Loading />}
      {queue.error != null && <ErrorBox error={queue.error} onRetry={queue.reload} />}
      {queue.data && items.length === 0 && <Empty>{t('review.empty')}</Empty>}
      <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
        {items.map((v) => (
          <li key={v.id}>
            <ReviewCard visit={v} onResolved={resolved} onOpen={() => setOpenId(v.id)} />
          </li>
        ))}
      </ul>
      <p className="text-secondary small mb-0">{t('review.footer')}</p>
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
  const { user } = useAuth();
  const decides = canDecide(user?.role);
  const wide = seesSeveralTeams(user?.role);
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
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className={`card border-start border-4 ${mock ? 'border-danger' : 'border-warning'}`}>
      <div className="card-body d-flex flex-column gap-1">
      <h3 className="h6 fw-bold mb-0">
        {v.user.full_name} <span className="text-secondary fw-normal small">· {t(`role.${v.user.role}`)}</span>
      </h3>
      <p className="text-secondary mb-0">
        {v.worksite.name} · {v.worksite.village.name}
      </p>
      {wide && v.user.commune && (
        <p className="text-secondary small mb-0">
          {v.user.commune}
          {v.user.supervisor && <> · {t('team.supervisedBy', { name: v.user.supervisor })}</>}
        </p>
      )}
      <p className="text-secondary small mb-0">{t('review.checkedIn', { date: formatDateTime(v.checked_in_at) })}</p>
      <p className={`mt-1 mb-0 ${mock ? 'text-danger' : 'text-warning'}`}>
        <Icon name={mock ? 'alert' : 'alertCircle'} size={15} /> {failureText(v)}
        {!mock && <> {reasonText(v)}</>}
        {evidence && <> {evidence}</>}
      </p>
      {mock && (
        <p className="small fw-semibold mb-0">
          {t('device.label', { weight: t(`device.${v.user.device_class}`) })}
        </p>
      )}
      {v.queued_submission && v.client_captured_at && (
        <p className="text-secondary small mb-0">
          {t('review.queued', {
            captured: formatDateTime(v.client_captured_at),
            received: formatDateTime(v.checked_in_at),
          })}
        </p>
      )}
      {error && (
        <p className="text-danger small fw-semibold mb-0" role="alert">
          {error}
        </p>
      )}
      {mock || !decides ? (
        <div className="mt-2">
          <button type="button" className="btn btn-outline-secondary w-100" onClick={onOpen}>
            {t('review.openCase')}
          </button>
        </div>
      ) : (
        <div className="d-flex flex-wrap gap-2 mt-2">
          <button type="button" className="btn btn-primary flex-fill" disabled={busy !== null} onClick={() => void resolve('verified')}>
            {busy === 'verified' ? t('review.working') : t('review.accept')}
          </button>
          <button type="button" className="btn btn-outline-secondary flex-fill" disabled={busy !== null} onClick={() => void resolve('missed')}>
            {busy === 'missed' ? t('review.working') : t('review.missed')}
          </button>
        </div>
      )}
      </div>
    </article>
  );
}
