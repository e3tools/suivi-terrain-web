import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { t, useI18n } from '../i18n';
import { IS_DEMO } from './EnvironmentBand';
import { NAV, navFor } from '../nav';

/** AdminLTE 4 shell: dark sidebar menu, top bar, content. The sidebar state lives in body classes. */
export function Layout() {
  const { user, signOut } = useAuth();
  const { locale, setLocale } = useI18n();
  const { pathname } = useLocation();
  // Desktop: collapsed or not. Phone: open over the content or hidden.
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const body = document.body.classList;
    body.add('layout-fixed', 'sidebar-expand-lg', 'bg-body-tertiary');
    return () => body.remove('layout-fixed', 'sidebar-expand-lg', 'bg-body-tertiary', 'sidebar-open', 'sidebar-collapse');
  }, []);
  useEffect(() => {
    document.body.classList.toggle('sidebar-collapse', collapsed);
    document.body.classList.toggle('sidebar-open', open);
  }, [collapsed, open]);
  // Close the phone menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  if (!user) return null;
  const items = navFor(user.role);
  const section = NAV.find((n) => pathname.startsWith(n.path));
  const roleLabel = user.role === 'sc' ? t('role.sc') : t(`roleLong.${user.role}`);
  const who =
    user.role === 'sc' && user.commune
      ? t('topbar.userRoleCommune', { name: user.full_name, role: roleLabel, commune: user.commune })
      : t('topbar.userRole', { name: user.full_name, role: roleLabel });
  const toggle = () => {
    if (window.matchMedia('(min-width: 992px)').matches) setCollapsed((c) => !c);
    else setOpen((o) => !o);
  };

  return (
    <div className="app-wrapper">
      <a className="visually-hidden-focusable btn btn-light" href="#main">
        {t('app.skip')}
      </a>
      <nav className="app-header navbar navbar-expand bg-body border-bottom">
        <div className="container-fluid gap-2">
          <ul className="navbar-nav">
            <li className="nav-item">
              <button type="button" className="nav-link btn btn-link" onClick={toggle} aria-label={t('nav.label')}>
                <i className="bi bi-list fs-5" aria-hidden="true" />
              </button>
            </li>
            {section && (
              <li className="nav-item d-none d-md-block">
                <span className="nav-link fw-semibold text-body">{t(section.label)}</span>
              </li>
            )}
          </ul>
          <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
            {IS_DEMO && (
              <span className="badge text-white" style={{ background: '#C2410C' }}>
                DÉMO
              </span>
            )}
            <span className="d-none d-sm-inline text-secondary small text-truncate" style={{ maxWidth: '22rem' }} title={who}>
              <i className="bi bi-person-circle me-1" aria-hidden="true" />
              {who}
            </span>
            <label className="visually-hidden" htmlFor="locale">
              {t('app.language')}
            </label>
            <select
              id="locale"
              className="form-select form-select-sm w-auto"
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'fr' | 'en')}
            >
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => void signOut()}>
              <i className="bi bi-box-arrow-right me-1" aria-hidden="true" />
              {t('app.logout')}
            </button>
          </div>
        </div>
      </nav>

      <aside className="app-sidebar shadow" data-bs-theme="dark">
        <div className="sidebar-brand">
          <NavLink to="/" className="brand-link">
            <i className="bi bi-geo-alt-fill text-white me-2" aria-hidden="true" />
            <span className="brand-text fw-semibold brand text-white">{t('app.name')}</span>
          </NavLink>
        </div>
        <div className="sidebar-wrapper">
          <nav className="mt-2" aria-label={t('nav.label')}>
            <ul className="nav sidebar-menu flex-column" role="navigation">
              {items.map((n) => (
                <li className="nav-item" key={n.path}>
                  <NavLink to={n.path} className="nav-link">
                    <i className={`nav-icon bi bi-${n.icon}`} aria-hidden="true" />
                    <p>{t(n.label)}</p>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>

      <main id="main" className="app-main" tabIndex={-1}>
        <div className="app-content pt-4">
          <div className="container-fluid">
            <Outlet />
          </div>
        </div>
      </main>
      {/* Phone: tapping outside the open menu closes it. */}
      <div className="sidebar-overlay" onClick={() => setOpen(false)} aria-hidden="true" />
    </div>
  );
}
