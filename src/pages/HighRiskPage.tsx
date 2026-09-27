import { useState } from 'react';
import { api } from '../api/client';
import type { HighRiskChange } from '../api/types';
import { Pill } from '../components/Pill';
import { Empty, ErrorBox, Loading, Notice } from '../components/States';
import { formatDate, formatDateTime, t } from '../i18n';
import { errorMessage } from '../lib/errors';
import { useApi } from '../lib/useApi';

/** DEC-5 / BR-15: high-risk changes take effect only once the RdP approves; setter ≠ approver. */
export function HighRiskPage() {
  const pending = useApi<HighRiskChange[]>('/high-risk/?status=pending');
  const history = useApi<HighRiskChange[]>('/high-risk/');
  const decided = (history.data ?? []).filter((c) => c.status !== 'pending');

  const onDecided = () => {
    pending.reload();
    history.reload();
  };

  return (
    <div className="page-inner">
      <div className="page-head">
        <div>
          <h1>{t('highRisk.title')}</h1>
          <p className="page-sub">{t('highRisk.subtitle')}</p>
        </div>
      </div>

      <section className="section" aria-labelledby="hr-pending">
        <h2 id="hr-pending">{t('highRisk.pending')}</h2>
        {pending.loading && !pending.data && <Loading />}
        {pending.error != null && <ErrorBox error={pending.error} onRetry={pending.reload} />}
        {pending.data && pending.data.length === 0 && <Empty>{t('highRisk.emptyPending')}</Empty>}
        <ul className="cards-grid">
          {pending.data?.map((c) => (
            <li key={c.id}>
              <PendingCard change={c} onDecided={onDecided} />
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="hr-history">
        <h2 id="hr-history">{t('highRisk.history')}</h2>
        {history.loading && !history.data && <Loading />}
        {history.error != null && <ErrorBox error={history.error} onRetry={history.reload} />}
        {history.data && decided.length === 0 && <Empty>{t('highRisk.emptyHistory')}</Empty>}
        {decided.length > 0 && (
          <div className="card card-table">
            <div className="table-wrap">
              <table className="table">
                <caption className="visually-hidden">{t('highRisk.history')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('highRisk.col.worksite')}</th>
                    <th scope="col">{t('highRisk.col.change')}</th>
                    <th scope="col">{t('highRisk.col.reason')}</th>
                    <th scope="col">{t('highRisk.col.proposed')}</th>
                    <th scope="col">{t('highRisk.col.decision')}</th>
                    <th scope="col">{t('highRisk.col.reviewDue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {decided.map((c) => (
                    <tr key={c.id}>
                      <th scope="row">
                        <span className="person">{c.worksite.name}</span>
                        <span className="person-role">
                          {c.worksite.village.name} · {c.worksite.commune}
                        </span>
                      </th>
                      <td>{c.to_value ? t('highRisk.toTrue') : t('highRisk.toFalse')}</td>
                      <td className="reason-cell">{c.reason}</td>
                      <td className="muted">{t('highRisk.proposedBy', { name: c.proposed_by, date: formatDateTime(c.proposed_at) })}</td>
                      <td>
                        <StatusPill status={c.status} />
                        {c.approved_by && (
                          <span className="muted block">
                            {t('highRisk.decidedBy', { name: c.approved_by, date: formatDateTime(c.decided_at) })}
                          </span>
                        )}
                      </td>
                      <td className="nowrap">{c.review_due_on ? formatDate(c.review_due_on, 'long') : t('app.none')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function StatusPill({ status }: { status: HighRiskChange['status'] }) {
  if (status === 'confirmed')
    return (
      <Pill tone="good" icon="check">
        {t('highRisk.status.confirmed')}
      </Pill>
    );
  if (status === 'rejected')
    return (
      <Pill tone="neutral" icon="x">
        {t('highRisk.status.rejected')}
      </Pill>
    );
  return (
    <Pill tone="warn" icon="alertCircle">
      {t('highRisk.status.pending')}
    </Pill>
  );
}

function PendingCard({ change: c, onDecided }: { change: HighRiskChange; onDecided: () => void }) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState('');
  const decide = async (decision: 'approve' | 'reject') => {
    setBusy(decision);
    setError('');
    try {
      await api.post(`/high-risk/${c.id}/${decision}/`);
      onDecided();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  };
  return (
    <article className="card hr-card">
      <h3>{c.worksite.name}</h3>
      <p className="muted">
        {t('highRisk.worksite', { name: c.worksite.code || c.worksite.name, village: c.worksite.village.name, commune: c.worksite.commune })}
      </p>
      <p>
        <Pill tone={c.to_value ? 'bad' : 'good'} icon={c.to_value ? 'alert' : 'check'}>
          {c.to_value ? t('highRisk.toTrue') : t('highRisk.toFalse')}
        </Pill>
      </p>
      <p className="hr-reason-label">{t('highRisk.reason')}</p>
      <blockquote className="hr-reason">{c.reason}</blockquote>
      <p className="muted">{t('highRisk.proposedBy', { name: c.proposed_by, date: formatDateTime(c.proposed_at) })}</p>
      {c.review_due_on && <p className="muted">{t('highRisk.reviewDue', { date: formatDate(c.review_due_on, 'long') })}</p>}
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="review-actions">
        <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void decide('approve')}>
          {busy === 'approve' ? t('highRisk.working') : t('highRisk.approve')}
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy !== null} onClick={() => void decide('reject')}>
          {busy === 'reject' ? t('highRisk.working') : t('highRisk.reject')}
        </button>
      </div>
    </article>
  );
}
