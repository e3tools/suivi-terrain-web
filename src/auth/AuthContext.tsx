import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, login as apiLogin, logout as apiLogout, setOnAuthLost, tokens } from '../api/client';
import type { Me, ProgrammeConfig, Role } from '../api/types';
import { setProgrammeTimeZone } from '../i18n';

interface AuthValue {
  user: Me | null;
  ready: boolean;
  expired: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

async function loadSession(): Promise<Me> {
  const me = await api.get<Me>('/auth/me/');
  // Timestamps are displayed in the programme timezone (never UTC, never the browser's zone).
  try {
    const cfg = await api.get<ProgrammeConfig>('/config/programme/');
    setProgrammeTimeZone(cfg.timezone);
  } catch {
    setProgrammeTimeZone(undefined);
  }
  return me;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    setOnAuthLost(() => {
      setUser(null);
      setExpired(true);
    });
    if (!tokens.access) {
      setReady(true);
      return () => setOnAuthLost(null);
    }
    loadSession()
      .then(setUser)
      .catch(() => tokens.clear())
      .finally(() => setReady(true));
    return () => setOnAuthLost(null);
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    await apiLogin(username, password);
    const me = await loadSession();
    setExpired(false);
    setUser(me);
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, expired, signIn, signOut }), [user, ready, expired, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}

// Role capabilities for the dashboard. The backend enforces the same rules; this only shapes the UI.
export const SUPERVISORS: Role[] = ['sc', 'rdp', 'admin'];
export const FIELD_ROLES: Role[] = ['ft', 'fc'];
/**
 * Departmental (regional specialist) and national teams read supervision since Dec 2026: the
 * server limits the regional specialist to their département; the national level sees everything.
 */
export const isSpecialist = (r: Role | undefined) => r === 'regional_specialist' || r === 'national_specialist';
/** Several SC teams on one screen. */
export const seesSeveralTeams = (r: Role | undefined) => isRdpOrAdmin(r) || isSpecialist(r);
/** BR-10 (amended): the national level reads only; the server decides case by case for the others. */
export const canDecide = (r: Role | undefined) => !!r && r !== 'national_specialist';
/** Positions: the SC of the commune, the departmental level in its département, or an admin. */
export const canConfirmPositions = (r: Role | undefined) => r === 'sc' || r === 'regional_specialist' || r === 'admin';
/** Pauses stay with the SC, the RdP and the admin. */
export const canPause = (r: Role | undefined) => r === 'sc' || isRdpOrAdmin(r);
export const isRdpOrAdmin = (r: Role | undefined) => r === 'rdp' || r === 'admin';
export const isAdmin = (r: Role | undefined) => r === 'admin';
