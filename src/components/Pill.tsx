import { Icon, type IconName } from './Icon';

export type Tone = 'good' | 'warn' | 'bad' | 'neutral' | 'info';

/** Status is never carried by colour alone: every badge = colour + icon + word. */
export function Pill({ tone, icon, children }: { tone: Tone; icon: IconName; children: React.ReactNode }) {
  return (
    <span className={`status-badge st-${tone}`}>
      <Icon name={icon} size={14} />
      <span>{children}</span>
    </span>
  );
}
