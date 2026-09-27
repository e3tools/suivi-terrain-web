import { useAuth } from '../auth/AuthContext';
import { t } from '../i18n';

/** FT, FC and specialists work in the mobile app; the dashboard is for supervision. */
export function FieldRolePage() {
  const { user, signOut } = useAuth();
  return (
    <div className="login">
      <main className="login-card" id="main">
        <p className="brand brand-dark">{t('app.name')}</p>
        <h1>{t('field.title')}</h1>
        <p>{t('field.body', { name: user?.full_name ?? '' })}</p>
        <button type="button" className="btn btn-secondary btn-block" onClick={() => void signOut()}>
          {t('app.logout')}
        </button>
      </main>
    </div>
  );
}
