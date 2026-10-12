import { t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { Icon } from './Icon';

export function Loading({ label }: { label?: string }) {
  return (
    <div className="d-flex align-items-center gap-2 text-secondary py-3" role="status" aria-live="polite">
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      <span>{label ?? t('app.loading')}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="alert alert-danger align-items-center" role="alert">
      <Icon name="alertCircle" />
      <span className="flex-grow-1 text-body">{errorMessage(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onRetry}>
          {t('app.retry')}
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-secondary fst-italic py-2 mb-0">{children}</p>;
}

const ALERT = { info: 'alert-info', warn: 'alert-warning', good: 'alert-success', bad: 'alert-danger' } as const;

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'good' | 'bad'; children: React.ReactNode }) {
  const icon = tone === 'good' ? 'check' : tone === 'info' ? 'info' : 'alert';
  return (
    <div className={`alert ${ALERT[tone]} mb-3`} role={tone === 'bad' ? 'alert' : 'status'}>
      <Icon name={icon} size={18} />
      <div>{children}</div>
    </div>
  );
}
