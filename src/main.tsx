import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import './styles/theme.scss';
import { App } from './App';
import { AuthProvider } from './auth/AuthContext';
import { EnvironmentBand } from './components/EnvironmentBand';
import { I18nProvider, useI18n } from './i18n';

function LangSync() {
  const { locale } = useI18n();
  document.documentElement.lang = locale;
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <LangSync />
      <EnvironmentBand />
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  </StrictMode>,
);
