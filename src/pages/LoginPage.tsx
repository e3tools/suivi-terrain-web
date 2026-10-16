import { useState } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Notice } from '../components/States';
import { t } from '../i18n';
import { errorMessage } from '../lib/errors';

export function LoginPage() {
  const { signIn, expired } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(t('login.error.required'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError && (err.status === 401 || err.status === 400) ? t('login.error.invalid') : errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="login-page bg-body-secondary min-vh-100 d-flex align-items-center justify-content-center p-3">
      <main className="login-box w-100" style={{ maxWidth: '26rem' }} id="main">
        <div className="card card-outline card-primary shadow-sm">
          <div className="card-header text-center py-3">
            <p className="brand h3 mb-0 text-primary">
              <i className="bi bi-geo-alt-fill me-2" aria-hidden="true" />
              {t('app.name')}
            </p>
          </div>
        <div className="card-body p-4">
          <h1 className="h5 mb-1 text-center">{t('login.title')}</h1>
          <p className="text-secondary mb-4 text-center">{t('login.subtitle')}</p>
          {expired && <Notice tone="warn">{t('login.sessionExpired')}</Notice>}
          <form onSubmit={(e) => void submit(e)} noValidate>
            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="username">
                {t('login.username')}
              </label>
              <input
                id="username"
                className={`form-control form-control-lg ${error ? 'is-invalid' : ''}`}
                type="email"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="password">
                {t('login.password')}
              </label>
              <input
                id="password"
                className={`form-control form-control-lg ${error ? 'is-invalid' : ''}`}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <div className="alert alert-danger py-2" role="alert">
                <span className="text-body">{error}</span>
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-lg w-100" disabled={busy}>
              {busy && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
              {busy ? t('login.submitting') : t('login.submit')}
            </button>
          </form>
        </div>
        </div>
      </main>
    </div>
  );
}
