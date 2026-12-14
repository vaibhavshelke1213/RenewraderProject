# Docker Deployment

## Services and ports

The root `compose.yaml` defines three services:

| Service | Image/build | Network access | Health |
| --- | --- | --- | --- |
| `client` | Built from `client/Dockerfile`; Nginx serves the Vite production bundle | Host port 8080 by default, configurable with `APP_PORT` | HTTP probe for `/` |
| `server` | Built from `server/Dockerfile`; Node/Express | Internal port 5000 only | HTTP probe for `/api/health` |
| `mongo` | `mongo:8.0` | Internal port 27017 only | `mongosh` ping |

MongoDB data is held in the named `mongo-data` volume. The browser sends `/api` requests to the client container; Nginx proxies them to the API service. The server connects to MongoDB over the Compose network using the service name `mongo`.

## Requirements

- Docker Desktop or Docker Engine with Docker Compose v2.
- A unique `JWT_SECRET` of at least 32 characters.
- Port 8080 free on the host, or configure a different `APP_PORT`.

## Configure and start

From `renewradar/renewradar`, create a root Compose environment file if none exists:

```powershell
Copy-Item .env.docker.example .env
```

If `.env` already exists, preserve it and edit it instead of overwriting it. Generate a random secret locally, for example:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set that value as `JWT_SECRET` in `.env`. For a local browser, keep `FRONTEND_ORIGIN=http://localhost:8080`. `APP_PORT=8080` is the default. Set an exact deployed frontend origin if serving the client on a different host or port.

Start the app:

```powershell
docker compose config
docker compose up --build -d
docker compose ps
```

Open `http://localhost:8080`, or `http://localhost:<APP_PORT>` if changed. `docker compose ps` should show MongoDB and API healthy and the client healthy after the checks complete.

## Optional email reminders

Without both `SMTP_USER` and `SMTP_APP_PASSWORD`, email reminders are disabled and the server logs a warning. To enable them, configure SMTP host, port, secure mode, credentials, and sender in the root `.env`. Do not put credentials in the Compose file or commit `.env`. Configure a real SMTP provider before expecting email delivery.

The server process checks due reminders on a schedule when SMTP is configured. Do not assume reminders are active merely because the application containers are healthy.

## Stop and retain data

```powershell
docker compose down
```

This stops and removes the containers but retains the `mongo-data` volume. **Do not use `docker compose down -v` unless you intend to permanently delete the Compose database volume.**

## Troubleshooting

- **Host port 8080 unavailable:** Set a free host port in `APP_PORT`; the container still listens on port 80.
- **Host MongoDB port 27017 conflict:** Compose does not publish MongoDB's port to the host. A separate local MongoDB container is unnecessary for this Compose deployment.
- **Client waits for API:** Check `docker compose ps`; Compose gates startup on MongoDB and API health checks.
- **Invalid configuration:** Run `docker compose config` and check `JWT_SECRET`, origin, and port settings. This command prints resolved environment values, including secrets; do not share its output without redaction.
- **Data looks empty:** The Compose service uses its own `mongo-data` volume; it does not automatically use another MongoDB container's volume or host database.

## Production caveats

Compose is a single-host setup. It does not configure TLS, reverse-proxy hardening, automated backups, high availability, secret-manager integration, or external monitoring. Use HTTPS through a trusted reverse proxy and keep MongoDB and the API off public host ports. Configure Express proxy trust narrowly if deploying behind a trusted proxy.
