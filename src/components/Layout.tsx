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
      <a className="visually-hidden-focusable btn btn-light" href="#main">
        {t('app.skip')}
      </a>
      <header className="navbar navbar-dark bg-dark">
        <div className="container-xxl flex-wrap gap-2">
          <span className="navbar-brand brand mb-0">
            {t('app.name')}
            {section && <span className="text-white-50 fw-normal ms-2 d-none d-sm-inline">· {t(section.label)}</span>}
          </span>
          <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            <span className="text-white-50 small text-truncate" style={{ maxWidth: '22rem' }} title={who}>
              {who}
            </span>
            <label className="visually-hidden" htmlFor="locale">
              {t('app.language')}
            </label>
            <select
              id="locale"
              className="form-select form-select-sm w-auto bg-dark text-white border-secondary"
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'fr' | 'en')}
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={() => void signOut()}>
              {t('app.logout')}
            </button>
          </div>
        </div>
      </header>
      {items.length > 1 && (
        <nav className="bg-white border-bottom" aria-label={t('nav.label')}>
          <div className="container-xxl">
            <ul className="nav nav-underline flex-nowrap overflow-auto">
              {items.map((n) => (
                <li className="nav-item" key={n.path}>
                  <NavLink to={n.path} className="nav-link text-nowrap py-3">
                    {t(n.label)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      )}
      <main id="main" className="container-xxl py-4" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
