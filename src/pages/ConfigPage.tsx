import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { ConfigChange, ProgrammeConfig, Role, Threshold } from '../api/types';
import { isAdmin, useAuth } from '../auth/AuthContext';
import { Pill } from '../components/Pill';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDateTime, t, type MessageKey } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

type NumericKey = {
  [K in keyof ProgrammeConfig]: ProgrammeConfig[K] extends number ? K : never;
}[keyof ProgrammeConfig];

const NUMERIC_FIELDS: NumericKey[] = [
  'default_tolerance_m',
  'max_accuracy_m',
  'auto_close_grace_minutes',
  'review_sla_hours',
  'rotation_window_days',
  'max_pause_days',
  'impossible_travel_kmh',
  'nearby_radius_m',
  'photo_reuse_window_days',
  'photo_hash_max_distance',
  'national_at_risk_working_days',
  'capture_token_ttl_minutes',
  'short_visit_minutes',
];
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

/** Story 6.1 / 6.6. Admin edits; RdP reads. */
export function ConfigPage() {
  const { user } = useAuth();
  const admin = isAdmin(user?.role);
  const [rev, setRev] = useState(0); // bumps after a save so the audit history refreshes
  const saved = () => setRev((n) => n + 1);
  return (
    <div>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div className="min-w-0">
          <h1 className="mb-1">{t('config.title')}</h1>
          {!admin && <p className="text-secondary mb-0">{t('config.readOnly')}</p>}
        </div>
      </div>
      <Thresholds editable={admin} onSaved={saved} />
      <Programme editable={admin} onSaved={saved} />
      {admin && <History rev={rev} />}
    </div>
  );
}

function Thresholds({ editable, onSaved }: { editable: boolean; onSaved: () => void }) {
  const res = useApi<Threshold[]>('/config/thresholds/');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (res.data) setDraft(Object.fromEntries(res.data.map((th) => [th.role, String(th.days)])));
  }, [res.data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    const body: { role: Role; days: number }[] = [];
    for (const th of res.data ?? []) {
      const n = Number(draft[th.role]);
      if (!Number.isInteger(n) || n < 1) {
        setError(t('config.error.days'));
        return;
      }
      if (n !== th.days) body.push({ role: th.role, days: n });
    }
    setBusy(true);
    try {
      const fresh = await api.put<Threshold[]>('/config/thresholds/', body);
      res.setData(fresh);
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card mb-4" aria-labelledby="th-title">
      <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
        <h2 id="th-title" className="h5 mb-0">
          {t('config.thresholds')}
        </h2>
        <Pill tone="warn" icon="alertCircle">
          {t('config.thresholdsBadge')}
        </Pill>
      </div>
      <div className="card-body">
      <Notice tone="warn">{t('config.thresholdsNote')}</Notice>
      {res.loading && !res.data && <Loading />}
      {res.error != null && <ErrorBox error={res.error} onRetry={res.reload} />}
      {res.data && (
        <form onSubmit={(e) => void save(e)} noValidate>
          <div className="table-responsive mb-3">
            <table className="table table-hover align-middle mb-0">
              <caption className="visually-hidden">{t('config.thresholds')}</caption>
              <thead>
                <tr>
                  <th scope="col" className="text-secondary small text-uppercase">{t('config.col.role')}</th>
                  <th scope="col" className="text-secondary small text-uppercase">{t('config.col.days')}</th>
                  <th scope="col" className="text-secondary small text-uppercase text-end">{t('config.col.launch')}</th>
                  <th scope="col" className="text-secondary small text-uppercase">{t('config.col.updated')}</th>
                </tr>
              </thead>
              <tbody>
                {res.data.map((th) => (
                  <tr key={th.role}>
                    <th scope="row">
                      <span className="d-block fw-semibold">{t(`roleLong.${th.role}`)}</span>
                      <span className="d-block text-secondary small fw-normal">{t(`role.${th.role}`)}</span>
                    </th>
                    <td>
                      {editable ? (
                        <input
                          className="form-control input-days"
                          type="number"
                          min={1}
                          step={1}
                          inputMode="numeric"
                          aria-label={`${t('config.col.days')} — ${t(`roleLong.${th.role}`)}`}
                          value={draft[th.role] ?? ''}
                          onChange={(e) => setDraft({ ...draft, [th.role]: e.target.value })}
                        />
                      ) : (
                        <span className="fw-semibold">{th.days}</span>
                      )}
                    </td>
                    <td className="text-secondary text-end">{th.launch_value}</td>
                    <td className="text-secondary small">
                      {th.updated_by
                        ? t('config.updatedBy', { name: th.updated_by, date: formatDateTime(th.updated_at) })
                        : t('config.neverUpdated')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {error && (
            <p className="text-danger small" role="alert">
              {error}
            </p>
          )}
          {saved && <Notice tone="good">{t('config.saved')}</Notice>}
          {editable && (
            <div className="d-flex justify-content-end">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('config.saving') : t('config.saveThresholds')}
              </button>
            </div>
          )}
        </form>
      )}
      </div>
    </section>
  );
}

function Programme({ editable, onSaved }: { editable: boolean; onSaved: () => void }) {
  const res = useApi<ProgrammeConfig>('/config/programme/');
  const [draft, setDraft] = useState<ProgrammeConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (res.data) setDraft(res.data);
  }, [res.data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !res.data) return;
    const changes: Partial<Record<keyof ProgrammeConfig, unknown>> = {};
    (Object.keys(draft) as (keyof ProgrammeConfig)[]).forEach((k) => {
      if (k === 'updated_by' || k === 'updated_at') return;
      if (JSON.stringify(draft[k]) !== JSON.stringify(res.data![k])) changes[k] = draft[k];
    });
    setError('');
    setSaved(false);
    if (Object.keys(changes).length === 0) {
      setSaved(true);
      return;
    }
    setBusy(true);
    try {
      const fresh = await api.put<ProgrammeConfig>('/config/programme/', changes);
      res.setData(fresh);
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = <K extends keyof ProgrammeConfig>(k: K, v: ProgrammeConfig[K]) => draft && setDraft({ ...draft, [k]: v });
  const label = (k: keyof ProgrammeConfig) => t(`config.field.${k}` as MessageKey);

  return (
    <section className="card mb-4" aria-labelledby="prog-title">
      <div className="card-header bg-white">
        <h2 id="prog-title" className="h5 mb-0">
          {t('config.programme')}
        </h2>
      </div>
      <div className="card-body">
      {res.loading && !res.data && <Loading />}
      {res.error != null && <ErrorBox error={res.error} onRetry={res.reload} />}
      {draft && (
        <form onSubmit={(e) => void save(e)} noValidate>
          <fieldset disabled={!editable}>
            <div className="mb-3">
              <label htmlFor="cfg-timezone" className="form-label fw-semibold">
                {label('timezone')}
              </label>
              <input id="cfg-timezone" type="text" className="form-control mb-2" value={draft.timezone} onChange={(e) => set('timezone', e.target.value)} aria-describedby="tz-warning" />
              <div id="tz-warning">
                <Notice tone="warn">{t('config.tzWarning')}</Notice>
              </div>
            </div>
            <fieldset className="mb-3">
              <legend className="form-label fw-semibold fs-6 mb-2">{label('working_days')}</legend>
              <div>
                {WEEKDAYS.map((d) => (
                  <div key={d} className="form-check form-check-inline">
                    <input
                      id={`cfg-day-${d}`}
                      className="form-check-input"
                      type="checkbox"
                      checked={draft.working_days.includes(d)}
                      onChange={(e) =>
                        set(
                          'working_days',
                          e.target.checked ? [...draft.working_days, d].sort() : draft.working_days.filter((x) => x !== d),
                        )
                      }
                    />
                    <label htmlFor={`cfg-day-${d}`} className="form-check-label">
                      {t(`weekday.${d}` as MessageKey)}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="row g-3">
              <div className="col-12 col-md-6 col-xl-4">
                <label htmlFor="cfg-auto_close_time" className="form-label fw-semibold">
                  {label('auto_close_time')}
                </label>
                <input
                  id="cfg-auto_close_time"
                  className="form-control"
                  type="time"
                  value={draft.auto_close_time.slice(0, 5)}
                  onChange={(e) => set('auto_close_time', e.target.value)}
                />
              </div>
              <div className="col-12 col-md-6 col-xl-4">
                <label htmlFor="cfg-warning_weekday" className="form-label fw-semibold">
                  {label('warning_weekday')}
                </label>
                <select id="cfg-warning_weekday" className="form-select" value={draft.warning_weekday} onChange={(e) => set('warning_weekday', Number(e.target.value))}>
                  {WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {t(`weekday.${d}` as MessageKey)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-6 col-xl-4">
                <label htmlFor="cfg-warning_time" className="form-label fw-semibold">
                  {label('warning_time')}
                </label>
                <input id="cfg-warning_time" className="form-control" type="time" value={draft.warning_time.slice(0, 5)} onChange={(e) => set('warning_time', e.target.value)} />
              </div>
              {NUMERIC_FIELDS.map((k) => (
                <div className="col-12 col-md-6 col-xl-4 d-flex flex-column" key={k}>
                  <label htmlFor={`cfg-${k}`} className="form-label fw-semibold">
                    {label(k)}
                  </label>
                  <input
                    id={`cfg-${k}`}
                    className="form-control mt-auto"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={Number.isNaN(draft[k]) ? '' : draft[k]}
                    onChange={(e) => set(k, e.target.value === '' ? Number.NaN : Number(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </fieldset>
          {draft.updated_by && (
            <p className="text-secondary small mt-3">{t('config.lastUpdate', { name: draft.updated_by, date: formatDateTime(draft.updated_at) })}</p>
          )}
          {error && (
            <p className="text-danger small" role="alert">
              {error}
            </p>
          )}
          {saved && <Notice tone="good">{t('config.saved')}</Notice>}
          {editable && (
            <div className="d-flex justify-content-end mt-3">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('config.saving') : t('config.saveProgramme')}
              </button>
            </div>
          )}
        </form>
      )}
      </div>
    </section>
  );
}

function History({ rev }: { rev: number }) {
  const res = useApi<ConfigChange[]>('/config/history/');
  const { reload } = res;
  useEffect(() => {
    if (rev > 0) reload();
  }, [rev, reload]);
  return (
    <section className="card mb-4" aria-labelledby="hist-title">
      <div className="card-header bg-white">
        <h2 id="hist-title" className="h5 mb-0">
          {t('config.history')}
        </h2>
      </div>
      {((res.loading && !res.data) || res.error != null || (res.data && res.data.length === 0)) && (
        <div className="card-body">
          {res.loading && !res.data && <Loading />}
          {res.error != null && <ErrorBox error={res.error} onRetry={res.reload} />}
          {res.data && res.data.length === 0 && <Empty>{t('config.historyEmpty')}</Empty>}
        </div>
      )}
      {res.data && res.data.length > 0 && (
        <div className="card-body p-0 table-responsive">
          <table className="table table-hover align-middle mb-0">
            <caption className="visually-hidden">{t('config.history')}</caption>
            <thead>
              <tr>
                <th scope="col" className="text-secondary small text-uppercase">{t('config.col.key')}</th>
                <th scope="col" className="text-secondary small text-uppercase">{t('config.col.old')}</th>
                <th scope="col" className="text-secondary small text-uppercase">{t('config.col.new')}</th>
                <th scope="col" className="text-secondary small text-uppercase">{t('config.col.by')}</th>
                <th scope="col" className="text-secondary small text-uppercase">{t('config.col.at')}</th>
              </tr>
            </thead>
            <tbody>
              {res.data.map((c, i) => (
                <tr key={i}>
                  <th scope="row" className="font-monospace small">
                    {c.key}
                  </th>
                  <td className="font-monospace small">{c.old_value}</td>
                  <td className="font-monospace small">{c.new_value}</td>
                  <td>{c.changed_by ?? t('app.none')}</td>
                  <td className="text-nowrap">{formatDateTime(c.changed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
