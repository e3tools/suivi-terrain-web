import { Link } from 'react-router-dom';
import { t } from '../i18n';

export function NotFoundPage() {
  return (
    <div className="py-5 text-center">
      <h1 className="mb-3">{t('app.notFound.title')}</h1>
      <Link className="btn btn-primary" to="/">
        {t('app.notFound.back')}
      </Link>
    </div>
  );
}
