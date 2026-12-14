# RenewRadar Project Overview

## Purpose

RenewRadar is a subscription and recurring-bill tracker. It gives each signed-in user a private dashboard for recording subscription amounts, billing cycles, and renewal dates, and calculates a normalized monthly spending total.

## Problem statement

Recurring charges can be difficult to keep track of when renewal dates and billing frequencies are spread across different services. A missed renewal or unclear monthly cost can make budgeting harder.

## Proposed solution

RenewRadar centralizes subscription records in a web dashboard. Users authenticate, create and manage their own records, review upcoming or overdue renewals, and see monthly-equivalent spending. Optional SMTP configuration enables scheduled email reminders.

## Objectives

- Keep subscription records scoped to the authenticated user.
- Support monthly and yearly billing cycles.
- Display renewal dates consistently as calendar dates.
- Provide a monthly-equivalent spending summary.
- Validate user input on both client and server.
- Keep authentication secrets and service configuration outside source code.
- Make the app reproducible locally and with Docker Compose.

## Implemented functionality

- Account registration, login, current-user lookup, and sign-out.
- Password hashing with bcryptjs and bearer-token authentication using JWT.
- User-owned subscription create, list, update, and delete operations.
- Ascending/descending renewal-date sorting.
- Monthly spending calculation: monthly amount plus yearly amount divided by twelve.
- Renewal status presentation, including overdue and near-term dates.
- Optional scheduled email reminders when SMTP credentials are configured.
- Request validation, structured server-side error handling, API rate limiting for login and registration, and basic health checking.
- Automated backend and frontend tests.

## Technology choices

| Technology | Purpose |
| --- | --- |
| React | Component-based browser UI |
| Vite | Frontend development server and production bundler |
| Node.js | JavaScript runtime |
| Express 5 | HTTP API and middleware |
| MongoDB | Persistent document database |
| Mongoose | MongoDB schema, validation, and query layer |
| bcryptjs | Password hashing |
| jsonwebtoken | Signed, expiring authentication tokens |
| Nodemailer | Optional SMTP email delivery |
| node-cron | Periodic renewal reminder job |
| Docker Compose | Local orchestration of frontend, API, and MongoDB |
| Vitest / Testing Library | Frontend component and utility tests |
| `node:test` / Supertest | Backend unit and HTTP API tests |
| ESLint / Prettier | Linting and formatting checks |

## Architecture summary

See [Architecture](ARCHITECTURE.md), [Database Design](DATABASE_DESIGN.md), and [API Documentation](API_DOCUMENTATION.md) for detailed diagrams and contracts.

```mermaid
flowchart LR
  Browser[React browser app] -->|HTTP /api, bearer JWT| Nginx[Nginx in client container]
  Nginx -->|proxy /api| API[Express API]
  API -->|Mongoose| Mongo[(MongoDB)]
  API -->|optional SMTP| Mail[SMTP provider]
  API --> Scheduler[Optional reminder scheduler]
  Scheduler --> Mongo
  Scheduler --> Mail
```

## Repository layout

```text
renewradar/
├── .env.docker.example
├── .gitignore
├── README.md
├── compose.yaml
├── client/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── App.test.jsx
│       ├── AuthenticatedApp.jsx
│       ├── api.js
│       ├── main.jsx
│       ├── styles.css
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── utils/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   ├── DOCKER_DEPLOYMENT.md
│   ├── INSTALLATION_GUIDE.md
│   ├── INTERVIEW_QUESTIONS.md
│   ├── PROJECT_OVERVIEW.md
│   ├── TESTING_REPORT.md
│   ├── AI_DEVELOPMENT_EXPERIENCE.md
│   ├── issue-resolution-report.md
│   ├── testing-report.md
│   └── screenshot.png
└── server/
    ├── .dockerignore
    ├── .env.example
    ├── Dockerfile
    ├── package.json
    ├── package-lock.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── model.js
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

The tree lists maintained project files and directories; generated dependencies, build output, and local environment files are intentionally omitted.

## Quality and security notes

- API examples and configuration are documented from the current source.
- Secrets are supplied through environment variables; never copy local `.env` values into a report or commit them.
- `.gitignore` excludes environment files, credentials, keys, dependency directories, and build output.
- JWTs are held in browser memory by the current UI, not persisted in browser storage.
- The default Compose stack publishes only the client port; MongoDB and the API are available internally on the Compose network.
- HTTPS termination, backups, and high availability are not part of the Compose setup.

## Known limitations

- The interface currently represents costs in INR and does not perform currency conversion.
- Renewal records do not automatically advance to a future cycle after renewal.
- Email reminders are disabled unless SMTP settings are supplied.
- Authenticated sessions are held in memory; refreshing the page requires signing in again.
- There is no password reset or email-verification flow.
- Existing records without an owner are not automatically assigned to an account.
- Compose is a single-host development/deployment arrangement, not a high-availability platform.

## Maintainer information

- **Developer:** TODO — add the name and contact details you want shown to the hiring team.
- **Hosted demo:** TODO — add a public URL only if one is deployed and verified.
- **Screenshots:** `screenshot.png` is present in `docs/`; confirm whether it represents the current UI before submission.
