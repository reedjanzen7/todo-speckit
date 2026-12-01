# Behavior & Rules Reference

**Living snapshot** of product rules implemented through Feature 5.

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
| `GET /todo/lists` returns only rows with `userId = req.user.id`, sorted A–Z by name. | `list.controller` `findAll` | Feature 2 |
| Create sets `userId` from `req.user.id` and ignores a body `userId`. Ownership never changes. | `list.controller` `create` | Feature 2 |
| Rename and delete use `getAccessibleListOrNull`. Another user's list returns `404`, never `403`, with message `List with id=<id> not found.` | `authorization.js` | Feature 2 |
| List names are trimmed. Empty: **List name is required.** Longer than 100 characters: **List name must be 100 characters or fewer.** | Dashboard form and `list.controller` | Feature 2 |
| Deleting a list deletes its todos. | `List hasMany Todo` `onDelete: CASCADE` | Feature 3 |
| Todos are visible only to their owner. A foreign list returns `404` `List with id=<id> not found.` A foreign todo returns `404` `Todo with id=<id> not found.` | `getAccessibleListOrNull`, `getAccessibleTodoOrNull` | Feature 3 |
| A new todo's `userId` comes from `req.user.id` and its `listId` from the owned parent list. Body `userId` and `listId` are ignored. New todos start incomplete. | `todo.controller` `create` | Feature 3 |
| Todo titles are trimmed. Empty: **Todo title is required.** Longer than 255 characters: **Todo title must be 255 characters or fewer.** | Items dialog and `todo.controller` | Feature 3 |
| Todos are ordered incomplete first, then oldest `createdAt` first. | `todo.controller` `findAll` | Feature 3 |
| No auth response includes another user's profile or session. | register/login payload | Feature 1 |

## Client session

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| The login/register payload is stored in `localStorage` under `user`. | `Utils.setStore` | Feature 1 |
| Authenticated axios calls attach `Authorization: Bearer <token>` from that store. | `services.js` request interceptor | Feature 1 |
| A `401` or `Unauthorized` response clears `user` and sends the browser to login. | `services.js` response interceptor | Feature 1 |
| A route other than login or register, with no `user` in storage, redirects to login. | `router.beforeEach` | Feature 1 |
| A stored session visiting login redirects to home. | `router.beforeEach` | Feature 1 |
| After register or login the browser opens the dashboard. **Log out** is in the profile menu, calls logout, removes `user`, and opens login. The menu bar has no **Sign out** button. | `MenuBar` | Feature 4 |
| The menu bar user icon opens a dropdown with full name, username, email, **Edit Profile**, and **Log out**. | `MenuBar` | Feature 4 |
| Profile edit uses the same email rules as registration. Empty password leaves the current password. A new password must be at least 8 characters and match confirmation: **Passwords do not match.** / **Password must be at least 8 characters.** | Edit Profile dialog and `user.controller` | Feature 4 |
| A user can read and update only their own profile. Another id returns `404` `User with id=<id> not found.` Duplicate username or email returns `400`. Successful save refreshes `localStorage` `user` and keeps the session token. | `getAccessibleUserOrNull`, `MenuBar` | Feature 4 |
| `MenuBar` shows the signed-in user's name inside the profile dropdown and is hidden on login and register. | `App.vue`, `MenuBar.vue` | Feature 4 |
| The dashboard is one lists view titled **My Lists**. Empty copy: **No lists yet. Create your first list.** | `Dashboard.vue` | Feature 2 |
| **+ New List** opens a dialog with **Create** / **Cancel**. Edit and delete are icon actions (**Edit list**, **Delete list**) with rename and confirm dialogs. | `Dashboard.vue` | Feature 2 |
| Each list row has **View items for {name}**. The items dialog is titled **{name} — Items**, with **+ Add Item**, a checkbox, edit, and delete. Empty copy: **No todos in this list yet.** Completed titles are struck through. **+ Add Item** is not on the lists view. | `Dashboard.vue` | Feature 3 |
| A todo due date is optional. The add and edit dialogs use a date field. An empty date means no due date. Clearing it on edit sends `null`. A set date is shown as a calendar date, such as **Jul 15, 2026**. | Items dialog and `todo.controller` | Feature 5 |
| An incomplete todo whose due date is before today in the browser's local calendar shows that date in the error color. A completed todo keeps the date and does not use that styling. | `Dashboard.vue` | Feature 5 |
| An invalid due date returns `400` **Due date must be a valid date in YYYY-MM-DD format.** Omitting `dueDate` on update leaves the stored date unchanged. | `todo.controller` | Feature 5 |
| An empty list name blocks the API call with **List name is required.** A too-long name is sent and the server message is shown in `<v-alert type="error">`. | `Dashboard.vue` | Feature 2 |
| Failed login or register shows the server message in `<v-alert type="error">`. | Login and Register views | Feature 1 |

## Feature provenance

| Area | Introduced |
|------|------------|
| Registration, login, logout, session persistence, route guard | Feature 1 |
| List CRUD, dashboard, `MenuBar` sign-out | Feature 2 |
| Todo items in the list items dialog | Feature 3 |
| Todo due dates | Feature 5 |
| Profile dropdown and edit | Feature 4 |
