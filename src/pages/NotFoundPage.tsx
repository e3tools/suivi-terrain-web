import { Link } from 'react-router-dom';
import { t } from '../i18n';

export function NotFoundPage() {
  return (
    <div className="page-inner">
      <h1>{t('app.notFound.title')}</h1>
      <p>
        <Link className="link" to="/">
          {t('app.notFound.back')}
        </Link>
      </p>
    </div>
  );
}
