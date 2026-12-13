# RenewRadar testing report

This report distinguishes checks executed in this session from checks recorded in the existing workspace report. A CI workflow file is present at the Git repository root, but no GitHub Actions run has been observed. The independent/manual verification column remains pending for the developer.

## Executed summary

| Check | Command | Actual result | Status |
| --- | --- | --- | --- |
| Backend suite | `cd server && npm test` | 31 tests passed | Pass |
| Frontend suite | `cd client && npm test` | 17 tests passed | Pass |
| Frontend production build | `cd client && npm run build` | Vite production build completed successfully | Pass |
| Server lint | `cd server && npm run lint` | ESLint completed successfully for server source and tests | Pass |
| Client lint | `cd client && npm run lint` | ESLint completed successfully for client source | Pass |
| Server format check | `cd server && npm run format:check` | 8 existing backend files still fail Prettier; newly added reminder service/test files are formatted | Existing formatting mismatches |
| Docker Compose configuration | `docker compose config --quiet` | Compose config parsed successfully with placeholder JWT and SMTP environment values | Pass |
| Local Compose runtime | `docker compose up --build -d`, frontend/API health probes, and `docker compose ps` | Frontend returned 200, API health returned `{"status":"ok"}`, and client/server/MongoDB reported healthy; existing MongoDB volume remained mounted | Pass |
| Production dependency audit | `cd server && npm audit --omit=dev` | Reported 2 critical advisories in the existing Mongoose/MongoDB driver dependency chain; npm proposed a breaking Mongoose 9 upgrade, which was not applied | Findings |
| Changed-file formatting | Prettier checks for modified client and server files | All changed JavaScript, JSX, and CSS files pass | Pass |
| Client format check | `cd client && npm run format:check` | The existing workspace report records 8 formatting mismatches; not rerun after final edits | Existing formatting mismatches |
| CI execution | GitHub Actions | Workflow was added, but no remote run was available | Not executed |

No test used a production database or real Gmail credentials. Backend tests use MongoMemoryServer; the reminder test sends messages to a local in-process SMTP server. MongoDB connections, the SMTP server, and the memory server are closed after the suite.

## Backend scenarios

| Test ID | Module | Input/scenario | Expected result | Actual result | Status | Related file |
| --- | --- | --- | --- | --- | --- | --- |
| BE-01 | API | Create valid monthly subscription | 201 and stored normalized fields | Pass | Pass | `server/test/api.test.js` |
| BE-02 | API | Missing fields, blank name, zero/negative/non-finite amount | 400 | Pass | Pass | `server/test/api.test.js` |
| BE-03 | API | Unsupported cycle and invalid/non-date-only renewal date | 400 | Pass | Pass | `server/test/api.test.js` |
| BE-04 | API | Amount at and above INR 10,000,000 maximum | Maximum accepted, greater rejected | Pass | Pass | `server/test/api.test.js` |
| BE-05 | API | `_id`, timestamps, owner fields, `$set`, unknown field | 400 | Pass | Pass | `server/test/api.test.js` |
| BE-06 | API | Empty owned-subscription list | Empty items and zero total | Pass | Pass | `server/test/api.test.js` |
| BE-07 | Auth | Subscription request without token | 401 for list/create/update/delete | Pass | Pass | `server/test/api.test.js` |
| BE-08 | Auth | Register normalized new email/password | 201, token/user, no password hash in response | Pass | Pass | `server/test/api.test.js` |
| BE-09 | Auth | Duplicate email, short password, invalid email, protected field | 409 or 400 as applicable | Pass | Pass | `server/test/api.test.js` |
| BE-10 | Auth | Correct and incorrect credentials; `/me` with valid token | Valid login/current user; wrong password 401 | Pass | Pass | `server/test/api.test.js` |
| BE-11 | Auth | Missing, invalid, expired token | 401; expiry has `TOKEN_EXPIRED` code | Pass | Pass | `server/test/api.test.js` |
| BE-12 | Ownership | User B lists/updates/deletes User A subscription | Empty list and 404 for foreign mutation; User A total unchanged | Pass | Pass | `server/test/api.test.js` |
| BE-13 | Ownership | Legacy record with no owner | Hidden from every user's list and totals | Pass | Pass | `server/test/api.test.js` |
| BE-14 | Sorting | Multiple renewal dates, default asc and `sort=desc` | Correct requested order; unsupported order 400 | Pass | Pass | `server/test/api.test.js` |
| BE-15 | Sorting | Same renewal date | Stable `_id` tie-break ordering | Pass | Pass | `server/test/api.test.js` |
| BE-16 | Totals | Monthly 10.01 and yearly 12.35 | Monthly equivalent rounded to 11.04 | Pass | Pass | `server/test/api.test.js` |
| BE-17 | Totals | Monthly 0.01 and maximum yearly amount | Correct two-decimal result 833333.34 | Pass | Pass | `server/test/api.test.js` |
| BE-18 | Update | Full update then amount-only update | Updated data returned and other fields retained | Pass | Pass | `server/test/api.test.js` |
| BE-19 | Update | Empty update, invalid values, protected fields | 400 | Pass | Pass | `server/test/api.test.js` |
| BE-20 | Resource errors | Valid missing ID and malformed ObjectId | 404 and 400 respectively | Pass | Pass | `server/test/api.test.js` |
| BE-21 | Delete | Delete monthly and yearly records | 204, removed in MongoDB, total recalculated | Pass | Pass | `server/test/api.test.js` |
| BE-22 | Parsing | Malformed JSON | 400 | Pass | Pass | `server/test/api.test.js` |
| BE-23 | Environment | Valid defaults and maximum valid port | Parsed config returned | Pass | Pass | `server/test/env.test.js` |
| BE-24 | Environment | Invalid port, mode, URI, origin, short JWT secret | Configuration rejected | Pass | Pass | `server/test/env.test.js` |
| BE-25 | Shutdown | Close server before MongoDB disconnect; duplicate signal | One close, one disconnect, ordered events | Pass | Pass | `server/test/gracefulShutdown.test.js` |
| BE-26 | Shutdown | Active request timeout | Force-close invoked | Pass | Pass | `server/test/gracefulShutdown.test.js` |
| BE-27 | Health | Unauthenticated API health request | 200 health response | Pass | Pass | `server/test/api.test.js` |
| BE-28 | Reminders | Separate absolute reminder date-times on subscriptions | Each due subscription sends only when its own reminder time is reached | Pass | Pass | `server/test/reminder.test.js` |
| BE-29 | Email | Multiple subscription-specific reminders sent through local SMTP; repeat scheduler run | Correct recipient/date/time for each email; successful sends are not duplicated | Pass | Pass | `server/test/reminder.test.js` |
| BE-30 | Email | SMTP delivery failure then retry | Failed reminder remains eligible and is sent on retry | Pass | Pass | `server/test/reminder.test.js` |
| BE-31 | Subscription reminders | Backfill existing subscriptions with a default schedule | Future reminders are set; past and previously sent reminders are not resent | Pass | Pass | `server/test/reminder.test.js` |
| BE-32 | API | Set a reminder at 7:36 PM Asia/Kolkata and submit malformed or sub-minute timestamps | Minute-precise schedule is accepted; invalid ISO timestamps are rejected | Pass | Pass | `server/test/api.test.js` |

## Frontend scenarios

| Test ID | Module | Input/scenario | Expected result | Actual result | Status | Related file |
| --- | --- | --- | --- | --- | --- | --- |
| FE-01 | App | Delayed initial list response | Loading shown, then list/total/today status | Pass | Pass | `client/src/App.test.jsx` |
| FE-02 | App | Empty API response | Empty state shown | Pass | Pass | `client/src/App.test.jsx` |
| FE-03 | Form | Valid add form | POST, updated total/list, form reset | Pass | Pass | `client/src/App.test.jsx` |
| FE-04 | Form | Missing required field | Native form validation prevents invalid submit | Pass | Pass | `client/src/App.test.jsx` |
| FE-05 | Edit | Change amount on existing subscription | PUT includes only allowed fields and refreshed record appears | Pass | Pass | `client/src/App.test.jsx` |
| FE-06 | Delete | Cancel and confirm browser confirmation | Cancel makes no request; confirmed delete removes item | Pass | Pass | `client/src/App.test.jsx` |
| FE-07 | Error state | API mutation rejects | Error displayed and button becomes usable again | Pass | Pass | `client/src/App.test.jsx` |
| FE-08 | Busy state | Rapid duplicate create clicks | Only one POST while pending | Pass | Pass | `client/src/App.test.jsx` |
| FE-09 | Request lifecycle | StrictMode double effect and out-of-order results | Aborted/stale response ignored | Pass | Pass | `client/src/App.test.jsx` |
| FE-10 | Dates | Valid leap day, impossible/malformed values | Strict calendar-date validation | Pass | Pass | `client/src/utils/dateUtils.test.js` |
| FE-11 | Dates | UTC parse/format and date-only input | Stable `YYYY-MM-DD` output | Pass | Pass | `client/src/utils/dateUtils.test.js` |
| FE-12 | Dates | Month/year/leap-year/DST boundaries | Integer calendar-day differences | Pass | Pass | `client/src/utils/dateUtils.test.js` |
| FE-13 | Dates | Today, future, overdue | Correct renewal status and overdue flag | Pass | Pass | `client/src/utils/dateUtils.test.js` |
| FE-14 | Dates | Impossible renewal passed to calculation | Explicit `RangeError` | Pass | Pass | `client/src/utils/dateUtils.test.js` |
| FE-15 | Auth UI | Login success, private view, sign out | Protected view only after token; sign out returns to login | Pass | Pass | `client/src/pages/AuthPage.test.jsx` |
| FE-16 | Auth UI | Registration success | Registration request succeeds and protected view appears | Pass | Pass | `client/src/pages/AuthPage.test.jsx` |
| FE-17 | Subscription form | Set a custom date and time including 7:36 PM for one subscription's reminder | Minute-precise schedule is converted and sent to the API | Pass | Pass | `client/src/App.test.jsx` |

## Formula and interpretation

The only supported billing cycles are monthly and yearly. Monthly contributes `amount`; yearly contributes `amount / 12`; the total is the sum of those monthly equivalents rounded to two decimal places. The application currently uses INR only, so no currencies are combined.
