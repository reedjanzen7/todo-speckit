# Data Model Reference

**Status:** Feature 1 schema — users, sessions, and the lists table read by authenticated `GET /todo/lists`.

List create, rename, and delete stay in Feature 2. This snapshot matches the models registered in `backend/app/models/index.js`.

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

Present so a signed-in user can read only their own rows. Feature 2 adds create, rename, and delete.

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
| `lists` read model (`userId` ownership) | Feature 1 (read); writes in Feature 2 |
