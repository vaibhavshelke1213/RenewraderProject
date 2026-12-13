# CodeZero development experience

This log records five activities performed in the approved RenewRadar hardening work. **Independent verification by the developer remains pending** for every activity.

## Activity 1: Automated test coverage

- **Original issue:** The server had only two broad tests, and the client had no automated test suite.
- **Prompt/task:** Implement the user's requested backend API scenarios and configure frontend tests for loading, CRUD workflows, validation, errors, busy states, totals, and dates.
- **Root cause:** There was no coverage for sorting, partial updates, ownership, authentication, date arithmetic, or asynchronous UI edge cases.
- **CodeZero assistance:** Expanded the `node:test` API suite, added config/shutdown tests, configured Vitest with React Testing Library, and created focused app/auth/date tests.
- **Files modified:** `server/test/api.test.js`, `server/test/env.test.js`, `server/test/gracefulShutdown.test.js`, `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `client/src/App.test.jsx`, `client/src/pages/AuthPage.test.jsx`, `client/src/utils/dateUtils.test.js`.
- **Implemented solution:** Tests use MongoMemoryServer, clean test data between cases, and exercise behavior without connecting to production data.
- **Independent verification:** Pending.
- **Actual CodeZero result:** `cd server && npm test`: 26 passed, 0 failed. `cd client && npm test`: 16 passed, 0 failed.
- **Outcome:** The core backend and frontend flows now have repeatable regression tests.
- **Remaining limitations:** The test counts reflect the current local suite; GitHub Actions has not run.

## Activity 2: Date handling

- **Original issue:** `Date.parse` and locale-derived date strings could shift renewal days around UTC offsets and daylight-saving transitions.
- **Prompt/task:** Replace locale-dependent date comparisons with date-only calendar arithmetic and test edge dates.
- **Root cause:** Renewal dates were compared as parsed timestamps, while the business rule concerns calendar days.
- **CodeZero assistance:** Added strict parsing/formatting and UTC calendar-day calculations; updated the form and renewal status rendering to use the utility.
- **Files modified:** `client/src/utils/dateUtils.js`, `client/src/utils/dateUtils.test.js`, `client/src/App.jsx`, `client/src/components/SubscriptionForm.jsx`, `client/src/components/RenewalStatus.jsx`, `README.md`.
- **Implemented solution:** The UI uses `YYYY-MM-DD`; calculations compare UTC midnight calendar dates, avoiding locale-generated date strings and 24-hour DST assumptions. Existing MongoDB Date storage was retained.
- **Independent verification:** Pending.
- **Actual CodeZero result:** Five date utility tests pass, included in the 16 passing client tests.
- **Outcome:** Today, overdue, leap-year, month/year-end, and DST-adjacent calculations are deterministic under the documented UTC date strategy.
- **Remaining limitations:** The date contract is UTC calendar date, not the viewer's local timezone.

## Activity 3: API and asynchronous UI handling

- **Original issue:** Network and HTTP failures were collapsed into generic errors; initial requests could become stale, and rapid repeated mutations were not guarded.
- **Prompt/task:** Improve API errors, cancellation, timeouts, duplicate submission protection, and loading/error states.
- **Root cause:** The API wrapper had no request timeout or cancellation contract, and mutation completion was not separated from list refresh failures.
- **CodeZero assistance:** Added structured `ApiError`, timeout and abort support, configurable base URL, a subscription-state hook, request generation checks, synchronous mutation locks, and busy/error UI.
- **Files modified:** `client/src/api.js`, `client/.env.example`, `client/src/hooks/useSubscriptions.js`, `client/src/App.jsx`, `client/src/components/SubscriptionForm.jsx`, `client/src/App.test.jsx`.
- **Implemented solution:** Canceled/stale fetch results are ignored; duplicate mutations are guarded; successful writes update local state even if the follow-up refresh fails.
- **Independent verification:** Pending.
- **Actual CodeZero result:** Client tests include stale StrictMode responses, duplicate submission, error feedback, and busy-state recovery; all 16 pass. `cd client && npm run build` succeeds.
- **Outcome:** The main UI no longer treats a successful write as a failed write solely because a subsequent refresh failed.
- **Remaining limitations:** Dedicated fetch-layer tests for every status, timeout, malformed response, and cancellation branch remain to be added.

## Activity 4: Validation, authentication, and ownership

- **Original issue:** The API exposed a shared subscription list without authentication and accepted overly permissive request data.
- **Prompt/task:** Add secure authentication, strict field validation, and per-user subscription isolation while leaving ownerless legacy records untouched.
- **Root cause:** Subscription queries were global, no identity middleware existed, and request field shaping did not reject protected keys.
- **CodeZero assistance:** Added user registration/login, bcrypt password hashing, one-hour HS256 JWTs with fixed issuer/audience validation, login rate limiting, protected API routes, server-derived owner IDs, and field/date/amount validators. A Security Reviewer assessed the added direct dependencies and recommended issuer/audience checks.
- **Files modified:** `server/src/models/User.js`, `server/src/services/authService.js`, `server/src/controllers/authController.js`, `server/src/routes/authRoutes.js`, `server/src/middleware/authMiddleware.js`, `server/src/validators/authValidator.js`, `server/src/utils/subscriptionMapper.js`, `server/src/utils/subscriptionValidator.js`, `server/src/model.js`, `server/src/app.js`, `server/test/api.test.js`, `client/src/context/AuthContext.jsx`, `client/src/pages/AuthPage.jsx`, `client/src/AuthenticatedApp.jsx`, `client/src/api.js`, `client/src/hooks/useSubscriptions.js`, `client/src/pages/AuthPage.test.jsx`.
- **Implemented solution:** Password hashes are excluded from normal reads and API responses; all subscription queries use the verified JWT subject; owner fields from clients are rejected.
- **Independent verification:** Pending.
- **Actual CodeZero result:** Backend auth/ownership tests, including wrong-issuer and wrong-audience rejection, pass as part of 26 passing tests; frontend login/register/sign-out tests pass as part of 16 passing tests.
- **Outcome:** User data is isolated by authenticated identity. Legacy ownerless documents remain hidden and are not changed.
- **Remaining limitations:** Tokens are memory-only and logout clears only the client token; already-issued tokens expire after one hour. The dependency reviewer found no direct critical issue in the new packages, but the two npm-reported critical advisories remain unidentified pending an audit report.

## Activity 5: Production readiness and CI

- **Original issue:** Startup did not validate all required environment values or handle controlled shutdown, and repository lint/format/CI checks were missing.
- **Prompt/task:** Separate startup, validate environment, handle SIGINT/SIGTERM, configure lint/format scripts, add CI, and document actual outcomes.
- **Root cause:** Configuration, database connect, and HTTP listener startup were coupled; the project lacked repeatable quality checks.
- **CodeZero assistance:** Added configuration and database modules, JSON structured logger, graceful shutdown helper/tests, per-package ESLint/Prettier scripts, ignore rules, and a root GitHub Actions workflow.
- **Files modified:** `server/src/config/env.js`, `server/src/config/database.js`, `server/src/server.js`, `server/src/utils/logger.js`, `server/src/utils/gracefulShutdown.js`, server/client package manifests and lockfiles, server/client ESLint configs, `.prettierrc.json`, `.prettierignore`, `.gitignore`, `.github/workflows/ci.yml`, `README.md`, `docs/testing-report.md`, `docs/issue-resolution-report.md`.
- **Implemented solution:** Configuration validation happens before database startup; MongoDB connects before the HTTP listener; shutdown is single-run, deadline-limited, and closes MongoDB after the listener.
- **Independent verification:** Pending.
- **Actual CodeZero result:** Backend config/shutdown tests passed as part of 26 passing backend tests. Client build succeeded before a final auth error-message cleanup and was not rerun afterward. The existing workspace report records previous lint passes and eight format mismatches per package; neither was rerun after final edits. The CI workflow has not run remotely.
- **Outcome:** The repository contains scripts and a CI definition; final quality gates are not all verified.
- **Remaining limitations:** Formatting cleanup, a remote CI run, a live Mongo startup/signal exercise, and identification of the two critical dependency advisories remain open.
