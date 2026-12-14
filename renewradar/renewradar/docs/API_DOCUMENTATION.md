# RenewRadar REST API

## Base URL and conventions

- Local development API: `http://localhost:5000`
- Docker Compose browser-facing API: `http://localhost:8080/api` through Nginx.
- JSON request bodies use `Content-Type: application/json`.
- Protected routes require `Authorization: Bearer <JWT>`.
- Times in reminder timestamps are ISO UTC; renewal calendar dates use `YYYY-MM-DD`.

## Health

### `GET /api/health`

No authentication required. Used by the Compose server health check.

**200 response**

```json
{ "status": "ok" }
```

## Authentication

Registration and login are rate limited to 10 attempts per 15-minute window. Authentication tokens use HS256, a one-hour expiry, and fixed issuer/audience values.

### `POST /api/auth/register`

Create an account. Body fields: `name` (1–60 characters), `email` (valid email, maximum 254 characters), and `password` (at least 8 characters and at most 72 UTF-8 bytes). Unexpected fields are rejected.

**Request**

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "password": "replace-with-a-private-password"
}
```

**201 response**

```json
{
  "user": {
    "id": "665f1a2b3c4d5e6f7890abcd",
    "name": "Asha Rao",
    "email": "asha@example.com"
  },
  "token": "<signed-jwt>"
}
```

The example token and identifier are illustrative placeholders, not actual credentials.

### `POST /api/auth/login`

**Request**

```json
{
  "email": "asha@example.com",
  "password": "replace-with-a-private-password"
}
```

**200 response:** same `user` and `token` shape as registration.

### `GET /api/auth/me`

Requires a bearer token.

**200 response**

```json
{
  "user": {
    "id": "665f1a2b3c4d5e6f7890abcd",
    "name": "Asha Rao",
    "email": "asha@example.com"
  }
}
```

The current frontend uses the returned registration/login response for its in-memory session; `/me` is implemented as an API endpoint.

## Subscriptions

All subscription endpoints require authentication. The server takes ownership from the verified JWT subject; `ownerId` is not accepted as a client-controlled field.

### `GET /api/subscriptions?sort=asc`

`sort` is optional and accepts `asc` (default) or `desc`. Sort order is by renewal date with `_id` as a stable tie breaker.

**200 response**

```json
{
  "items": [
    {
      "_id": "665f1a2b3c4d5e6f7890abcd",
      "ownerId": "665f0a1b2c3d4e5f6789abcd",
      "name": "Video service",
      "amount": 199,
      "cycle": "monthly",
      "nextRenewal": "2026-07-12T00:00:00.000Z",
      "reminderAt": "2026-07-10T03:30:00.000Z",
      "createdAt": "2026-06-12T10:00:00.000Z",
      "updatedAt": "2026-06-12T10:00:00.000Z"
    }
  ],
  "monthlyTotal": 199
}
```

`reminderSentFor` is excluded from normal document serialization. The monthly total sums monthly amounts and one-twelfth of yearly amounts, then rounds to two decimal places.

### `POST /api/subscriptions`

Required: `name`, `amount`, and `nextRenewal`. Optional: `cycle` (defaults to `monthly`), `reminderAt` (defaults to two days before renewal at 03:30 UTC). Only allowlisted fields are accepted.

**Request**

```json
{
  "name": "Cloud storage",
  "amount": 1200,
  "cycle": "yearly",
  "nextRenewal": "2026-08-01"
}
```

**201 response:** the created subscription document, including `_id`, server-assigned `ownerId`, generated `reminderAt`, and timestamps.

### `PUT /api/subscriptions/:id`

Partial update. At least one allowed field must be provided. Unknown/protected fields are rejected. Supplying a new `nextRenewal` without `reminderAt` recalculates the default reminder schedule.

**Request**

```json
{ "amount": 1299, "cycle": "yearly" }
```

**200 response:** updated subscription document.

### `DELETE /api/subscriptions/:id`

Deletes only a subscription owned by the authenticated user.

**204 response:** empty body.

## Error responses

Known input and resource failures return JSON. Examples:

```json
{ "error": "Sort must be asc or desc" }
```

Validation errors may also include a machine-readable `code`, for example:

```json
{
  "error": "Amount must be a finite number above 0",
  "code": "VALIDATION_ERROR"
}
```

| Status | Meaning / common cases |
| --- | --- |
| 400 | Invalid input, sort, ID, malformed JSON, Mongoose validation |
| 401 | Missing, invalid, expired token; invalid credentials |
| 404 | Unknown API route or subscription not found for this owner |
| 409 | Duplicate registration email |
| 413 | Request body exceeds 10 KB |
| 429 | Registration/login rate limit exceeded |
| 500 | Unexpected internal error or authentication configuration failure |

Foreign-owned subscriptions return 404 from update/delete rather than disclosing their existence.

## Operational notes

- Request bodies are limited to 10 KB.
- CORS allows the configured `FRONTEND_ORIGIN`.
- Express does not trust forwarded proxy headers by default.
- API route implementations are declared in `server/src/app.js` and `server/src/routes/authRoutes.js`.
