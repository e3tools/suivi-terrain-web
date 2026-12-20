import type { Role } from './api/types';
import type { MessageKey } from './i18n';

export interface NavItem {
  path: string;
  label: MessageKey;
  roles: Role[];
  /** Bootstrap Icons name for the sidebar. */
  icon: string;
}

// Role-based navigation. The backend enforces the same permissions.
export const NAV: NavItem[] = [
  { path: '/supervision', label: 'nav.supervision', roles: ['sc', 'regional_specialist', 'national_specialist', 'rdp', 'admin'], icon: 'people' },
  { path: '/alerte', label: 'nav.warning', roles: ['sc', 'regional_specialist', 'national_specialist', 'rdp', 'admin'], icon: 'bell' },
  { path: '/revue', label: 'nav.review', roles: ['regional_specialist', 'national_specialist', 'rdp', 'admin'], icon: 'clipboard-check' },
  { path: '/risque-eleve', label: 'nav.highRisk', roles: ['rdp', 'admin'], icon: 'exclamation-octagon' },
  { path: '/coordonnees', label: 'nav.coordinates', roles: ['sc', 'regional_specialist', 'admin'], icon: 'geo-alt' },
  { path: '/configuration', label: 'nav.config', roles: ['rdp', 'admin'], icon: 'sliders' },
  { path: '/reference', label: 'nav.baseline', roles: ['rdp', 'admin'], icon: 'graph-up' },
];

export const navFor = (role: Role) => NAV.filter((n) => n.roles.includes(role));
