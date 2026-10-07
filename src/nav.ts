import type { Role } from './api/types';
import type { MessageKey } from './i18n';

export interface NavItem {
  path: string;
  label: MessageKey;
  roles: Role[];
}

// Role-based navigation. The backend enforces the same permissions.
export const NAV: NavItem[] = [
  { path: '/supervision', label: 'nav.supervision', roles: ['sc', 'rdp', 'admin'] },
  { path: '/alerte', label: 'nav.warning', roles: ['sc', 'rdp', 'admin'] },
  { path: '/revue', label: 'nav.review', roles: ['rdp', 'admin'] },
  { path: '/risque-eleve', label: 'nav.highRisk', roles: ['rdp', 'admin'] },
  { path: '/coordonnees', label: 'nav.coordinates', roles: ['sc', 'admin'] },
  { path: '/configuration', label: 'nav.config', roles: ['rdp', 'admin'] },
  { path: '/reference', label: 'nav.baseline', roles: ['rdp', 'admin'] },
];

export const navFor = (role: Role) => NAV.filter((n) => n.roles.includes(role));
