# Watch Alerts — Backend

Node 22 + TypeScript + Express + PostgreSQL. AI parsing via Google Gemini (configurable).

## Prerequisites
Docker + Docker Compose (Node is only needed for non-Docker runs).

## Environment (`backend/.env`, copy from `.env.example`)
| Var | Purpose |
|---|---|
| NODE_ENV | `production` enables Secure cookies |
| PORT | API port (3000) |
| POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB | DB container credentials |
| DATABASE_URL | Must match the three above (host `db`) |
| JWT_SECRET | Long random string (`openssl rand -hex 32`) |
| CLIENT_ORIGIN | Exact frontend origin for CORS |
| FREE_API_CALLS | Free calls per user before the warning (default 20) |
| AI_PROVIDER / AI_MODEL / AI_API_KEY | AI provider (`gemini`), model id, server-side key |
| EXTENSION_ORIGINS | Optional `chrome-extension://<id>` origins for CORS |
| CHECKER_ENABLED / CHECK_INTERVAL_MINUTES | Background price/stock checker (default on, 15 min) |
| AGENT_PROFILE_URL | Public URL of our UCP agent profile; empty = Ajax API only |

## Run locally
```
cp backend/.env.example backend/.env   # then edit values
docker compose up -d --build           # from the project root
docker compose exec api npm run seed   # demo accounts
curl localhost:3000/api/v1/health
```
The schema (`db/schema.sql`) is applied automatically on startup.

## Seed accounts
`john@john.com` / `123` (user), `admin@admin.com` / `111` (admin). Passwords stored as bcrypt (cost 12).

## Deploy (Cloudflare Tunnel)
Production runs at **https://watchalerts.fal.sh** (client) and **https://watchalerts-api.fal.sh** (API).
Both hostnames are one level under `fal.sh`, so Cloudflare's universal certificate covers them, and
they are the same site, so the `SameSite=Lax` session cookie is sent cross-origin.

1. Copy the project to the server (e.g. `/root/watchalerts`) and create `backend/.env` from
   `.env.example` with real secrets (`openssl rand -hex 32` for `JWT_SECRET`).
2. In the project root create `.env` with
   `COMPOSE_FILE=docker-compose.yml:deploy/docker-compose.tunnel.yml` (and `TUNNEL_NETWORK` if
   cloudflared's network isn't `network_default`).
3. `docker compose up -d --build` then `docker compose exec api node dist/seed.js`.
4. Add both hostnames to the tunnel ingress (see `deploy/docker-compose.tunnel.yml`), run
   `cloudflared tunnel route dns <tunnel> <hostname>` for each, and restart cloudflared.

## API documentation
Swagger UI is served by the API at **`/doc/`** (e.g. https://watchalerts-api.fal.sh/doc/), and the
raw OpenAPI 3 spec at `/doc/openapi.json`. The spec lives in `src/openapi.ts`.

## Endpoints (all under `/api/v1`)
| Method | Path | Notes |
|---|---|---|
| POST | /auth/register | not counted |
| POST | /auth/login | sets HttpOnly cookie; not counted |
| POST | /auth/token | bearer token for the extension; not counted |
| POST | /auth/logout | not counted |
| GET | /auth/me | |
| POST | /auth/change-password | revokes other sessions |
| GET | /me/usage | `{ totalRequests, aiRequests, freeLimit, remaining, exceeded }` |
| POST | /ai/parse-rule | AI (Gemini); output re-validated server-side |
| GET | /products/lookup?url= | reads a public Shopify product (SSRF-guarded) |
| GET / POST | /rules | list / create |
| GET / PATCH / DELETE | /rules/:id | read / update (re-arms) / delete; own rules only |
| POST | /rules/:id/rearm | |
| POST | /rules/check-now | |
| GET | /alerts | |
| POST | /alerts/seen | |
| GET | /admin/endpoints | admin: Table A (requests per endpoint) |
| GET | /admin/users | admin: Table B (consumption per user) |
| GET | /health | not counted |

Auth: the web client uses an HttpOnly cookie; the extension sends `Authorization: Bearer <token>`.

## API consumption
Every request is logged in `api_usage` (method, route template, status, user). Rows have a
`counted` flag; register/login/token/logout/health, docs and CORS preflights are not counted.
Each counted, authenticated response carries `X-Api-Calls-Used`, `X-Api-Calls-Limit` and
`X-Api-Calls-Exceeded`; past the limit the request still succeeds and the client shows a warning.

## Checker
Runs inside the API process. Every minute it picks watches not checked in the last
`CHECK_INTERVAL_MINUTES`, fetches each product once (UCP `get_product`, falling back to
`/products/{handle}.js`) through an SSRF-guarded HTTPS client, and compares against the
previous snapshot. Matches become rows in `alerts`, which the extension turns into
notifications. No AI is involved in deciding alerts.

## AI tools used
Parts of this codebase were written with AI assistance (ChatGPT and Claude Code), and the
team reviewed the output. External libraries are listed in `package.json`.
