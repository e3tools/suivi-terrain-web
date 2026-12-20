import { Navigate, Route, Routes } from 'react-router-dom';
import type { Role } from './api/types';
import { FIELD_ROLES, useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { Loading } from './components/States';
import { navFor } from './nav';
import { BaselinePage } from './pages/BaselinePage';
import { ConfigPage } from './pages/ConfigPage';
import { CoordinatesPage } from './pages/CoordinatesPage';
import { FieldRolePage } from './pages/FieldRolePage';
import { HighRiskPage } from './pages/HighRiskPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PersonPage } from './pages/PersonPage';
import { ReviewPage } from './pages/ReviewPage';
import { SupervisionPage } from './pages/SupervisionPage';
import { WarningPage } from './pages/WarningPage';
import { WorksitePage } from './pages/WorksitePage';

const WIDE: Role[] = ['sc', 'regional_specialist', 'national_specialist', 'rdp', 'admin'];

function Guard({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <LoginPage />;
  if (FIELD_ROLES.includes(user.role)) return <FieldRolePage />;
  const home = navFor(user.role)[0]?.path ?? '/supervision';

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to={home} replace />} />
        <Route path="supervision" element={<Guard roles={WIDE}><SupervisionPage /></Guard>} />
        <Route path="equipe/:userId" element={<Guard roles={WIDE}><PersonPage /></Guard>} />
        <Route path="chantiers/:worksiteId" element={<Guard roles={WIDE}><WorksitePage /></Guard>} />
        <Route path="alerte" element={<Guard roles={WIDE}><WarningPage /></Guard>} />
        <Route path="revue" element={<Guard roles={['regional_specialist', 'national_specialist', 'rdp', 'admin']}><ReviewPage /></Guard>} />
        <Route path="risque-eleve" element={<Guard roles={['rdp', 'admin']}><HighRiskPage /></Guard>} />
        <Route path="coordonnees" element={<Guard roles={['sc', 'regional_specialist', 'admin']}><CoordinatesPage /></Guard>} />
        <Route path="configuration" element={<Guard roles={['rdp', 'admin']}><ConfigPage /></Guard>} />
        <Route path="reference" element={<Guard roles={['rdp', 'admin']}><BaselinePage /></Guard>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
