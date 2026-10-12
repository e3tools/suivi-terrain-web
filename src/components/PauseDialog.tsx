import { useId, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Pause, PauseErrorCode } from '../api/types';
import { formatDate, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';
import { Modal } from './Modal';
import { Pill } from './Pill';
import { ErrorBox, Loading, Notice } from './States';

const CODES: PauseErrorCode[] = ['too_long', 'missing_end', 'self_pause', 'not_allowed', 'missing_reason', 'end_before_start'];

function pauseError(err: unknown, maxDays: number): string {
  if (err instanceof ApiError) {
    const code = err.code as PauseErrorCode | undefined;
    if (code && CODES.includes(code)) return t(`pause.error.${code}`, { max: maxDays });
    const body = err.body as Record<string, unknown> | null;
    if (body && typeof body === 'object' && 'starts_on' in body) return t('pause.error.missing_start');
  }
  return errorMessage(err);
}

/** BR-4: a pause needs an end date (≤ max_pause_days) and a reason. Paused people stay visible. */
export function PauseDialog({
  userId,
  name,
  today,
  maxDays,
  onClose,
  onChanged,
}: {
  userId: string;
  name: string;
  today: string;
  maxDays: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const pauses = useApi<Pause[]>(`/users/${userId}/pauses/`);
  const [startsOn, setStartsOn] = useState(today);
  const [endsOn, setEndsOn] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const ids = { start: useId(), end: useId(), reason: useId(), hint: useId(), err: useId() };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      await api.post(`/users/${userId}/pauses/`, {
        starts_on: startsOn || null,
        ends_on: endsOn || null,
        reason,
      });
      setSaved(true);
      setEndsOn('');
      setReason('');
      pauses.reload();
      onChanged();
    } catch (err) {
      setError(pauseError(err, maxDays));
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (p: Pause) => {
    if (!window.confirm(t('pause.cancelConfirm', { start: formatDate(p.starts_on), end: formatDate(p.ends_on) }))) return;
    setCancelling(p.id);
    setError('');
    try {
      await api.post(`/pauses/${p.id}/cancel/`);
      pauses.reload();
      onChanged();
    } catch (err) {
      setError(pauseError(err, maxDays));
    } finally {
      setCancelling(null);
    }
  };

  const describedBy = error ? ids.err : undefined;

  return (
    <Modal title={t('pause.title', { name })} onClose={onClose}>
      <p className="text-secondary">{t('pause.intro', { max: maxDays })}</p>
      <form onSubmit={(e) => void submit(e)} noValidate>
        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <label className="form-label fw-semibold" htmlFor={ids.start}>
              {t('pause.startsOn')}
            </label>
            <input
              id={ids.start}
              className="form-control"
              type="date"
              value={startsOn}
              onChange={(e) => setStartsOn(e.target.value)}
              aria-describedby={describedBy}
            />
          </div>
          <div className="col-12 col-sm-6">
            <label className="form-label fw-semibold" htmlFor={ids.end}>
              {t('pause.endsOn')}
            </label>
            <input
              id={ids.end}
              className="form-control"
              type="date"
              value={endsOn}
              min={startsOn || undefined}
              onChange={(e) => setEndsOn(e.target.value)}
              aria-required="true"
              aria-describedby={describedBy}
            />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold mb-0" htmlFor={ids.reason}>
            {t('pause.reason')}
          </label>
          <p className="form-text mt-0 mb-2" id={ids.hint}>
            {t('pause.reasonHint')}
          </p>
          <textarea
            id={ids.reason}
            className="form-control"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-required="true"
            aria-describedby={[ids.hint, describedBy].filter(Boolean).join(' ')}
          />
        </div>
        {error && (
          <p className="text-danger small fw-semibold" id={ids.err} role="alert">
            {error}
          </p>
        )}
        {saved && <Notice tone="good">{t('pause.saved')}</Notice>}
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? t('pause.submitting') : t('pause.submit')}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            {t('app.close')}
          </button>
        </div>
      </form>

      <h3 className="h6 fw-semibold">{t('pause.existing')}</h3>
      {pauses.loading && !pauses.data && <Loading />}
      {pauses.error != null && <ErrorBox error={pauses.error} onRetry={pauses.reload} />}
      {pauses.data && pauses.data.length === 0 && <p className="text-secondary mb-0">{t('pause.none')}</p>}
      {!!pauses.data?.length && (
        <ul className="list-group">
          {pauses.data.map((p) => {
            const active = !p.cancelled_at && (!p.ends_on || p.ends_on >= today);
            return (
              <li
                key={p.id}
                className={`list-group-item d-flex flex-wrap align-items-start justify-content-between gap-2${p.cancelled_at ? ' text-secondary bg-light' : ''}`}
              >
                <div className="min-w-0 flex-grow-1">
                  <strong>
                    {t('pause.range', { start: formatDate(p.starts_on, 'long'), end: formatDate(p.ends_on, 'long') })}
                  </strong>
                  <p className="mb-1">{p.reason}</p>
                  <p className="text-secondary small mb-0">
                    {t('pause.setBy', { name: p.set_by })}
                    {p.cancelled_by && <> · {t('pause.cancelledBy', { name: p.cancelled_by })}</>}
                  </p>
                </div>
                {p.cancelled_at ? (
                  <Pill tone="neutral" icon="x">
                    {t('pause.cancelled')}
                  </Pill>
                ) : (
                  active && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={cancelling === p.id}
                      onClick={() => void cancel(p)}
                    >
                      {t('pause.cancel')}
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
