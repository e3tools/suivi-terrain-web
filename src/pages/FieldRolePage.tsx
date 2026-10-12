import { useAuth } from '../auth/AuthContext';
import { t } from '../i18n';

/** FT, FC and specialists work in the mobile app; the dashboard is for supervision. */
export function FieldRolePage() {
  const { user, signOut } = useAuth();
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
      <main className="card shadow-sm w-100" style={{ maxWidth: '28rem' }} id="main">
        <div className="card-body p-4 p-sm-5">
          <p className="brand text-primary mb-3">{t('app.name')}</p>
          <h1 className="h3 mb-3">{t('field.title')}</h1>
          <p className="mb-4">{t('field.body', { name: user?.full_name ?? '' })}</p>
          <button type="button" className="btn btn-outline-secondary w-100" onClick={() => void signOut()}>
            {t('app.logout')}
          </button>
        </div>
      </main>
    </div>
  );
}
