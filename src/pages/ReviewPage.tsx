import { ReviewQueue } from '../components/ReviewQueue';
import { t } from '../i18n';

/** RdP/admin: the same review queue as the SC rail, as a full page (SCs' and specialists' own visits). */
export function ReviewPage() {
  return (
    <div className="mx-auto" style={{ maxWidth: '56rem' }}>
      <div className="mb-4">
        <h1 className="mb-1">{t('review.pageTitle')}</h1>
        <p className="text-secondary mb-0">{t('review.pageSubtitle')}</p>
      </div>
      <div className="card">
        <div className="card-body">
          <ReviewQueue variant="page" />
        </div>
      </div>
    </div>
  );
}
