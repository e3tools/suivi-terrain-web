import { useId, useState } from 'react';
import { api } from '../api/client';
import { AuthImage } from './AuthImage';
import type { MessageKey } from '../i18n';
import type { VisitDetail } from '../api/types';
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
  const mock = isMock(v);
  return (
    <div className="visit">
      <dl className="kv">
        <dt>{t('visit.person')}</dt>
        <dd>
          {v.user.full_name} · {t(`role.${v.user.role}`)}
        </dd>
        <dt>{t('visit.worksite')}</dt>
        <dd>
          {v.worksite.name} · {v.worksite.village.name}
        </dd>
        <dt>{t('visit.state')}</dt>
        <dd>
          <StatePill state={v.state} />
        </dd>
        {v.unverified_reason && (
          <>
            <dt>{t('visit.failure')}</dt>
            <dd className={mock ? 'text-bad' : 'text-warn'}>{failureText(v)}</dd>
          </>
        )}
        <dt>{t('visit.fieldReason')}</dt>
        <dd>{reasonText(v)}</dd>
        <dt>{t('visit.checkin')}</dt>
        <dd>{formatDateTime(v.checked_in_at)}</dd>
        <dt>{t('visit.checkout')}</dt>
        <dd>
          {v.checked_out_at ? formatDateTime(v.checked_out_at) : t('visit.noCheckout')}
          {v.auto_closed && <> · {t('visit.autoClosed')}</>}
        </dd>
        <dt>{t('visit.timeOnSite')}</dt>
        <dd>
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
        <dt>{t('visit.position')}</dt>
        <dd>
          {v.checkin.lat != null && v.checkin.lng != null
            ? t('visit.positionValue', { lat: v.checkin.lat.toFixed(5), lng: v.checkin.lng.toFixed(5) })
            : t('visit.noPosition')}
        </dd>
        <dt>{t('visit.accuracy')}</dt>
        <dd>{formatMetres(v.checkin.accuracy_m)}</dd>
        <dt>{t('visit.distance')}</dt>
        <dd>{formatMetres(v.checkin.distance_m)}</dd>
        {v.forms && (
          <>
            <dt>{t('visit.forms')}</dt>
            <dd>
              {v.forms.length === 0
                ? t('visit.noForms')
                : v.forms.map((f) => (f.kind === 'record' ? `${f.name} : ${f.label}` : f.name)).join(' · ')}
            </dd>
          </>
        )}
        {v.status && (
          <>
            <dt>{t('visit.status')}</dt>
            <dd>
              {t(`visit.progress.${v.status.works_progress}`)} ·{' '}
              {t('visit.issueValue', { value: v.status.issue_reported ? t('visit.yes') : t('visit.no') })}
              {v.status.issue_description && <> — {t('app.quote', { text: v.status.issue_description })}</>}
              {v.status.note && <> — {t('app.quote', { text: v.status.note })}</>}
            </dd>
          </>
        )}
      </dl>
      {mock && (
        <p className="device-weight">{t('device.label', { weight: t(`device.${v.user.device_class}`) })}</p>
      )}

      <h3>{t('visit.photo')}</h3>
      <VisitPhoto visitId={v.id} hasPhoto={v.has_photo} alt={t('visit.photoAlt', { name: v.user.full_name, worksite: v.worksite.name })} />

      <h3>{t('visit.flags')}</h3>
      {v.flags.length === 0 ? (
        <p className="muted">{t('visit.noFlags')}</p>
      ) : (
        <ul className="flag-list">
          {v.flags.map((f, i) => (
            <li key={i}>
              <Pill tone={f.kind === 'mock_location' ? 'bad' : 'warn'} icon="alert">
                {t(`visit.flag.${f.kind}`)}
              </Pill>{' '}
              <span className="muted">{formatDateTime(f.raised_at)}</span>
            </li>
          ))}
        </ul>
      )}

      <h3>{t('visit.timeline')}</h3>
      <ol className="timeline">
        {v.events.map((e, i) => (
          <li key={i}>
            <span className="timeline-when">{formatDateTime(e.at)}</span>
            <span className="timeline-what">
              {EVENTS.has(e.event) ? t(`event.${e.event}` as MessageKey) : t('event.unknown')}
              {e.actor && <> {t('visit.eventBy', { actor: e.actor })}</>}
              {e.note && <span className="timeline-note">{t('app.quote', { text: e.note })}</span>}
            </span>
          </li>
        ))}
      </ol>

      {v.awaiting_review ? (
        <ResolveForm visitId={v.id} noteRequired={mock} onResolved={onResolved} />
      ) : (
        v.resolved_by && (
          <p className="muted">
            {t('visit.resolvedBy', { name: v.resolved_by, date: formatDateTime(v.resolved_at) })}
            {v.resolution_note && <> — {t('app.quote', { text: v.resolution_note })}</>}
          </p>
        )
      )}
    </div>
  );
}

export function StatePill({ state }: { state: VisitDetail['state'] }) {
  const map = {
    verified: ['good', 'check'],
    unverified: ['warn', 'alertCircle'],
    missed: ['bad', 'x'],
    in_progress: ['neutral', 'dash'],
  } as const;
  const [tone, icon] = map[state];
  return (
    <Pill tone={tone} icon={icon}>
      {t(`visit.state.${state}`)}
    </Pill>
  );
}

function VisitPhoto({ visitId, hasPhoto, alt }: { visitId: string; hasPhoto: boolean; alt: string }) {
  if (!hasPhoto) return <p className="muted">{t('visit.noPhoto')}</p>;
  return <AuthImage className="visit-photo" path={`/visits/${visitId}/photo/`} alt={alt} />;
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
      setBusy(null);
    }
  };

  return (
    <form className="resolve-form" onSubmit={(e) => e.preventDefault()} noValidate>
      <h3>{t('visit.decision')}</h3>
      <label htmlFor={noteId}>{noteRequired ? t('visit.note') : t('visit.noteOptional')}</label>
      <p id={hintId} className="hint">
        {t('visit.noteHint')}
      </p>
      <textarea
        id={noteId}
        rows={4}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-describedby={hintId}
        aria-required={noteRequired}
        aria-invalid={Boolean(error) && noteRequired && !note.trim()}
        maxLength={2000}
      />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="review-actions">
        <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void submit('verified')}>
          {busy === 'verified' ? t('review.working') : t('review.accept')}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => void submit('missed')}>
          {busy === 'missed' ? t('review.working') : t('review.missed')}
        </button>
      </div>
    </form>
  );
}
