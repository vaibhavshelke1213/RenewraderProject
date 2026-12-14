# Code0 development activities

The [development log](code0-experience.md) records how the Code0 VS Code extension assisted with these changes. The checks below are reproducible automated checks from a separate review. The log does not establish which checks the candidate performed personally.

| Task | Code0 contribution and outcome | How to verify |
| --- | --- | --- |
| Calendar dates | Added strict date parsing and calendar-day arithmetic to avoid shifting renewal dates across time zones. | Run the client tests in `src/utils/dateUtils.test.js`. They accept 29 February 2024 and reject 29 February 2023. |
| Request handling | Added cancellation, stale response handling and guards against duplicate submissions. | The client tests in `src/App.test.jsx` simulate a pending create request, stale responses and a failed mutation. Check that a second submission is blocked and the form becomes available after failure. |
| Account isolation | Added token authentication and owner-scoped subscription operations. | The server tests in `test/api.test.js` use two users and check that one cannot list, change or delete the other's records. |
| Regression testing | Expanded API tests and added React Testing Library coverage for subscription workflows. | Run `npm test` in each package. Check creation, updates, deletion, monthly totals and invalid inputs against the assertions in the API and dashboard suites. |
| Startup and shutdown | Separated environment validation and graceful shutdown logic from the HTTP handlers. | Run `node --test test/env.test.js test/gracefulShutdown.test.js` from the server directory to check configuration rejection and resource cleanup. |

See the [test report](TESTING_REPORT.md) for local results and limitations.
