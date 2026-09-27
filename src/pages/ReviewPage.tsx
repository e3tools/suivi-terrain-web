import { ReviewQueue } from '../components/ReviewQueue';
import { t } from '../i18n';

/** RdP/admin: the same review queue as the SC rail, as a full page (SCs' and specialists' own visits). */
export function ReviewPage() {
  return (
    <div className="page-inner page-narrow">
      <div className="page-head">
        <div>
          <h1>{t('review.pageTitle')}</h1>
          <p className="page-sub">{t('review.pageSubtitle')}</p>
        </div>
      </div>
      <div className="card">
        <ReviewQueue variant="page" />
      </div>
    </div>
  );
}
