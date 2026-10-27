import { t } from '../i18n';

/**
 * Set at build time: vercel.json (suivi-terrain-web, demo server) builds with VITE_ENVIRONMENT=demo;
 * vercel.coso.json (production) does not. The demo field app shows the same orange band.
 */
export const IS_DEMO = import.meta.env.VITE_ENVIRONMENT === 'demo';

if (IS_DEMO) document.title = `[DÉMO] ${document.title}`;

/** Orange strip above every page of the demo dashboard, sign-in included. */
export function EnvironmentBand() {
  if (!IS_DEMO) return null;
  return (
    <div className="text-center text-white fw-semibold small py-1" style={{ background: '#C2410C' }} role="note">
      <i className="bi bi-cone-striped me-1" aria-hidden="true" />
      {t('env.demo')}
    </div>
  );
}
