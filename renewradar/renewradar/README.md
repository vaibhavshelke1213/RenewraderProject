# RenewRadar
Tracks recurring subscriptions so renewals don't catch you by surprise and you know your monthly spend.

## Features
- Add, edit and delete monthly or yearly subscriptions
- Monthly equivalent total (yearly ÷ 12), sorted by renewal date
- Highlights renewals due within 7 days or overdue
- Client and server validation with readable errors

## Technologies
MongoDB, Mongoose, Express 5, React, Vite, Node.js, node:test, Supertest

## Architecture
React (client) → `/api` via Vite proxy → Express (server) → Mongoose → MongoDB

- `server/src`: `model.js` (schema), `app.js` (routes, errors), `server.js` (startup)
- `client/src`: `api.js` (requests), `App.jsx` (state, list), `SubscriptionForm.jsx`

| Method | Path | Result |
|---|---|---|
| GET | /api/subscriptions | `{ items, monthlyTotal }` |
| POST | /api/subscriptions | 201 |
| PUT | /api/subscriptions/:id | 200 / 404 |
| DELETE | /api/subscriptions/:id | 204 / 404 |

## Setup and run
Needs Node 20+ and MongoDB (local or Atlas).

    cd server && npm install && npm run dev
    cd client && npm install && npm run dev   # second terminal

Open http://localhost:5173. The default database is local. For Atlas, set `MONGO_URI` in your shell (see `server/.env.example`; `.env` is not loaded automatically, or run `node --env-file=.env src/server.js`).

## Testing
`cd server && npm test` covers CRUD, the total, and invalid input against a temporary MongoDB (downloaded on first run).

## Screenshot
![RenewRadar](docs/screenshot.png)

## Known limitations
- No authentication; everyone shares one list (not safe to host publicly as is)
- INR only, no pagination or reminders
- Renewal dates do not roll forward after they pass
- Local development setup only; no production deployment config
- No automated frontend tests in the repo

## AI development experience
_Fill in from your own Code0 sessions (3–5 tasks)._

| Task | Prompt used | How Code0 helped | What I verified | Outcome |
|---|---|---|---|---|
| | | | | |
