import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { t, useI18n } from '../i18n';
import { NAV, navFor } from '../nav';

export function Layout() {
  const { user, signOut } = useAuth();
  const { locale, setLocale } = useI18n();
  const { pathname } = useLocation();
  if (!user) return null;
  const items = navFor(user.role);
  const section = NAV.find((n) => pathname.startsWith(n.path));
  const roleLabel = user.role === 'sc' ? t('role.sc') : t(`roleLong.${user.role}`);
  const who =
    user.role === 'sc' && user.commune
      ? t('topbar.userRoleCommune', { name: user.full_name, role: roleLabel, commune: user.commune })
      : t('topbar.userRole', { name: user.full_name, role: roleLabel });

  return (
    <>
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand">{t('app.name')}</span>
          {section && <span className="topbar-section">{t(section.label)}</span>}
        </div>
        <div className="topbar-right">
          <span className="topbar-user">{who}</span>
          <label className="visually-hidden" htmlFor="locale">
            {t('app.language')}
          </label>
          <select
            id="locale"
            className="topbar-select"
            value={locale}
            onChange={(e) => setLocale(e.target.value as 'fr' | 'en')}
          >
            <option value="fr">FR</option>
            <option value="en">EN</option>
          </select>
          <button type="button" className="topbar-btn" onClick={() => void signOut()}>
            {t('app.logout')}
          </button>
        </div>
      </header>
      {items.length > 1 && (
        <nav className="subnav" aria-label={t('nav.label')}>
          <ul>
            {items.map((n) => (
              <li key={n.path}>
                <NavLink to={n.path}>{t(n.label)}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <main id="main" className="page" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
