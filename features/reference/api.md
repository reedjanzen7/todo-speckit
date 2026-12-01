# API Reference

**Status:** Feature 1 auth, Feature 2 lists, Feature 3 todos, Feature 4 profile, and Feature 5 due dates.

Base path: `/todo` (see `backend/server.js`). Todo items are Feature 3.

## Auth

Protected routes require `Authorization: Bearer <token>`. The token must match a non-expired `sessions` row. `authenticate` sets `req.user = { id, role }`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create a user and a 24-hour session |
| `POST` | `/todo/login` | No | Authenticate with username and password; reuse a non-expired session when one exists |
| `POST` | `/todo/logout` | Yes | Delete the current session row |
| `GET` | `/todo/lists` | Yes | Return the caller's lists, ordered by name |
| `POST` | `/todo/lists` | Yes | Create a list owned by the caller |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the caller |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller and its todos |
| `GET` | `/todo/lists/:listId/todos` | Yes | Return the caller's todos in an owned list |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Update an owned todo's title, completed flag, and/or due date |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo |
| `GET` | `/todo/users/:id` | Yes | Fetch the signed-in user's own profile |
| `PUT` | `/todo/users/:id` | Yes | Update the signed-in user's own profile |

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

## Lists

Every list route requires a session. `userId` in a request body is ignored. Reads, renames, and deletes include `userId: req.user.id`. A list owned by someone else returns `404` `{ "message": "List with id=<id> not found." }`, never `403`. An id that is not a number returns `400` `{ "message": "List id must be a number." }`. Missing or invalid tokens return `401` `{ "message": "Unauthorized! ..." }`.

`GET /todo/lists` returns `200` and a JSON array of the caller's lists, sorted A–Z by `name`. The array may be empty.

`POST /todo/lists`

```json
{ "name": "Groceries" }
```

Success `201`:

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

The saved `userId` is `req.user.id`. Blank names return `400` `{ "message": "List name is required." }`. Names longer than 100 characters return `400` `{ "message": "List name must be 100 characters or fewer." }`. Names are trimmed before save.

`PUT /todo/lists/:listId` uses the same name rules and returns `200` with the updated list object.

`DELETE /todo/lists/:listId` returns `200` `{ "message": "List deleted." }`. Todos in that list are deleted with it.

## Todos

Todo routes require a session. `userId` and `listId` in a create body are ignored. The parent list must belong to `req.user.id`, or the API returns `404` `{ "message": "List with id=<id> not found." }`. A todo owned by someone else returns `404` `{ "message": "Todo with id=<id> not found." }`.

`GET /todo/lists/:listId/todos` returns `200` and the caller's todos for that list. Incomplete todos come first, then older `createdAt` first.

`POST /todo/lists/:listId/todos`

```json
{ "title": "Buy milk", "dueDate": "2026-07-15" }
```

`dueDate` is optional. Omit it or send `null` for no due date. An invalid date returns `400` `{ "message": "Due date must be a valid date in YYYY-MM-DD format." }`.

Success `201`:

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "dueDate": "2026-07-15",
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

`dueDate` is `null` when it was not set. New todos are `completed: false`. Titles are trimmed. A blank title returns `400` `{ "message": "Todo title is required." }`. A title longer than 255 characters returns `400` `{ "message": "Todo title must be 255 characters or fewer." }`.

`PUT /todo/todos/:id` accepts any combination of `title`, `completed`, and `dueDate`. Sending `dueDate: null` clears it. Omitting `dueDate` leaves the stored date unchanged. The response is `200` with the updated todo. `DELETE /todo/todos/:id` returns `200` `{ "message": "Todo deleted." }`.

## Profile

`GET /todo/users/:id` and `PUT /todo/users/:id` require a session and succeed only when `:id` is `req.user.id`. Another id returns `404` `{ "message": "User with id=<id> not found." }`. The response never includes `password`.

`PUT` body:

```json
{
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "password": "newpassword123"
}
```

`password` is optional. Omit it to keep the current password. A non-empty password shorter than 8 characters returns `400` `{ "message": "Password must be at least 8 characters." }`. Blank required fields return `400`, for example `{ "message": "First name is required." }`. Duplicate username returns `400` `{ "message": "Username is already taken." }`. Duplicate email returns `400` `{ "message": "Email is already registered." }`. `role` is not changed.

Success `200`:

```json
{
  "id": 42,
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "role": "worker",
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

## Conventions

- Flat JSON responses (no `{ success, data }` envelope).
- Errors: `{ "message": "..." }`.
- Authenticated routes: `Authorization: Bearer <token>`.

## Feature provenance

| Area | Introduced |
|------|------------|
| Register, login, logout | Feature 1 |
| List CRUD, alphabetical list responses | Feature 2 |
| Todo items | Feature 3 |
| Todo due dates | Feature 5 |
| Profile read and update | Feature 4 |
