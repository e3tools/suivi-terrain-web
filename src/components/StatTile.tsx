const ICONS = { bad: 'exclamation-triangle', warn: 'hourglass-split', good: 'check-circle', neutral: 'dash-circle' };

/** A key number, as an AdminLTE info-box: tone colour + icon + label (status is never colour alone). */
export function StatTile({
  tone,
  label,
  value,
  sub,
  icon,
}: {
  tone: 'bad' | 'warn' | 'good' | 'neutral';
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  /** A Bootstrap Icons name; defaults to one per tone. */
  icon?: string;
}) {
  return (
    <div className="info-box shadow-sm">
      <span className={`info-box-icon st-${tone}`} aria-hidden="true">
        <i className={`bi bi-${icon ?? ICONS[tone]}`} />
      </span>
      <div className="info-box-content min-w-0">
        <span className="info-box-text">{label}</span>
        <span className="info-box-number">{value}</span>
        {sub && <div className="text-secondary small">{sub}</div>}
      </div>
    </div>
  );
}
