# Suivi Terrain — supervision dashboard (React + Vite + TypeScript)

For SCs (their team), the departmental level (regional specialist: their département, may decide
reviews and confirm positions when the SC is absent, BR-10 amended Dec 2026), the national
specialist (everything, read-only), the RdP (everything) and admins. Role helpers live in
`auth/AuthContext.tsx` (`seesSeveralTeams`, `canDecide`, `canConfirmPositions`, `canPause`).
Phone flags (`device_changed`, `device_shared`) are information only. Live at https://suivi-terrain-web.vercel.app.
Backend: the field monitoring API in e3MIS (`e3tools/e3MIS`, `fieldmonitoring/`), demo at https://e3mis-demo.vercel.app. The spec pack is in the local workspace (`../spec/`); screens
follow `../spec/docs/05-ux-flows.md` and the reference images in `../spec/reference/`.

## Hard rules

- **DEC-6: the tool warns, it does not enforce.** No acknowledge button, no action column, no
  escalation or "handled" state on the weekly warning. Do not add them.
- **Status is never colour alone:** every pill has an icon and a word (`components/Pill.tsx`).
- Paused people stay visible (recessive), never hidden.
- Every string goes through `t()`; `src/i18n/fr.ts` is the source and `en.ts` is typed
  `Record<MessageKey, string>`, so a missing key fails the build.

## Styling: AdminLTE 4 (Bootstrap 5)

Since 2026-10-16 the UI uses **AdminLTE 4** on **Bootstrap 5.3**, compiled with Sass
(`src/styles/theme.scss`: the Suivi Terrain colours and fonts as Bootstrap variables, then
`admin-lte/src/scss/adminlte`, plus Bootstrap Icons). `Layout.tsx` is the AdminLTE shell
(`app-wrapper`, `app-header`, dark `app-sidebar` with `nav-icon bi-*` from `nav.ts`); the sidebar
state is body classes (`sidebar-collapse` desktop, `sidebar-open` phone) set from React, AdminLTE's
JS is not loaded. `StatTile` is an AdminLTE info-box. Write markup with stock Bootstrap classes
(cards, tables in `.table-responsive`, `form-control`, `btn`, `row g-3`, utilities). App-specific
bits: `src/styles/_app.scss` (status badges `.status-badge st-<tone>` via `Pill`, stat tiles,
native `<dialog>` modal/drawer, map pin) and small per-area partials (`_pages-*.scss`). Long text
must wrap inside cards (`min-w-0` on flex children); tables scroll sideways instead of wrapping.

## Map

| Page | File | Route |
|---|---|---|
| Team presence + review rail | `pages/SupervisionPage.tsx` | `/supervision` |
| Person profile, worksites, history | `pages/PersonPage.tsx` | `/equipe/:userId` |
| Worksite detail, map, history | `pages/WorksitePage.tsx` | `/chantiers/:worksiteId` |
| Weekly warning | `pages/WarningPage.tsx` | `/alerte` |
| Review, high risk, coordinates, config, baseline | `pages/*` | see `App.tsx`, `nav.ts` |

Coordinates (`/coordonnees`) is open to SCs too since 2026-10-07: the server limits them to sites in
their commune or created by their team (sub-project forms put new sites there). It also lists the
active sites with nothing captured yet (`without_capture`). Supervision has a "Positions à
confirmer" tile (`stats.pending_positions`) and the weekly warning an "activity" block (check-ins,
new sites, pending positions; information only). The visit drawer
lists the forms saved during the visit (`Visit.forms`); review reasons include `time_unproven`
and `form_missing` (`lib/visit.ts`).

Shared: `api/client.ts` (JWT in sessionStorage, one refresh on 401), `api/types.ts`,
`components/VisitHistory.tsx`, `VisitDrawer.tsx` (full visit + resolve), `AuthImage.tsx` (photos are
fetched with the auth header, never public URLs), `SiteMap.tsx` (Leaflet, lazy-loaded).

## Commands and deploy

```bash
npm run dev          # :5173, proxies /api to localhost:8000 (VITE_API_PROXY_TARGET to change)
npm run build        # tsc + vite build; must pass
vercel deploy --prod # vercel.json rewrites /api/* to the backend, everything else to index.html
```

## Gotchas

- Leaflet: compute bounds with `L.latLng(...).toBounds(m)`; `circle.getBounds()` before the map
  has a view crashes and blanks the whole page. Default marker images break under Vite, so the pin
  is a CSS `divIcon`.
- Keep Leaflet lazy (`React.lazy`) so the main bundle stays under Vite's size warning.
- Signing in on the deployed site is for the user; agents only enter test passwords on localhost.

End commit messages with the `Co-Authored-By` line the session provides.
