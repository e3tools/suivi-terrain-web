import { ApiError, NetworkError } from '../api/client';
import { t } from '../i18n';

/** A human, translated message for any thrown error. Backend field messages are passed through. */
export function errorMessage(err: unknown): string {
  if (err instanceof NetworkError) return t('app.error.network');
  if (err instanceof ApiError) {
    if (err.status === 403) return t('app.error.forbidden');
    if (err.status === 404) return t('app.error.notFound');
    const body = err.body;
    if (typeof body === 'string' && body.trim() && body.length < 300) return body;
    if (Array.isArray(body) && typeof body[0] === 'string') return body.join(' ');
    if (body && typeof body === 'object') {
      const b = body as Record<string, unknown>;
      if (typeof b.detail === 'string') return b.detail;
      const parts = Object.entries(b)
        .filter(([k]) => k !== 'code')
        .map(([, v]) => (Array.isArray(v) ? v.join(' ') : typeof v === 'string' ? v : ''))
        .filter(Boolean);
      if (parts.length) return parts.join(' ');
    }
  }
  return t('app.error.generic');
}

/** Export downloads: name the HTTP status so a missing export endpoint is diagnosable. */
export function exportErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return t('app.error.export', { status: err.status });
  return errorMessage(err);
}
