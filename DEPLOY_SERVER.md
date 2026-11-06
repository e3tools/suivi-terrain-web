# Production dashboard on the government server

For the PIU team (Florentin). The supervision dashboard is served by the MIS server's nginx at
**https://mis.coso.gouv.bj/supervision/**. It is a static site: no new container, no database, no
new domain. Its API calls go to `/api/…` on the same address, so there is nothing to configure for
CORS or cookies.

## 1. Build (on any machine with Node 20+)

```bash
git clone git@github.com:leonardogutierrezh/suivi-terrain-web.git
cd suivi-terrain-web
npm ci
VITE_BASE_PATH=/supervision/ npm run build
```

Do not set `VITE_ENVIRONMENT` (that is for the demo: it adds the orange DÉMO band).
The result is the `dist/` folder: `index.html` and `assets/`.

## 2. Copy to the VM

Next to `docker-compose.yaml` (the folder that holds `data/nginx/`):

```bash
rm -rf data/supervision && mkdir -p data/supervision
# copy the content of dist/ into data/supervision/ (scp, rsync…)
```

## 3. nginx

In `deploy/docker-compose.yaml`, service `nginx`, add one volume:

```yaml
      - ./data/supervision:/var/www/supervision:ro
```

In `data/nginx/nginx.conf`, inside the `server { … }` block, before `location / {`:

```nginx
    # Supervision dashboard (static, React). Unknown paths fall back to index.html.
    location = /supervision {
        return 301 /supervision/;
    }
    location /supervision/ {
        root /var/www;
        try_files $uri /supervision/index.html;
    }
    # Built files have a hash in their name: cache them; never cache index.html.
    location /supervision/assets/ {
        root /var/www;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
```

Then:

```bash
docker compose up -d nginx
docker compose exec nginx nginx -t && docker compose exec nginx nginx -s reload
```

## 4. Check

- https://mis.coso.gouv.bj/supervision/ shows the sign-in page ("Tableau de bord de supervision").
- Sign in with an SC account (email + password). An SC sees their team, the review queue and the
  "Coordonnées" page (positions to confirm).
- A refresh on any page (e.g. `/supervision/coordonnees`) still shows the dashboard.

## Updates

Repeat steps 1 and 2 with the new commit. nginx needs no change and no reload.

## Accounts

The dashboard is for SC, regional and national specialists, RdP and admins. Create them on the MIS
field-agents page (role + administrative unit). Field agents (FT, FC) use the app, not the dashboard.
