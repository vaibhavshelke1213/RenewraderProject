# RenewRadar Interview Questions and Answers

These answers describe the current implementation. Practice them in your own words and be ready to point to the source files named in each answer.

## React and frontend

### 1. What is the role of React in this project?

React renders the browser interface from reusable components. The main dashboard composes subscription forms, lists, summary cards, loading and error states rather than building one large DOM manually.

### 2. What is a React context used for here?

`AuthContext` shares the current user, token, and login/register/logout actions across the app without passing them through every component as props. Its state is in memory.

### 3. How does the app decide whether to show the login page or dashboard?

`AuthenticatedApp` reads the auth context. If there is no token it renders `AuthPage`; otherwise it renders the dashboard and session bar. A page refresh resets the current session because no persistent token storage is used.

### 4. Why is `useSubscriptions` a custom hook?

It encapsulates subscription fetching, mutation state, errors, and CRUD functions. That keeps the dashboard's presentation logic smaller and makes request lifecycle behavior testable.

### 5. How does the UI avoid stale network responses?

The hook uses an `AbortController` during effect cleanup and a monotonically increasing request version. A result only updates state if its version remains current.

### 6. How are duplicate mutations guarded?

The hook uses a synchronous `useRef` lock before starting a mutation, in addition to exposing a busy state to disable UI controls. This prevents rapid clicks before React has rendered the disabled state.

### 7. Why is Vite used?

Vite runs the frontend development server and builds the React source into static assets for production. The Docker client image copies those assets into Nginx.

### 8. How are calendar dates handled?

Renewal dates are represented in the UI as `YYYY-MM-DD` and parsed/compared using UTC calendar boundaries. That avoids treating a renewal date as an arbitrary local timestamp and shifting the displayed day across time zones.

## Node.js and Express

### 9. What does Express do in this architecture?

Express exposes JSON API endpoints, installs CORS and JSON parsing middleware, protects subscription endpoints, validates inputs, invokes Mongoose operations, and formats errors.

### 10. Why is the API process started separately from app construction?

`app.js` defines the middleware and routes; `server.js` handles environment validation, MongoDB connection, listening, background reminders, and graceful shutdown. Tests can import the app without binding a network port.

### 11. How does Express 5 help with asynchronous handlers?

Express 5 forwards rejected promises from async request handlers to the error middleware. The shared handler maps known validation/database errors and logs unexpected server errors.

### 12. What does the health endpoint indicate?

`GET /api/health` returns `{ "status": "ok" }` when the HTTP app responds. It is used by the Compose API health check; it is not a complete dependency or business-readiness report.

### 13. What is middleware?

Middleware runs during the request pipeline before or after a route. RenewRadar uses CORS and JSON parsing middleware globally and authentication middleware on protected endpoints.

### 14. How is request body size constrained?

The app configures `express.json({ limit: '10kb' })` and maps an oversized body error to HTTP 413.

## MongoDB and Mongoose

### 15. Why use MongoDB for this app?

MongoDB stores user and subscription records as documents, while Mongoose provides schemas, field validation, references, timestamps, and query helpers.

### 16. What are the main collections and their relationship?

There are `User` and `Subscription` models. Each subscription has an indexed `ownerId` reference to one user; one user can have multiple subscriptions.

### 17. Why is `passwordHash` marked `select: false`?

It prevents the hash from being included in ordinary Mongoose queries by default. Login explicitly selects it to verify the password, while public user responses expose only ID, name, and email.

### 18. How are duplicate email registrations handled?

The user email has a unique constraint. If MongoDB reports duplicate key error code 11000, the auth service maps it to a 409 `EMAIL_IN_USE` response.

### 19. Why are subscriptions filtered by `ownerId` in the database query?

Filtering at the query prevents one user from reading or modifying another user's records. The owner ID comes from the verified JWT subject, not a body field supplied by the browser.

### 20. What happens to legacy subscriptions without an owner?

They are not automatically assigned. Owner-scoped queries hide them because no safe account association can be inferred; migration needs a separate data ownership decision.

## REST APIs and authentication

### 21. What is REST?

REST is an approach to resource-oriented HTTP APIs. This project uses HTTP methods such as GET, POST, PUT, and DELETE on subscription resource paths and communicates using JSON.

### 22. Which authentication routes are implemented?

`POST /api/auth/register`, `POST /api/auth/login`, and protected `GET /api/auth/me`. Registration and login are rate limited.

### 23. How are JWTs verified?

The middleware requires a bearer token, verifies HS256 using `JWT_SECRET`, and checks a fixed issuer and audience. Tokens expire after one hour. The subject becomes the authenticated user ID.

### 24. How does the API handle invalid input?

Auth and subscription validators require an object, allow only supported keys, and check formats/ranges. Mongoose also applies schema validation. Known failures return 4xx responses instead of being treated as server faults.

### 25. Why return 404 for a subscription owned by another user?

The update/delete query includes both the requested ID and authenticated owner ID. A missing match returns 404, avoiding disclosure that another user's record exists.

### 26. How is monthly spending calculated?

Monthly records contribute their amount; yearly records contribute amount divided by twelve. The sum is rounded to two decimal places. The current app assumes INR and does not convert currencies.

### 27. What is the difference between 401 and 403?

401 means authentication is absent or invalid; 403 means the caller is authenticated but disallowed. This API primarily uses 401 for auth failures and 404 for owner-scoped records not found.

## Email reminders

### 28. How do renewal reminders work?

When both SMTP username and password are configured, startup creates a Nodemailer transport and starts a minute-based scheduler. It queries subscriptions whose reminder time is due and sends reminder emails; successful delivery is tracked to avoid duplicate sends.

### 29. What happens if SMTP is not configured?

The server logs that reminders are disabled and does not start the reminder scheduler. The core subscription API can still run.

### 30. How are reminder times represented?

They are stored as MongoDB Date values. The default is two days before renewal at 03:30 UTC; a supplied reminder timestamp must be a valid ISO UTC date-time with minute precision.

## Docker and operations

### 31. What services does Compose run?

It runs the static client/Nginx, Express server, and MongoDB 8. The API and database communicate over the Compose network; by default only client port 8080 is published to the host.

### 32. Why does the API use `mongodb://mongo:27017/...` inside Compose?

Compose provides service-name DNS, so `mongo` resolves to the MongoDB container. `localhost` inside the server container would refer to the server container itself, not the database.

### 33. How is data persisted across container replacement?

The Compose file mounts the named `mongo-data` volume at MongoDB's data directory. `docker compose down` keeps the volume; `docker compose down -v` removes it and deletes that persisted data.

### 34. What do the Docker health checks accomplish?

They report service readiness using a MongoDB ping, an API health request, and an HTTP request to the client. Compose's `depends_on` health conditions delay dependent services until upstream checks pass.

### 35. Is this Compose configuration production-ready?

It is a convenient single-host deployment, not a complete production platform. TLS, managed secrets, backups, high availability, external monitoring, and narrowly scoped proxy trust need separate production configuration.

## Testing, Git, and AI-assisted development

### 36. What does the backend test suite use?

It uses Node's built-in `node:test` runner, Supertest for HTTP requests, and MongoMemoryServer for isolated database tests. Tests should not point at production data.

### 37. What does the frontend test suite use?

Vitest runs the tests with a jsdom environment; React Testing Library and user-event exercise visible behavior and interactions.

### 38. Why keep both unit tests and API tests?

Utility/unit tests isolate small rules such as date calculations or config validation. API tests exercise middleware, validation, persistence, authentication, and response behavior together.

### 39. What is the purpose of `package-lock.json` and `npm ci`?

The lockfile pins the dependency tree. `npm ci` installs from that lockfile reproducibly and fails if it disagrees with `package.json`, which is useful in CI and container builds.

### 40. How should `.env` files be handled in Git?

They hold machine-specific configuration and secrets, so ignore them and commit only placeholder example files. Verify that ignored secrets are not already tracked; ignore rules alone do not untrack a file.

### 41. What is the difference between Code0 and GitHub Copilot in this work?

The developer confirmed Code0 VS Code Extension usage for the documented work items. Code0 is the tool attributed here. A separate GitHub Copilot contribution must only be claimed if the developer confirms a distinct use and can describe it.

### 42. How do you validate AI-generated code or documentation?

Check it against source files and actual package scripts, then run relevant automated tests, lint/build checks, and Compose validation. Replace unsupported claims with explicit TODOs instead of assuming they are true.

### 43. What would you improve next?

First complete and record the fresh test/lint/build checks, review remaining dependencies and security advisories, confirm production deployment requirements, and consider session persistence, password reset, and reminder-delivery operational monitoring.

### 44. How would you explain this project to a non-specialist?

RenewRadar is a private dashboard for tracking recurring bills. It stores each user's services and renewal dates, estimates the monthly cost even for yearly plans, and can send reminders if email delivery is configured.
