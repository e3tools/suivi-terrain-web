# Suivi Terrain — web dashboard

Supervision dashboard for the Worksite Visit Verification system (React + Vite + TypeScript,
AdminLTE 4 on Bootstrap 5). It talks to the field monitoring API in e3MIS (`../e3MIS`,
`fieldmonitoring/`, `/api/v1/`). The UI ships in French.

## Run (development)

```sh
# 1. Backend (from the FieldMonitoring folder; PostGIS: cd e3MIS && docker compose up -d db)
e3MIS/.venv/bin/python e3MIS/manage.py runserver 8000

# 2. Dashboard
cd web
npm install
npm run dev          # http://localhost:5173 — /api is proxied to http://localhost:8000
```

Sign in with an SC, RdP or admin account. Field roles (FT, FC, specialists) are shown a message
pointing them to the mobile app.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 5173 with the `/api` proxy |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |

## Environment

Copy `.env.example` to `.env.local` if you need to change anything.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE` | *(empty)* | Origin of the API as seen by the browser. Empty = same origin (dev proxy or a reverse proxy in production). |
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | Where the dev server proxies `/api`. Dev only. |

## Auth

JWT from `POST /api/v1/auth/token/`. Access and refresh tokens are kept in `sessionStorage`
(they end with the browser session). On a 401 the client refreshes once
(`/auth/token/refresh/`, refresh tokens rotate) and retries; if that fails the user is sent back to
the sign-in screen. Sign-out blacklists the refresh token (`/auth/logout/`).

Photos and CSV exports are fetched with the `Authorization` header and handed to the browser as
blob URLs — they are never public.

## Screens (role-based)

| Route | Screen | Roles |
|---|---|---|
| `/supervision` | Présence terrain — team table, stat tiles (incl. positions to confirm), pause dialog, review rail (SC) | SC, RdP, admin (`?supervisor=<id>` picks an SC's team) |
| `/alerte` | Weekly warning — summary tiles, ranked table, week's field activity, week selector, export, regenerate (RdP/admin) | SC (own team), RdP, admin |
| `/revue` | Unverified-visit review queue (full page) | RdP, admin |
| `/risque-eleve` | High-risk flag approvals + history | RdP, admin |
| `/coordonnees` | Pending worksite positions to confirm or reject; sites with nothing captured yet | SC (own commune / team), admin |
| `/configuration` | Thresholds (baseline placeholders), programme settings, audit history | admin (edit), RdP (read-only) |
| `/reference` | Baseline histogram of days since last verified visit + CSV export | RdP, admin |

Settled product decisions the UI must keep (see `../spec/docs/02-decisions.md`, `../CLAUDE.md`):

- **DEC-6:** the weekly warning is information only — no acknowledge button, no action column, no
  escalation state.
- A failed check is never automatically a missed visit; it goes to a human in the review queue.
  Mock-location cases open a case drawer and need a note.
- Paused people are visually recessive but always present and counted.
- Status is never carried by colour alone: every pill has an icon and a word.

## Structure

```
src/
  main.tsx            entry: fonts (@fontsource, offline), providers, router
  App.tsx             routes + role guards
  nav.ts              role-based navigation
  styles/             theme.scss (AdminLTE 4 + Bootstrap 5 with the project tokens), _app.scss,
                      _pages-*.scss (see CLAUDE.md "Styling")
  i18n/               fr.ts (default) + en.ts dictionaries, t()/tn(), fr-FR date/number formatting
  api/                client.ts (fetch, JWT, refresh, blob/CSV download), types.ts (API shapes)
  auth/               AuthContext (session, /auth/me/, programme timezone)
  lib/                useApi hook, error messages, visit text helpers
  components/         Layout (AdminLTE sidebar + header), Pill, StatTile (info-box), Modal (native <dialog>), ReviewQueue,
                      VisitDrawer, PauseDialog, AuthImage, state views
  pages/              one file per screen
```

### i18n

Every user-facing string lives in `src/i18n/fr.ts` (and `en.ts`, typed to cover every key).
Use `t('key', { param })`; plurals use `tn('base', count)` with `base_one` / `base_other` keys.
Dates and numbers are formatted with `Intl` in `fr-FR`; timestamps are shown in the programme
timezone from `/config/programme/`, never UTC or the browser's zone. The FR/EN switch in the top bar
is for review; French is the default.

## Deployment (Vercel)

Live at https://suivi-terrain-web.vercel.app. `vercel.json` proxies `/api/*` to the backend
(https://e3mis-demo.vercel.app), so the browser stays same-origin and the backend needs
no CORS entry; every other path serves `index.html` for client-side routing. Deploy with
`vercel deploy --prod` from this folder.
