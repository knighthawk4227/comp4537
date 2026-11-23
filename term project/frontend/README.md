# Watch Alerts — Frontend

Static HTML/CSS/vanilla JS. No build step.

## Config
Edit `config.js` and set `window.API_BASE` to the API origin
(`https://api.mitchellschoolwork.net` in production, `http://localhost:3000` locally).

## Run locally
From the project root: `docker compose up -d` serves `frontend/` at http://localhost:8080.
(Or any static server, e.g. `npx serve frontend`.) The backend's `CLIENT_ORIGIN` must equal the origin you open.

## Deploy
Serve this folder with nginx at `https://app.mitchellschoolwork.net` (example in `deploy/`).
Requests use `credentials: 'include'`; the API sets an HttpOnly cookie.

## Pages
`index.html` login/register · `user.html` AI demo + usage · `admin.html` users table.
