// Small inline icons. Decorative by default (aria-hidden); the adjacent word carries the meaning.
const paths: Record<string, string> = {
  check: 'M4 12.5l5 5L20 6.5',
  alert: 'M12 3.5L2.5 20h19L12 3.5zM12 10v4.5M12 17.5v.01',
  alertCircle: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7.5v5.5M12 16.5v.01',
  pause: 'M9 5v14M15 5v14',
  arrowUp: 'M12 20V5M5.5 11.5L12 5l6.5 6.5',
  arrowDown: 'M12 4v15M5.5 12.5L12 19l6.5-6.5',
  dash: 'M5 12h14',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.5v.01',
  close: 'M6 6l12 12M18 6L6 18',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14',
  refresh: 'M20 11a8 8 0 10-2.3 6.1M20 4.5V11h-6.5',
  star: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z',
  x: 'M7 7l10 10M17 7L7 17',
  pin: 'M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 16, label }: { name: IconName; size?: number; label?: string }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
