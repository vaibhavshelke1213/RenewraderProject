# RenewRadar Database Design

## Database

RenewRadar uses MongoDB. Mongoose defines the application schemas and issues queries. The local Compose configuration connects the API to `mongodb://mongo:27017/renewradar`; local non-container development defaults to `mongodb://127.0.0.1:27017/renewradar`.

## Collections

### `users`

Defined in `server/src/models/User.js`.

| Field | Type | Constraints / behavior |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB-generated document identifier |
| `name` | String | Required, trimmed, maximum 60 characters |
| `email` | String | Required, trimmed, lowercased, maximum 254 characters, unique |
| `passwordHash` | String | Required; excluded from normal Mongoose queries (`select: false`) |
| `createdAt` | Date | Added by Mongoose timestamps |
| `updatedAt` | Date | Added by Mongoose timestamps |

Passwords are hashed with bcryptjs (12 salt rounds) before persistence. API responses expose a public user summary (`id`, `name`, and `email`), not `passwordHash`.

### `subscriptions`

Defined in `server/src/model.js`.

| Field | Type | Constraints / behavior |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB-generated identifier |
| `ownerId` | ObjectId | Required, indexed, references `User`; derived from verified JWT |
| `name` | String | Required, trimmed, maximum 60 characters |
| `amount` | Number | Required; minimum 0.01; maximum INR 10,000,000 |
| `cycle` | String | `monthly` or `yearly`; defaults to `monthly` |
| `nextRenewal` | Date | Required; API accepts a valid `YYYY-MM-DD` calendar date |
| `reminderAt` | Date | Required, indexed; defaults to two calendar days before renewal at 03:30 UTC |
| `reminderSentFor` | Date | Select-false internal marker used to prevent duplicate reminder delivery |
| `createdAt` | Date | Added by Mongoose timestamps |
| `updatedAt` | Date | Added by Mongoose timestamps |

### Relationships

Each subscription belongs to one user through `ownerId`. A user can own many subscriptions. The schema stores a reference rather than embedding a subscription array in a user document.

```mermaid
erDiagram
  USER ||--o{ SUBSCRIPTION : owns
  USER {
    ObjectId _id
    string name
    string email UK
    string passwordHash
    date createdAt
    date updatedAt
  }
  SUBSCRIPTION {
    ObjectId _id
    ObjectId ownerId FK
    string name
    number amount
    string cycle
    date nextRenewal
    date reminderAt
    date reminderSentFor
    date createdAt
    date updatedAt
  }
```

## Indexes and uniqueness

- `users.email` is unique, enforced by the Mongoose schema.
- `subscriptions.ownerId` is indexed for owner-scoped filtering.
- `subscriptions.reminderAt` is indexed for due reminder lookups.
- `_id` has MongoDB's standard unique index.

## Data validation and ownership

The API allowlists subscription fields (`name`, `amount`, `cycle`, `nextRenewal`, and `reminderAt`), rejects unexpected/protected fields, validates date-only and reminder timestamps, and applies Mongoose schema validation on writes. Queries for list, update, and delete include the authenticated `ownerId`. A request cannot choose a different owner.

## Derived monthly total

The API computes totals at read time:

```text
monthly total = sum(monthly subscription amount)
              + sum(yearly subscription amount / 12)
```

The result is rounded to two decimal places. Amounts are treated as INR; no currency code is stored or converted.

## Reminder dates

When a subscription is created without a custom reminder time, the API calculates a default reminder at 03:30 UTC two calendar days before the renewal date. When SMTP is configured, a scheduled job checks due reminders. The `reminderSentFor` marker is used to prevent re-sending a successful reminder for the same schedule. At startup, a backfill adds missing reminder schedules to existing dated records and avoids marking past or previously sent reminders as newly sendable.

## Legacy data

Existing subscription documents without `ownerId` are not automatically assigned to users. Since ownership cannot be inferred safely, these records remain inaccessible through owner-filtered endpoints. Any migration requires a separately approved ownership decision.

## Backup and retention

Docker Compose persists database files in the `mongo-data` named volume. Compose does not provide automated backups, retention policies, encryption-at-rest configuration, or high availability. Removing the volume with `docker compose down -v` deletes the persisted Compose database data.
