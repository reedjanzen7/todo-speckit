# Data Model Reference

**Status:** Feature 1 users and sessions, plus the Feature 2 `lists` table.

This snapshot matches the models registered in `backend/app/models/index.js`.

## Tables

### `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored trimmed and lowercase |
| `password` | STRING(255) | Required; bcrypt hash only; excluded by the User `defaultScope` |
| `role` | STRING(20) | Required; default `worker` |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

### `sessions`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING(512) | Required; JWT also stored server-side |
| `email` | STRING | Required; copied from the user at session creation |
| `expirationDate` | DATE | Required; 24 hours after creation |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

### `lists`

Owned lists. `name` is trimmed and limited to 100 characters by the API. `userId` is set from the authenticated user on create and is not changed later.

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

## Associations

- `User hasMany Session` (`sessions.userId`)
- `Session belongsTo User`
- `User hasMany List` (`lists.userId`)
- `List belongsTo User`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` | Feature 2 |
