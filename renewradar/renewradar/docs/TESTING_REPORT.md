# RenewRadar Testing and Quality Report

## Scope and reproducibility

This report records commands approved for and actually run during the current documentation task. Test results are local results; they do not prove a remote GitHub Actions run. Tests do not use production accounts or a production database.

## Submission review on 14 December 2026

On Linux with Node.js 24, all 17 frontend tests passed. The client build, both lint checks and both formatting checks passed after formatting two server files. All four tests in `test/env.test.js` and `test/gracefulShutdown.test.js` passed. The temporary MongoDB process failed to start in the review environment, so this review could not reproduce the full backend result below. The last published CI run for `b18811a` failed. A new remote run is needed to verify the changes.

## Earlier local verification results

| Check | Command | Result |
| --- | --- | --- |
| Backend tests | `npm test` from `server` | 31 tests passed, 0 failed |
| Frontend tests | `npm test` from `client` | 17 tests passed, 0 failed |
| Backend lint | `npm run lint` from `server` | Passed |
| Frontend lint | `npm run lint` from `client` | Passed |
| Frontend production build | `npm run build` from `client` | Passed; Vite produced `dist/index.html` and bundled assets |
| Compose configuration | `docker compose config` from project root | Passed; Compose rendered the resolved environment, including the JWT secret |
| Compose runtime | `docker compose ps` from project root | Not verified in this run: Docker Desktop Linux engine pipe was unavailable |
| Sensitive-file ignore review | Git status and tracked-file listing commands | No matching secrets/keys/credentials/node_modules were listed as tracked; root and server `.env`, dependency folders, and build output appeared ignored |

Commands were run on 2026-12-14. The earlier local deployment report from 2026-12-13 recorded the Compose client, server, and MongoDB as healthy; the current run could not re-check live container status because Docker was unavailable.

## Existing automated coverage (from inspected test files)

Backend tests in `server/test/` cover:

- Authentication registration, login, current user, invalid/expired tokens, and ownership boundaries.
- Subscription CRUD, sorting, validation, monthly totals, malformed requests, and health route.
- Environment validation and graceful shutdown behavior.
- Renewal reminder scheduling, SMTP behavior, retry behavior, and reminder backfill.

Frontend tests in `client/src/` cover:

- Dashboard loading, empty, create/edit/delete, validation, error, and busy states.
- Login/register/sign-out interactions.
- Date-only parsing, formatting, and renewal-date calculations.

Use the scripts declared in each package manifest:

```powershell
cd server
npm test
npm run lint

cd ../client
npm test
npm run lint
npm run build
```

## Manual review observations

- Compose health checks exist for MongoDB, the API, and the client.
- Compose keeps MongoDB and API ports internal; only the client is published to the host.
- The project has a prior `docs/testing-report.md` that records historical test and quality outcomes. It is not a substitute for the fresh results above.
- The GitHub Actions workflow is at the repository-level `.github/workflows/ci.yml`; a local command does not establish that the remote workflow passed.

## Security and Git hygiene verification

The repository `.gitignore` patterns exclude `.env` files, PEM and key files, credential/secret JSON files, `node_modules`, and common build/test outputs. The tracked-file check returned no matching tracked paths. Git status showed the root and server `.env` files, dependencies, and frontend build output as ignored. No secret values are reproduced in this report.

**Important:** `docker compose config` resolves environment variables and prints their values. Its output included the configured JWT secret during this run. Do not share that output; rotate the JWT secret in the local environment before any public assessment or log sharing, which invalidates existing tokens.

## Findings and follow-up

- Record any failed check exactly and investigate before treating the project as ready for submission.
- The Compose config check passed, but live container status was unavailable because Docker Desktop's Linux engine pipe could not be opened.
- Rotate the JWT secret because resolved Compose output printed its value.
- Independently verify the UI in a browser and confirm the screenshot depicts the final version.
- The earlier local run did not check GitHub Actions.
