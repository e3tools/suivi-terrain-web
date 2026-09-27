import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import fr, { type MessageKey } from './fr';
import en from './en';

export type Locale = 'fr' | 'en';
export type { MessageKey };
type Params = Record<string, string | number>;

const dictionaries: Record<Locale, Record<MessageKey, string>> = { fr, en };
const intlLocale: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB' };
const STORAGE_KEY = 'st.locale';

let current: Locale = readStoredLocale();
// Programme timezone (from /config/programme/). Timestamps are shown in it, never the browser's.
let programmeTimeZone: string | undefined;

function readStoredLocale(): Locale {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

export function setProgrammeTimeZone(tz: string | undefined) {
  programmeTimeZone = tz;
}

function interpolate(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in params ? String(params[name]) : m,
  );
}

/** Translate a key. Usable outside React (reads the current locale). */
export function t(key: MessageKey, params?: Params): string {
  return interpolate(dictionaries[current][key] ?? fr[key] ?? key, params);
}

/** Plural-aware translate: picks `<base>_one` or `<base>_other` with {count}. */
export function tn(base: string, count: number, params?: Params): string {
  const rule = new Intl.PluralRules(intlLocale[current]).select(count);
  const key = (rule === 'one' ? `${base}_one` : `${base}_other`) as MessageKey;
  return t(key, { count: formatNumber(count), ...params });
}

export function formatNumber(n: number, digits = 0): string {
  return new Intl.NumberFormat(intlLocale[current], { maximumFractionDigits: digits }).format(n);
}

/** Parse a date-only ISO string (YYYY-MM-DD) as a calendar date, with no timezone shift. */
function parseDateOnly(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

/** Calendar date, e.g. "2 oct." or "2 octobre 2026". */
export function formatDate(iso: string | null | undefined, style: 'short' | 'long' = 'short'): string {
  if (!iso) return t('app.none');
  const opts: Intl.DateTimeFormatOptions =
    style === 'short'
      ? { day: 'numeric', month: 'short', timeZone: 'UTC' }
      : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat(intlLocale[current], opts).format(parseDateOnly(iso));
}

/** "2026-09" → "septembre 2026". */
export function formatMonth(ym: string): string {
  if (!/^\d{4}-\d{2}/.test(ym)) return ym;
  return new Intl.DateTimeFormat(intlLocale[current], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    parseDateOnly(`${ym.slice(0, 7)}-01`),
  );
}

/** Date range such as "22–28 sept. 2026". */
export function formatDateRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat(intlLocale[current], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return fmt.formatRange(parseDateOnly(startIso), parseDateOnly(endIso));
}

/** Timestamp in the programme timezone, e.g. "lun. 21 sept., 06:00". */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return t('app.none');
  return new Intl.DateTimeFormat(intlLocale[current], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: programmeTimeZone,
  }).format(new Date(iso));
}

export function formatDays(n: number): string {
  return tn('unit.days', n);
}

/** Seconds → "51 min" / "1 h 06". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return t('app.none');
  const totalMin = Math.round(seconds / 60);
  if (totalMin < 60) return t('unit.minutes', { m: totalMin });
  const h = Math.floor(totalMin / 60);
  const mm = String(totalMin % 60).padStart(2, '0');
  return t('unit.hoursMinutes', { h, mm });
}

export function formatMetres(m: number | null | undefined): string {
  if (m == null) return t('app.none');
  return t('unit.metres', { count: formatNumber(Math.round(m)) });
}

/** ISO-8601 week number of a date-only ISO string. */
export function isoWeek(iso: string): number {
  const d = parseDateOnly(iso);
  const dayNum = d.getUTCDay() || 7; // Monday = 1 … Sunday = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // Thursday of this ISO week
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1, 12);
  return Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
}

interface I18nValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
}

const I18nContext = createContext<I18nValue>({ locale: current, setLocale: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(current);
  const setLocale = useCallback((l: Locale) => {
    current = l;
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* private mode: the choice just isn't remembered */
    }
    document.documentElement.lang = l;
    setLocaleState(l);
  }, []);
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  // Keyed on locale so every translated string re-renders when the language changes.
  return (
    <I18nContext.Provider value={value}>
      <LocaleScope key={locale}>{children}</LocaleScope>
    </I18nContext.Provider>
  );
}

function LocaleScope({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useI18n() {
  return useContext(I18nContext);
}
