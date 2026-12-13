# RenewRadar

RenewRadar is a small MERN application for tracking recurring subscriptions, monthly spending, and upcoming renewal dates.

## Features

- Register and sign in with a JWT access token.
- Store passwords as bcrypt hashes; password hashes are never returned by the API.
- Create, list, update, and delete monthly or yearly subscriptions.
- Keep subscription queries isolated to the authenticated owner.
- Sort subscriptions by renewal date and calculate a normalized monthly total.
- Highlight subscriptions that are overdue or due within seven days.
- Validate input on both the client and server.
- Cancel stale frontend requests and prevent duplicate mutations.
- Limit authentication attempts with an API rate limiter.
- Run backend API tests against MongoMemoryServer and frontend tests with Vitest and Testing Library.

## Technology stack

- Frontend: React 19, Vite, JavaScript ES modules, Vitest, React Testing Library
- Backend: Node.js, Express 5, Mongoose, JWT, bcryptjs, Supertest
- Database: MongoDB local instance or MongoDB Atlas
- Quality: ESLint, Prettier, GitHub Actions CI

## Architecture

```text
React UI
  -> frontend API client (fetch, timeout, AbortController)
  -> Express routes and authentication middleware
  -> controllers and validation/mapping utilities
  -> Mongoose models
  -> MongoDB
```

The backend keeps environment parsing, database connection, HTTP startup, graceful shutdown, authentication, validation, and subscription persistence in separate modules. The authenticated user id comes from the verified JWT; clients cannot choose an owner id.

## Project structure

```text
renewradar/
├── client/
│   ├── src/components/       reusable UI pieces
│   ├── src/context/          authentication context
│   ├── src/hooks/            subscription state and request lifecycle
│   ├── src/pages/            authentication page
│   ├── src/utils/            date, currency, and subscription helpers
│   └── src/api.js            timeout and cancellation-aware API client
├── server/
│   ├── src/config/           runtime and database configuration
│   ├── src/controllers/      authentication HTTP handlers
│   ├── src/middleware/       JWT protection
│   ├── src/models/           User model
│   ├── src/routes/           authentication routes
│   ├── src/services/         authentication service
│   ├── src/utils/            mapping, validation, logging, shutdown
│   ├── src/model.js          subscription schema
│   └── test/                 API, configuration, and shutdown tests
└── docs/                     screenshot and project reports
```

## API

Authentication routes are rate-limited:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Return a JWT and user summary |
| GET | `/api/auth/me` | Return the authenticated user |

Protected subscription routes require `Authorization: Bearer <token>`:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/subscriptions?sort=asc` | List owned subscriptions and monthly total |
| POST | `/api/subscriptions` | Create an owned subscription |
| PUT | `/api/subscriptions/:id` | Update an owned subscription |
| DELETE | `/api/subscriptions/:id` | Delete an owned subscription |

The monthly total is calculated as `monthly amount + yearly amount / 12`, rounded to two decimal places for presentation. Amounts are currently treated as INR by the UI and are not converted between currencies.

Renewal dates use `YYYY-MM-DD` as calendar dates in the client. Date parsing and day arithmetic use UTC calendar boundaries rather than locale-formatted strings or local elapsed-time hours, so month, year, timezone, and daylight-saving transitions do not shift the displayed renewal day. MongoDB continues to store a Date value at UTC midnight for compatibility; API ISO timestamps are reduced to their UTC date for date-only UI operations.

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB local server or a MongoDB Atlas URI

## Configuration

Copy the example files and edit the local values. Do not commit the resulting `.env` files.

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

`server/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/renewradar
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173
JWT_SECRET=replace-this-with-a-random-secret-at-least-32-characters
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_APP_PASSWORD=
SMTP_FROM=
```

To enable email, turn on 2-Step Verification for the Gmail sender account, create a Google App Password, and set `SMTP_USER` and `SMTP_APP_PASSWORD` (not your regular Gmail password). Each subscription has its own exact reminder date and time, entered in 15-minute increments in Asia/Kolkata time. New subscriptions default to two days before renewal at 9:00 AM; editing the renewal date updates that default unless you customize its reminder schedule. Existing subscriptions are safely backfilled to the default schedule on server startup; past or previously sent reminders are not resent. The scheduler checks every 15 minutes and records successful sends to prevent duplicates. SMTP settings are optional: without both credentials, the API starts normally but email reminders are disabled and a warning is logged.

`client/.env`:

```env
VITE_API_BASE_URL=/api
VITE_API_TIMEOUT_MS=10000
```

## Run locally

From the `renewradar` project directory, install dependencies once:

```powershell
cd server
npm install
cd ../client
npm install
```

Start the backend in one terminal:

```powershell
cd server
npm run dev
```

Start the frontend in a second terminal:

```powershell
cd client
npm run dev
```

Open `http://localhost:5173`. If PowerShell blocks `npm.ps1`, use `npm.cmd` with the same command.

## Run with Docker Compose

Install Docker Desktop (or another Docker Engine with Compose), then from the project directory:

```powershell
Copy-Item .env.docker.example .env
```

Edit `.env` and replace `JWT_SECRET` with a unique random value of at least 32 characters. To enable reminders, set both `SMTP_USER` and `SMTP_APP_PASSWORD` to a Gmail sender account and its Google App Password. For a hosted domain, set `FRONTEND_ORIGIN` to the exact browser origin, including `https://`, and set `APP_PORT` to the host port you want to use. Keep `.env` private and never commit it.

```powershell
docker compose up --build -d
docker compose ps
```

Open `http://localhost:8080` (or your configured host and port). The client container serves the built app and proxies `/api` requests to the API container. MongoDB data persists in the `mongo-data` Docker volume across restarts. To stop the app, run `docker compose down`; `docker compose down -v` also permanently removes the database volume.

For an internet-facing deployment, use HTTPS through a trusted reverse proxy and store `.env` secrets securely. Do not expose the MongoDB or API containers directly to the internet.

## Testing and quality checks

Run these commands from the corresponding directory:

```powershell
cd server
npm test
npm run lint
npm run format:check

cd ../client
npm test
npm run lint
npm run format:check
npm run build
```

Test results are recorded only after an actual run in `docs/testing-report.md`. The current repository also contains a `docs/screenshot.png`; no hosted demonstration link is claimed.

## Security notes

- JWTs use HS256 with a configured secret, fixed issuer/audience, one-hour expiry, and are required for subscription routes.
- The access token is kept in application memory rather than persistent browser storage. Signing out clears the local token; already-issued tokens remain valid until expiry.
- Passwords are hashed with bcryptjs.
- Subscription queries use the authenticated owner id.
- Unknown fields and protected ownership fields are rejected by mapping/validation utilities.
- Request bodies are limited to 10 KB.
- CORS accepts the configured frontend origin.
- Authentication attempts are rate-limited.
- Express does not trust forwarded proxy headers by default. Configure a narrowly scoped trusted proxy only when deploying behind a known proxy; otherwise clients behind that proxy share its rate-limit address.
- Environment files, credentials, keys, build output, logs, and dependencies are ignored by Git.
- Existing records without an owner are not automatically migrated or made public; migration requires a separate decision.

## Known limitations

- Email reminders use Gmail SMTP; they require a configured sender account and an internet connection.
- Currency is currently INR-only.
- Renewal dates remain stored dates; the application does not automatically roll a renewal forward after it passes.
- The Compose setup supports a single Docker host; it does not provide high availability, automated backups, or TLS termination.
- GitHub Actions CI is configured at the repository root; the workflow has not yet been observed running on GitHub.
- Legacy ownerless records remain inaccessible until an explicit migration is approved.
- The current testing report records existing formatting mismatches; run the format checks again after resolving them.

## Documentation

- `docs/code0-experience.md` records actual CodeZero activities as they happen.
- `docs/testing-report.md` records executed test commands and results.
- `docs/issue-resolution-report.md` records evidence-backed issue status.
- `docs/screenshot.png` is the available local application screenshot.

## Developer

RenewRadar was developed as a CodeZero-assisted MERN project. Development activities and independent verification are documented separately; no activity is marked as independently verified until it is actually checked.
