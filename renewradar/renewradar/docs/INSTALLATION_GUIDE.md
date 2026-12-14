# RenewRadar Installation Guide

## Prerequisites

- Node.js 22 recommended (the Docker images use Node 22); Node.js 20 or newer is needed for the project's modern JavaScript syntax and runtime APIs.
- npm (ships with Node.js).
- MongoDB reachable by the API, unless using Docker Compose.
- Git for cloning the repository.

## Local setup

Run commands from the `renewradar/renewradar` project directory.

1. Install server dependencies:

   ```powershell
   cd server
   npm ci
   Copy-Item .env.example .env
   ```

2. Edit `server/.env`. Set a private JWT secret with at least 32 characters and configure the MongoDB URI for the MongoDB instance you will use.

3. In a terminal, start the API:

   ```powershell
   cd server
   npm run dev
   ```

4. In a second terminal, install frontend dependencies and configure its environment:

   ```powershell
   cd client
   npm ci
   Copy-Item .env.example .env
   npm run dev
   ```

5. Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000` in development.

Run the API and frontend in separate terminals. The server start script uses Node's `--env-file=.env` option. Do not commit the generated `.env` files.

## Configuration files

- `server/.env.example`: API, database, CORS origin, JWT, and optional SMTP variables.
- `client/.env.example`: API base URL and request timeout.
- `.env.docker.example`: root Compose configuration values.

See [Docker Deployment](DOCKER_DEPLOYMENT.md) for Compose use and [API Documentation](API_DOCUMENTATION.md) for HTTP contracts.

## Troubleshooting

- **MongoDB connection refused:** Check that MongoDB is running and `MONGO_URI` points to the host/port reachable from Node. For a container mapped to port 27018 on the host, use a URI such as `mongodb://127.0.0.1:27018/renewradar` for non-container local development.
- **JWT configuration error:** Set `JWT_SECRET` to a non-placeholder value of at least 32 characters.
- **CORS error:** `FRONTEND_ORIGIN` must exactly match the browser origin (scheme, host, and port, without a path).
- **PowerShell blocks npm scripts:** Use `npm.cmd` instead of `npm` if local execution policy blocks `npm.ps1`.
- **API base URL:** The Vite development proxy targets `http://localhost:5000`; the Compose Nginx proxy targets the internal `server:5000` service.
