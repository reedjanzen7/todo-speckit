# API Reference

**Status:** Feature 1 auth routes, plus the authenticated list read used to prove a session.

Base path: `/todo` (see `backend/server.js`). Feature 2 adds list create, rename, and delete. Feature 1 does not expose a todo-item API or a full dashboard.

## Auth

Protected routes require `Authorization: Bearer <token>`. The token must match a non-expired `sessions` row. `authenticate` sets `req.user = { id, role }`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and a 24-hour session |
| `POST` | `/todo/login` | No | Authenticate with username and password; reuse a non-expired session when one exists |
| `POST` | `/todo/logout` | Yes | Delete the current session row |
| `GET` | `/todo/lists` | Yes | Return lists whose `userId` is `req.user.id` |

## Register

`POST /todo/register`

```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jdoe@example.com",
  "username": "jdoe",
  "password": "password123"
}
```

Success `201` (password hash is never included):

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

| Condition | Status | Body |
|-----------|--------|------|
| Missing email | `400` | `{ "message": "Email is required." }` |
| Invalid email format | `400` | `{ "message": "Enter a valid email address." }` |
| Password shorter than 8 characters | `400` | `{ "message": "Password must be at least 8 characters." }` |
| Duplicate username | `400` | `{ "message": "Username is already taken." }` |
| Duplicate email | `400` | `{ "message": "Email is already registered." }` |

Other blank required fields return `400` with `{ "message": "<Field> is required." }`. `role` from the body is ignored; new users are `worker`.

## Login

`POST /todo/login`

```json
{
  "username": "jdoe",
  "password": "password123"
}
```

Success `200` uses the same user payload as register. Username is trimmed and lowercased. Wrong username and wrong password both return `401` `{ "message": "Invalid username or password." }`. Blank username or password returns `400` with `Username is required.` or `Password is required.`

A second login for the same user returns the existing token while `expirationDate` is still in the future.

## Logout

`POST /todo/logout` with `Authorization: Bearer <token>`.

Success `200`: `{ "message": "Signed out." }`. The session row is deleted. A later request with that token returns `401`.

## Lists read

`GET /todo/lists`

Success `200`: a JSON array of lists owned by the caller (possibly empty). Each item includes `id`, `name`, `userId`, `createdAt`, and `updatedAt`. Another user's lists are omitted.

Missing, expired, or unknown tokens return `401` `{ "message": "Unauthorized! ..." }`.

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout | Feature 1 |
| `GET /todo/lists` (owned rows only) | Feature 1 |
| List create, rename, delete | Feature 2 |
