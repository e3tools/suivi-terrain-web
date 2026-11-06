import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  // Dev: the Django API runs on :8000; proxy /api so the browser stays same-origin.
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8000';
  return {
    // Production on the government server serves the dashboard under /supervision/ next to the MIS
    // (VITE_BASE_PATH=/supervision/, see DEPLOY_SERVER.md). Vercel builds keep the root.
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    css: {
      // Bootstrap 5.3 still uses Sass @import; its own deprecation warnings are not ours to fix.
      preprocessorOptions: {
        scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls'] },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': { target: apiTarget, changeOrigin: true } },
    },
  };
});
