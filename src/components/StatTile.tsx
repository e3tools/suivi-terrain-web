export function StatTile({
  tone,
  label,
  value,
  sub,
}: {
  tone: 'bad' | 'warn' | 'good' | 'neutral';
  label: string;
  value: React.ReactNode;
  sub: React.ReactNode;
}) {
  return (
    <div className={`card stat-tile st-${tone} h-100`}>
      <div className="card-body">
        <p className="text-secondary small fw-semibold text-uppercase mb-1">{label}</p>
        <p className="stat-value mb-1">{value}</p>
        <p className="text-secondary small mb-0">{sub}</p>
      </div>
    </div>
  );
}
