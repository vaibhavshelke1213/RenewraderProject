# RenewRadar

RenewRadar is a MERN application for tracking subscriptions and recurring bills. Users can manage their own plans, see renewal dates and monthly-equivalent spending, and optionally receive email reminders when SMTP is configured.

> **Assessment note:** Documentation describes the implementation currently in this repository. Local test/deployment outcomes are recorded in [Testing Report](docs/TESTING_REPORT.md); a public demonstration URL has not been supplied.

## Problem statement

Renewal dates and recurring charges are easy to lose track of across services. RenewRadar brings that information together and shows a consistent monthly spending estimate.

## Proposed solution

A React dashboard communicates with an authenticated Express API. MongoDB stores user accounts and owner-scoped subscriptions. Docker Compose can run the web client, API, and database together on one host.

## Project objectives

- Organize subscriptions by authenticated user.
- Support monthly and yearly billing intervals.
- Show upcoming/overdue renewal information and monthly-equivalent totals.
- Validate API input and protect account-specific data.
- Offer optional SMTP renewal reminders.
- Provide reproducible local development and Docker Compose workflows.

## Features

- Registration, login, and sign-out.
- Password hashing and one-hour JWT bearer authentication.
- Create, list, update, and delete owned subscriptions.
- Sort by renewal date ascending or descending.
- Calculate monthly-equivalent cost (yearly amount divided by twelve).
- Calendar-date handling and renewal status display.
- Optional scheduled SMTP reminders.
- Request validation, 10 KB JSON body limit, login/register rate limiting, health endpoint.
- Frontend and backend automated tests.

## Technologies and purpose

| Technology | Purpose |
| --- | --- |
| React 19 | Component-based frontend |
| Vite | Frontend development server and production bundler |
| Node.js 22 (container runtime) | JavaScript runtime |
| Express 5 | REST API and middleware |
| MongoDB 8 / Mongoose | Document persistence, models, validation, and queries |
| bcryptjs / jsonwebtoken | Password hashing and signed access tokens |
| Nodemailer / node-cron | Optional SMTP delivery and reminder scheduling |
| Nginx | Serves the built client and proxies `/api` requests |
| Docker Compose | Runs client, API, and MongoDB on one host |
| Vitest / Testing Library | Frontend testing |
| `node:test` / Supertest / MongoMemoryServer | Backend and HTTP API tests |
| ESLint / Prettier | Lint and formatting checks |

## Application architecture

```mermaid
flowchart LR
  Browser[Browser: React app] --> Nginx[Nginx client container]
  Nginx -->|/api proxy| API[Express API]
  API --> Auth[JWT auth and validation]
  Auth --> Data[Mongoose models and services]
  Data --> Mongo[(MongoDB)]
  API --> Scheduler[Optional reminder scheduler]
  Scheduler --> Mail[Nodemailer / SMTP]
```

The browser calls same-origin `/api` routes. In Compose, Nginx proxies requests to the `server` service; the API talks to the `mongo` service over the private Compose network. See [Architecture](docs/ARCHITECTURE.md).

## Project folder structure

```text
renewradar/
├── .env.docker.example
├── .gitignore
├── compose.yaml
├── README.md
├── client/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json / package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx / App.test.jsx
│       ├── AuthenticatedApp.jsx
│       ├── api.js / main.jsx / styles.css
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── utils/
├── docs/
│   ├── PROJECT_OVERVIEW.md
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   ├── INSTALLATION_GUIDE.md
│   ├── DOCKER_DEPLOYMENT.md
│   ├── TESTING_REPORT.md
│   ├── AI_DEVELOPMENT_EXPERIENCE.md
│   ├── INTERVIEW_QUESTIONS.md
│   ├── issue-resolution-report.md
│   ├── testing-report.md
│   └── screenshot.png
└── server/
    ├── .dockerignore
    ├── .env.example
    ├── Dockerfile
    ├── package.json / package-lock.json
    ├── src/
    │   ├── app.js / server.js / model.js
    │   ├── config/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── models/
    │   ├── routes/
    │   ├── services/
    │   ├── utils/
    │   └── validators/
    └── test/
```

Generated dependencies, build artifacts, and local `.env` files are omitted. See [Project Overview](docs/PROJECT_OVERVIEW.md) for a fuller description.

## Frontend architecture

`main.jsx` mounts the auth provider and app. `AuthenticatedApp` routes between authentication and the private dashboard. `App.jsx` composes dashboard components; `useSubscriptions` manages list state and CRUD; `api.js` handles HTTP, bearer tokens, cancellation, timeout, and response errors. Reusable UI is in `components/`, auth state in `context/`, and date/currency/subscription calculations in `utils/`.

## Backend architecture

`server.js` validates configuration, connects to MongoDB, performs reminder backfill, starts Express, and conditionally runs the reminder scheduler. `app.js` configures middleware and routes, protects subscription endpoints, and handles errors. Authentication concerns are separated into `routes/`, `controllers/`, `services/`, `middleware/`, and `validators/`; subscription model and validation helpers define persistence and accepted input. Subscription routes currently live in `app.js`.

## Database design

MongoDB stores `users` and `subscriptions`. A subscription has a required indexed `ownerId` reference to a user. User email is unique; `passwordHash` is excluded from normal reads. Subscriptions include name, amount, cycle, next renewal, reminder schedule, and timestamps. See [Database Design](docs/DATABASE_DESIGN.md) for fields, constraints, indexes, legacy records, and reminder behavior.

## REST API

Protected subscription routes require `Authorization: Bearer <JWT>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health probe |
| POST | `/api/auth/register` | Register; returns public user and token |
| POST | `/api/auth/login` | Authenticate; returns public user and token |
| GET | `/api/auth/me` | Return authenticated user's public profile |
| GET | `/api/subscriptions?sort=asc\|desc` | List owned records and monthly total |
| POST | `/api/subscriptions` | Create an owned subscription |
| PUT | `/api/subscriptions/:id` | Partially update an owned subscription |
| DELETE | `/api/subscriptions/:id` | Delete an owned subscription; returns 204 |

See [API Documentation](docs/API_DOCUMENTATION.md) for request/response examples and status codes.

## Application workflow

1. A user registers or signs in; the UI retains the returned JWT in memory.
2. The browser sends the JWT with subscription requests through `/api`.
3. Express validates the token; the server uses its subject as the subscription owner.
4. Mongoose reads or mutates only records belonging to that owner.
5. The frontend displays renewal information and recalculates monthly-equivalent spending.
6. If SMTP credentials are configured, the API's scheduled task sends due renewal reminders.

## Prerequisites

- Node.js 20 or newer (Node 22 is used in Docker).
- npm.
- MongoDB for local non-Docker development, or Docker Engine/Compose for containerized setup.

## Installation and local run

From the project directory (`renewradar/renewradar`):

```powershell
cd server
npm ci
Copy-Item .env.example .env
```

Set `JWT_SECRET` to a private value of at least 32 characters and set `MONGO_URI` to your MongoDB connection. Start the server in one terminal:

```powershell
cd server
npm run dev
```

In another terminal:

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `http://localhost:5000`. Full instructions and troubleshooting are in [Installation Guide](docs/INSTALLATION_GUIDE.md).

## Environment variables

| Variable | Component | Purpose |
| --- | --- | --- |
| `MONGO_URI` | Server | MongoDB connection URI |
| `PORT` | Server | Express listen port; defaults to 5000 |
| `NODE_ENV` | Server | `development`, `test`, or `production` |
| `FRONTEND_ORIGIN` | Server | Exact allowed browser origin |
| `JWT_SECRET` | Server | Private signing/verification secret, minimum 32 characters |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Server | Optional SMTP transport |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | Server | Both required to enable SMTP reminders |
| `SMTP_FROM` | Server | Optional sender identity; defaults to SMTP user |
| `VITE_API_BASE_URL` | Client | API base path; defaults to `/api` |
| `VITE_API_TIMEOUT_MS` | Client | Request timeout in milliseconds; defaults to 10000 |
| `APP_PORT` | Compose | Host port for client; defaults to 8080 |

Use the committed example files as templates. Never publish real `.env` files or secret values.

## Docker and Docker Compose

```powershell
Copy-Item .env.docker.example .env
# Edit .env: replace JWT_SECRET with a unique random value of at least 32 characters.
docker compose config
docker compose up --build -d
docker compose ps
```

Open `http://localhost:8080` by default. Compose runs MongoDB, API, and Nginx client, and stores database files in the `mongo-data` volume. `docker compose down` keeps the volume; `docker compose down -v` deletes it. Only the client port is exposed by default. See [Docker Deployment](docs/DOCKER_DEPLOYMENT.md).

## Automated testing

Run the package scripts:

```powershell
cd server
npm test
npm run lint

cd ../client
npm test
npm run lint
npm run build
```

Actual outcomes for this documentation change will be recorded in [Testing Report](docs/TESTING_REPORT.md). Do not treat older results or a workflow file as proof of a current passing run.

## Screenshots and demonstration

![RenewRadar screenshot](docs/screenshot.png)

The repository includes this screenshot; confirm it depicts the current build before using it in a submission. **Live demonstration:** TODO — no public deployment URL has been confirmed.

## Error handling and validation

The client displays API/network failures, uses abort/timeouts, and prevents duplicate mutations. The API allowlists accepted input fields, validates email/password, amount/cycle/date, rejects ownership fields, limits JSON bodies to 10 KB, and maps known validation/database errors to client-safe responses. Unexpected server errors are logged and return a generic message.

## Security considerations

- Passwords are bcrypt-hashed; password hashes are not included in public user responses.
- HS256 JWTs require a configured secret, fixed issuer/audience, and expire after one hour.
- Subscription queries are filtered by the authenticated owner; clients cannot choose ownership.
- Registration/login are rate limited, and CORS is restricted to `FRONTEND_ORIGIN`.
- `.env`, keys, credential/secret files, dependencies, and build output are ignored by Git; confirm tracked-file status before submission.
- `docker compose config` prints resolved values, including secrets; do not share its output without redaction.
- Docker Compose does not publish MongoDB or API ports to the host.
- Browser token state is memory-only. Production TLS, secret management, backups, and high availability need separate infrastructure.

## Known limitations and future enhancements

- INR-only totals; no multi-currency conversion.
- Renewal dates do not automatically advance after a billing cycle.
- No password reset or email-verification flow.
- Email reminders require user-configured SMTP; without it reminders are disabled.
- Ownerless legacy records remain hidden pending an explicit migration decision.
- Compose is single-host and has no built-in TLS, backup automation, or high availability.
- Potential enhancements: password recovery, token/session persistence strategy, configurable currencies, recurring renewal advancement, reminder delivery monitoring, backup automation, and a production deployment pipeline.

## AI development experience

The developer confirmed using the Code0 VS Code Extension and asked to include the Docker deployment, prior MERN hardening/review, and this documentation effort. Exact prompts, manual changes, and personal learning reflections that are not evidenced are explicitly marked TODO. GitHub Copilot usage is treated separately and is not inferred. See [AI Development Experience](docs/AI_DEVELOPMENT_EXPERIENCE.md).

## Developer

- **Name:** TODO — provide the name to display in the hiring assessment.
- **Contact / profile:** TODO — add only details you want to share.

## Detailed documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Installation Guide](docs/INSTALLATION_GUIDE.md)
- [Docker Deployment](docs/DOCKER_DEPLOYMENT.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [AI Development Experience](docs/AI_DEVELOPMENT_EXPERIENCE.md)
- [Interview Questions and Answers](docs/INTERVIEW_QUESTIONS.md)
- [Existing issue-resolution report](docs/issue-resolution-report.md)
- [Historical test report](docs/testing-report.md)
