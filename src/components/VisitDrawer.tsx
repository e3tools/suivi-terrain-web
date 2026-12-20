import { useId, useState } from 'react';
import { api } from '../api/client';
import { AuthImage } from './AuthImage';
import type { MessageKey } from '../i18n';
import type { VisitDetail } from '../api/types';
import { canDecide, useAuth } from '../auth/AuthContext';
import { formatDateTime, formatDuration, formatMetres, t } from '../i18n';
import { useApi } from '../lib/useApi';
import { failureText, isMock, reasonText } from '../lib/visit';
import { Modal } from './Modal';
import { Pill } from './Pill';
import { ErrorBox, Loading } from './States';
import { resolveError, type Resolution } from './ReviewQueue';

const EVENTS = new Set([
  'check_in_passed',
  'check_in_failed',
  'check_out',
  'photo_attached',
  'auto_close',
  'resolve_verified',
  'resolve_missed',
  'cancel',
]);

/**
 * "Open case": the full visit record. For a mock-location case the note is required,
 * because it needs a conversation rather than a click.
 */
export function VisitDrawer({
  visitId,
  onClose,
  onResolved,
}: {
  visitId: string;
  onClose: () => void;
  onResolved: (r: Resolution) => void;
}) {
  const visit = useApi<VisitDetail>(`/visits/${visitId}/`);
  const v = visit.data;
  return (
    <Modal title={t('visit.title')} onClose={onClose} variant="drawer">
      {visit.loading && !v && <Loading />}
      {visit.error != null && <ErrorBox error={visit.error} onRetry={visit.reload} />}
      {v && <VisitBody v={v} onResolved={onResolved} />}
    </Modal>
  );
}

function VisitBody({ v, onResolved }: { v: VisitDetail; onResolved: (r: Resolution) => void }) {
  const { user } = useAuth();
  const decides = canDecide(user?.role);
  const mock = isMock(v);
  return (
    <div>
      <dl className="row mb-3">
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.person')}</dt>
        <dd className="col-sm-8">
          {v.user.full_name} · {t(`role.${v.user.role}`)}
        </dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.worksite')}</dt>
        <dd className="col-sm-8">
          {v.worksite.name} · {v.worksite.village.name}
        </dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.state')}</dt>
        <dd className="col-sm-8">
          <StatePill state={v.state} />
        </dd>
        {v.unverified_reason && (
          <>
            <dt className="col-sm-4 text-secondary fw-normal">{t('visit.failure')}</dt>
            <dd className={`col-sm-8 ${mock ? 'text-danger' : 'text-warning'}`}>{failureText(v)}</dd>
          </>
        )}
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.fieldReason')}</dt>
        <dd className="col-sm-8">{reasonText(v)}</dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.checkin')}</dt>
        <dd className="col-sm-8">{formatDateTime(v.checked_in_at)}</dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.checkout')}</dt>
        <dd className="col-sm-8">
          {v.checked_out_at ? formatDateTime(v.checked_out_at) : t('visit.noCheckout')}
          {v.auto_closed && <> · {t('visit.autoClosed')}</>}
        </dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.timeOnSite')}</dt>
        <dd className="col-sm-8">
          {formatDuration(v.time_on_site_s)}
          {v.short_visit && (
            <>
              {' '}
              <Pill tone="warn" icon="alertCircle">
                {t('visit.shortVisit')}
              </Pill>
            </>
          )}
        </dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.position')}</dt>
        <dd className="col-sm-8">
          {v.checkin.lat != null && v.checkin.lng != null
            ? t('visit.positionValue', { lat: v.checkin.lat.toFixed(5), lng: v.checkin.lng.toFixed(5) })
            : t('visit.noPosition')}
        </dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.accuracy')}</dt>
        <dd className="col-sm-8">{formatMetres(v.checkin.accuracy_m)}</dd>
        <dt className="col-sm-4 text-secondary fw-normal">{t('visit.distance')}</dt>
        <dd className="col-sm-8">{formatMetres(v.checkin.distance_m)}</dd>
        {v.forms && (
          <>
            <dt className="col-sm-4 text-secondary fw-normal">{t('visit.forms')}</dt>
            <dd className="col-sm-8">
              {v.forms.length === 0
                ? t('visit.noForms')
                : v.forms.map((f) => (f.kind === 'record' ? `${f.name} : ${f.label}` : f.name)).join(' · ')}
            </dd>
          </>
        )}
        {v.status && (
          <>
            <dt className="col-sm-4 text-secondary fw-normal">{t('visit.status')}</dt>
            <dd className="col-sm-8">
              {t(`visit.progress.${v.status.works_progress}`)} ·{' '}
              {t('visit.issueValue', { value: v.status.issue_reported ? t('visit.yes') : t('visit.no') })}
              {v.status.issue_description && <> — {t('app.quote', { text: v.status.issue_description })}</>}
              {v.status.note && <> — {t('app.quote', { text: v.status.note })}</>}
            </dd>
          </>
        )}
      </dl>
      {mock && (
        <p className="alert alert-danger fw-semibold py-2 px-3">{t('device.label', { weight: t(`device.${v.user.device_class}`) })}</p>
      )}

      <h3 className="mt-4 mb-2">{t('visit.photo')}</h3>
      {v.has_selfie ? (
        <div className="row g-2">
          <figure className="col-6 mb-0">
            <AuthImage
              className="img-fluid rounded border"
              path={`/visits/${v.id}/selfie/`}
              alt={t('visit.selfieAlt', { name: v.user.full_name, worksite: v.worksite.name })}
            />
            <figcaption className="small text-secondary mt-1">{t('visit.selfie')}</figcaption>
          </figure>
          <figure className="col-6 mb-0">
            <VisitPhoto visitId={v.id} hasPhoto={v.has_photo} alt={t('visit.photoAlt', { name: v.user.full_name, worksite: v.worksite.name })} />
            <figcaption className="small text-secondary mt-1">{t('visit.sitePhoto')}</figcaption>
          </figure>
        </div>
      ) : (
        <VisitPhoto visitId={v.id} hasPhoto={v.has_photo} alt={t('visit.photoAlt', { name: v.user.full_name, worksite: v.worksite.name })} />
      )}

      <h3 className="mt-4 mb-2">{t('visit.flags')}</h3>
      {v.flags.length === 0 ? (
        <p className="text-secondary">{t('visit.noFlags')}</p>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {v.flags.map((f, i) => (
            <li key={i} className="d-flex flex-wrap align-items-center gap-2">
              <Pill tone={f.kind === 'mock_location' ? 'bad' : DEVICE_FLAGS.has(f.kind) ? 'neutral' : 'warn'} icon={DEVICE_FLAGS.has(f.kind) ? 'info' : 'alert'}>
                {t(`visit.flag.${f.kind}`)}
              </Pill>
              {f.kind === 'device_shared' && sharedWith(f.detail) && (
                <span className="small">{t('visit.deviceSharedWith', { names: sharedWith(f.detail) })}</span>
              )}
              <span className="text-secondary small">{formatDateTime(f.raised_at)}</span>
            </li>
          ))}
        </ul>
      )}
      {v.flags.some((f) => DEVICE_FLAGS.has(f.kind)) && <p className="text-secondary small mt-2 mb-0">{t('visit.deviceNote')}</p>}

      <h3 className="mt-4 mb-2">{t('visit.timeline')}</h3>
      <ol className="list-unstyled border-start border-2 ps-3 d-flex flex-column gap-2 mb-4">
        {v.events.map((e, i) => (
          <li key={i} className="d-flex flex-column">
            <span className="text-secondary small">{formatDateTime(e.at)}</span>
            <span>
              {EVENTS.has(e.event) ? t(`event.${e.event}` as MessageKey) : t('event.unknown')}
              {e.actor && <> {t('visit.eventBy', { actor: e.actor })}</>}
              {e.note && <span className="d-block text-secondary fst-italic">{t('app.quote', { text: e.note })}</span>}
            </span>
          </li>
        ))}
      </ol>

      {v.state === 'cancelled' && v.cancelled_at && (
        <p className="text-secondary mb-0">
          {t('visit.cancelledBy', { date: formatDateTime(v.cancelled_at) })}
          {v.cancel_note && <> — {t('app.quote', { text: v.cancel_note })}</>}
        </p>
      )}
      {v.awaiting_review && !decides && <p className="text-secondary mb-0">{t('review.readOnly')}</p>}
      {v.awaiting_review ? (
        decides && <ResolveForm visitId={v.id} noteRequired={mock} onResolved={onResolved} />
      ) : (
        v.resolved_by && (
          <p className="text-secondary mb-0">
            {t('visit.resolvedBy', { name: v.resolved_by, date: formatDateTime(v.resolved_at) })}
            {v.resolution_note && <> — {t('app.quote', { text: v.resolution_note })}</>}
          </p>
        )
      )}
    </div>
  );
}

// The phone identifier is information for the reviewer: it never changes a visit's state.
const DEVICE_FLAGS = new Set(['device_changed', 'device_shared']);
function sharedWith(detail: Record<string, unknown>): string {
  const users = Array.isArray(detail.users) ? (detail.users as { full_name?: string }[]) : [];
  return users.map((u) => u.full_name).filter(Boolean).join(', ');
}

export function StatePill({ state }: { state: VisitDetail['state'] }) {
  const map = {
    verified: ['good', 'check'],
    unverified: ['warn', 'alertCircle'],
    missed: ['bad', 'x'],
    in_progress: ['neutral', 'dash'],
    cancelled: ['neutral', 'x'],
  } as const;
  const [tone, icon] = map[state];
  return (
    <Pill tone={tone} icon={icon}>
      {t(`visit.state.${state}`)}
    </Pill>
  );
}

function VisitPhoto({ visitId, hasPhoto, alt }: { visitId: string; hasPhoto: boolean; alt: string }) {
  if (!hasPhoto) return <p className="text-secondary">{t('visit.noPhoto')}</p>;
  return <AuthImage className="img-fluid rounded border" path={`/visits/${visitId}/photo/`} alt={alt} />;
}

function ResolveForm({
  visitId,
  noteRequired,
  onResolved,
}: {
  visitId: string;
  noteRequired: boolean;
  onResolved: (r: Resolution) => void;
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<Resolution | null>(null);
  const [error, setError] = useState('');
  const noteId = useId();
  const hintId = useId();

  const submit = async (resolution: Resolution) => {
    if (noteRequired && !note.trim()) {
      setError(t('review.error.noteRequired'));
      document.getElementById(noteId)?.focus();
      return;
    }
    setBusy(resolution);
    setError('');
    try {
      await api.post(`/review/${visitId}/`, { resolution, note: note.trim() });
      onResolved(resolution);
    } catch (err) {
      setError(resolveError(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <form className="border-top pt-3" onSubmit={(e) => e.preventDefault()} noValidate>
      <h3 className="mb-3">{t('visit.decision')}</h3>
      <label htmlFor={noteId} className="form-label fw-semibold mb-1">
        {noteRequired ? t('visit.note') : t('visit.noteOptional')}
      </label>
      <p id={hintId} className="form-text mt-0 mb-2">
        {t('visit.noteHint')}
      </p>
      <textarea
        id={noteId}
        className={`form-control ${Boolean(error) && noteRequired && !note.trim() ? 'is-invalid' : ''}`}
        rows={4}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-describedby={hintId}
        aria-required={noteRequired}
        aria-invalid={Boolean(error) && noteRequired && !note.trim()}
        maxLength={2000}
      />
      {error && (
        <p className="text-danger small mt-2 mb-0" role="alert">
          {error}
        </p>
      )}
      <div className="d-flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void submit('verified')}>
          {busy === 'verified' ? t('review.working') : t('review.accept')}
        </button>
        <button type="button" className="btn btn-outline-secondary" disabled={busy !== null} onClick={() => void submit('missed')}>
          {busy === 'missed' ? t('review.working') : t('review.missed')}
        </button>
      </div>
    </form>
  );
}
