# Data Model Reference

**Status:** Features 1–5 — users, sessions, lists, todos with optional due dates, and profile updates.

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
| `role` | STRING(20) | Required; default `worker`; not changed by profile update |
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

### `todos`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; removed when the list is deleted |
| `title` | STRING(255) | Required; trimmed; max 255 characters |
| `completed` | BOOLEAN | Required; default `false` |
| `dueDate` | DATEONLY | Nullable; calendar date `YYYY-MM-DD`; omitted on create means none |
| `userId` | INTEGER FK | Required; references `users.id`; set from the authenticated user on create |
| `createdAt` | DATE | Sequelize timestamp |
| `updatedAt` | DATE | Sequelize timestamp |

## Associations

- `User hasMany Session` (`sessions.userId`)
- `Session belongsTo User`
- `User hasMany List` (`lists.userId`)
- `List belongsTo User`
- `List hasMany Todo` (`todos.listId`, delete cascades)
- `Todo belongsTo List`
- `User hasMany Todo` (`todos.userId`)
- `Todo belongsTo User`

## Feature provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` | Feature 2 |
| `todos` | Feature 3 |
| Todo `dueDate` | Feature 5 |
