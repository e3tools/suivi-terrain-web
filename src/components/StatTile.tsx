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
    <div className={`stat stat-${tone}`}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      <p className="stat-sub">{sub}</p>
    </div>
  );
}
