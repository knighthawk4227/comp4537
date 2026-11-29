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

## Deploy
Copy the project to the server, create `backend/.env` with production values
(`NODE_ENV=production`, `CLIENT_ORIGIN=https://app.mitchellschoolwork.net`), run
`docker compose up -d --build api db` and the seed command, then proxy
`api.mitchellschoolwork.net` to `127.0.0.1:3000` with nginx (see `deploy/`).

## Endpoints
`POST /api/v1/auth/{register,login,logout,change-password}`, `POST /api/v1/auth/token` (extension),
`GET /api/v1/auth/me`, `POST /api/v1/ai/parse-rule`, `GET /api/v1/me/usage`,
`GET /api/v1/admin/users` (admin), `POST|GET /api/v1/rules`, `DELETE /api/v1/rules/:id`,
`POST /api/v1/rules/:id/rearm`, `POST /api/v1/rules/check-now`, `GET /api/v1/alerts`,
`POST /api/v1/alerts/seen`, `GET /.well-known/ucp/agent-profile.json`, `GET /api/v1/health`.

Auth: the web client uses an HttpOnly cookie; the extension sends `Authorization: Bearer <token>`.

## Checker
Runs inside the API process. Every minute it picks watches not checked in the last
`CHECK_INTERVAL_MINUTES`, fetches each product once (UCP `get_product`, falling back to
`/products/{handle}.js`) through an SSRF-guarded HTTPS client, and compares against the
previous snapshot. Matches become rows in `alerts`, which the extension turns into
notifications. No AI is involved in deciding alerts.
