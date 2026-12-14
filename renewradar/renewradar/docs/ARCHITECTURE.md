# RenewRadar Architecture

## System context

The browser runs the React application served as static files by Nginx. Nginx forwards `/api` requests to the Express API. Express validates requests and authentication, applies user ownership filters, and accesses MongoDB through Mongoose. If SMTP credentials are configured, the API process also runs a scheduled job that finds and sends due renewal reminders.

```mermaid
flowchart TB
  User[User] --> Browser[Browser]
  Browser -->|HTML, CSS, JS| Nginx[Nginx client container]
  Browser -->|/api requests| Nginx
  Nginx -->|proxy_pass server:5000| Express[Express API]
  Express --> Auth[JWT auth middleware]
  Auth --> Controllers[Request handlers and validators]
  Controllers --> Models[Mongoose models]
  Models --> Mongo[(MongoDB)]
  Express --> Scheduler[Reminder scheduler, if SMTP enabled]
  Scheduler --> Mongo
  Scheduler --> Nodemailer[Nodemailer transport]
  Nodemailer --> SMTP[Configured SMTP server]
```

## Frontend architecture

### Entry and authentication

- `client/src/main.jsx` mounts React and wraps `AuthenticatedApp` in `AuthProvider`.
- `client/src/context/AuthContext.jsx` provides `login`, `register`, and `logout`; the current session is held in React state.
- `client/src/AuthenticatedApp.jsx` selects the authentication page or private dashboard based on the in-memory token.
- `client/src/pages/AuthPage.jsx` provides registration and login forms.

### Dashboard and data flow

- `client/src/App.jsx` composes the summary, editor, list, loading indicator, and error state.
- `client/src/hooks/useSubscriptions.js` owns list state and CRUD calls; it guards duplicate mutations and ignores stale/aborted fetch results.
- `client/src/api.js` sends JSON requests, attaches the bearer token, applies a timeout, parses API errors, and supports cancellation.
- `client/src/components/` contains the dashboard summary, subscription form/list/card, renewal status, empty/loading/error UI.
- `client/src/utils/` contains date, currency, and subscription calculations.

```mermaid
flowchart LR
  Main[main.jsx] --> Provider[AuthProvider]
  Provider --> Gate[AuthenticatedApp]
  Gate --> AuthPage[AuthPage]
  Gate --> Dashboard[App]
  Dashboard --> Hook[useSubscriptions]
  Hook --> API[api.js]
  API --> Nginx[Nginx /api proxy]
  Dashboard --> Components[Summary, form, list, status components]
  Hook --> Utils[Date and total utilities]
```

## Backend architecture

- `server/src/server.js` validates environment configuration, connects to MongoDB, backfills legacy reminder scheduling fields, starts the HTTP listener, and conditionally starts reminder delivery.
- `server/src/app.js` configures CORS and JSON request parsing, exposes the health route, mounts auth routes and protected subscription routes, and maps known errors to HTTP responses.
- `server/src/routes/authRoutes.js` declares registration, login, and current-user routes with rate limiting on registration and login.
- Auth controllers, service, middleware, and validators separate HTTP handling, password/JWT operations, token verification, and input checks.
- Subscription handlers currently reside directly in `app.js`; `model.js`, `subscriptionMapper.js`, and `subscriptionValidator.js` define storage and request mapping/validation.
- `config/` contains environment/auth/database configuration.
- `services/` contains authentication, email, scheduler, reminder querying, and reminder backfill logic.
- `utils/` contains logging and graceful-shutdown helpers.

## Request lifecycle

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Nginx
  participant E as Express
  participant A as Auth middleware
  participant M as Mongoose
  participant D as MongoDB
  B->>N: HTTP request /api/subscriptions (Bearer JWT)
  N->>E: Proxy request
  E->>A: Verify JWT signature, issuer, audience, expiry
  A-->>E: Authenticated user ID
  E->>M: Query with ownerId from verified token
  M->>D: Database operation
  D-->>M: Result
  M-->>E: Documents
  E-->>B: JSON or 204 response
```

## Authentication and ownership boundary

JWTs are signed using HS256 and configured with a fixed issuer, audience, and one-hour expiry. The middleware extracts the bearer token and places the verified subject in `req.user.id`. Subscription ownership is derived from this server-side identity; the client cannot select or override `ownerId`. Authenticated requests without a valid token receive 401.

## Error handling

Express 5 forwards rejected async route promises to the shared error middleware. Known validation, Mongoose, malformed JSON, and body-size errors receive client-safe 4xx responses. Unexpected failures are logged with method, route, and error name and return a generic 500 response.

## Runtime and deployment topology

Docker Compose defines:

- `client`: multi-stage Vite build served by Nginx; host port defaults to 8080.
- `server`: Node.js API on the internal Compose network, port 5000.
- `mongo`: MongoDB 8 with a health check and persistent `mongo-data` named volume.

Compose starts MongoDB before the API health check and the API before the client. No host ports are published for MongoDB or the API. See [Docker Deployment](DOCKER_DEPLOYMENT.md).

## Important implementation trade-offs

- Browser authentication is memory-only, which avoids persistent token storage but loses the session on refresh.
- The frontend and API are same-origin in the Compose configuration; Nginx proxies API paths rather than requiring a separately configured browser API host.
- Reminder delivery runs in the API process and depends on SMTP. Without both SMTP username and password, the scheduler is not started.
- Express proxy trust is not enabled by default; a production reverse proxy requires a narrowly scoped configuration before relying on forwarded client addresses.
