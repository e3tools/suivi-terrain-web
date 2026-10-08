import type { Visit } from '../api/types';
import { formatMetres, t } from '../i18n';

/** What failed, in words. */
export function failureText(v: Visit): string {
  switch (v.unverified_reason) {
    case 'location_failed':
      if (v.checkin.lat == null) return t('failure.location_failed_nofix');
      if (v.checkin.distance_m != null)
        return t('failure.location_failed_distance', {
          distance: formatMetres(v.checkin.distance_m),
          accuracy: formatMetres(v.checkin.accuracy_m),
        });
      return t('failure.location_failed');
    case 'no_checkout':
      return t('failure.no_checkout');
    case 'mock_location':
      return t('failure.mock_location');
    case 'no_coordinate':
      return t('failure.no_coordinate');
    case 'no_photo':
      return t('failure.no_photo');
    case 'time_unproven':
      return t('failure.time_unproven');
    case 'form_missing':
      return t('failure.form_missing');
    default:
      return '';
  }
}

/** The reason the field user gave, or a note that none was given yet. */
export function reasonText(v: Visit): string {
  if (!v.field_reason_code) return t('review.noReasonYet');
  const reason = t(`fieldReason.${v.field_reason_code}`);
  return v.field_reason
    ? t('review.reasonGivenNote', { reason, note: v.field_reason })
    : t('review.reasonGiven', { reason });
}

/** Supporting evidence a reviewer weighs (photo, time on site). */
export function evidenceText(v: Visit): string | null {
  const hasTime = v.time_on_site_s != null && v.time_on_site_s > 0;
  if (v.has_photo && hasTime) return t('review.photoAndTime');
  if (v.has_photo) return t('review.photoOnly');
  if (hasTime) return t('review.timeOnly');
  return null;
}

export const isMock = (v: Visit) => v.unverified_reason === 'mock_location';
