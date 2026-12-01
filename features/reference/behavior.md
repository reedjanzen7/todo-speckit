# Behavior & Rules Reference

**Living snapshot** of product rules implemented with Feature 1.

These files answer: *"What rules does the app enforce right now?"*  
They do **not** authorize new scope — implement only from `features/feature-*.md`.

| File | Role |
|------|------|
| [api.md](./api.md) | Routes / payloads |
| [data-model.md](./data-model.md) | Tables / columns |
| **This file** | Ownership, validation, session, and UI rules |

## Auth

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Sign-in is username + password. Username is trimmed and stored lowercase. | `auth.controller` login/register | Feature 1 |
| Passwords are hashed with bcrypt, `SALT_ROUNDS = 10`, and never returned. | `auth.controller`; User `defaultScope` | Feature 1 |
| New accounts receive role `worker`. A `role` in the request body is ignored. | `users.role` default; register handler | Feature 1 |
| A session is a JWT stored on a `sessions` row and sent as `Authorization: Bearer <token>`. Lifetime is 24 hours. | `issueSession`; `authenticate` | Feature 1 |
| Login reuses one non-expired session for that user instead of issuing another token. | `issueSession` | Feature 1 |
| Logout deletes that session row so the token no longer authenticates. | `POST /todo/logout` | Feature 1 |
| Protected handlers see exactly one user as `req.user.id` (and `req.user.role`). | `authenticate` | Feature 1 |
| Missing, unknown, or expired tokens return `401` with an `Unauthorized!` message. | `authenticate` | Feature 1 |

## Validation

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Registration requires first name, last name, email, username, and password. Blank or whitespace-only values are rejected. | Register form rules and `auth.controller` | Feature 1 |
| Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. Empty: **Email is required.** Bad format: **Enter a valid email address.** | `emailRules` in `frontend/src/config/validation.js`; register controller | Feature 1 |
| Password must be at least 8 characters: **Password must be at least 8 characters.** | Register form and controller | Feature 1 |
| Confirm password must match: **Passwords do not match.** This check is client-only. | Register form | Feature 1 |
| Duplicate username → `400` **Username is already taken.** Duplicate email → `400` **Email is already registered.** | `auth.controller` | Feature 1 |
| Wrong username or password → `401` **Invalid username or password.** | `auth.controller` | Feature 1 |
| Login fields: **Username is required.** / **Password is required.** | Login form and controller | Feature 1 |
| Invalid client fields block the API call. | Login and Register `v-form` validate | Feature 1 |

## Ownership

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| `GET /todo/lists` returns only rows with `userId = req.user.id`. | `list.controller` `findAll` | Feature 1 |
| No auth response includes another user's profile or session. | register/login payload | Feature 1 |

## Client session

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| The login/register payload is stored in `localStorage` under `user`. | `Utils.setStore` | Feature 1 |
| Authenticated axios calls attach `Authorization: Bearer <token>` from that store. | `services.js` request interceptor | Feature 1 |
| A `401` or `Unauthorized` response clears `user` and sends the browser to login. | `services.js` response interceptor | Feature 1 |
| A route other than login or register, with no `user` in storage, redirects to login. | `router.beforeEach` | Feature 1 |
| A stored session visiting login redirects to home. | `router.beforeEach` | Feature 1 |
| After register or login the browser opens home. Sign out calls logout, removes `user`, and opens login. | Login, Register, Home | Feature 1 |
| Home is a full-screen placeholder: **Welcome, {first name}** and a **Sign out** button. No `MenuBar`. | `Home.vue`, `App.vue` | Feature 1 |
| Failed login or register shows the server message in `<v-alert type="error">`. | Login and Register views | Feature 1 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Registration, login, logout, session persistence, route guard | Feature 1 |
| Owned-list read | Feature 1 |
| List editing, dashboard, `MenuBar` | Feature 2 |
