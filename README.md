# Task Server

[![Tests](https://github.com/iamasadabbas/task-server/actions/workflows/test.yml/badge.svg)](https://github.com/iamasadabbas/task-server/actions/workflows/test.yml)

REST API for running projects with three roles: admins, moderators who own projects, and users who work on tasks. When a user finishes a task they file a resolution ticket, and a moderator verifies or rejects it.

Built with Node.js, Express 5, MongoDB (Mongoose) and JWT. The React frontend is in [iamasadabbas/client](https://github.com/iamasadabbas/client).

## Who can do what

| | Admin | Moderator | User |
|---|---|---|---|
| Projects | All | Create, and manage their own | See projects they have tasks in |
| Tasks | All | Manage tasks in their own projects | See their own, change status |
| Tickets | View, verify, reject | View, verify, reject | File and see their own |
| Accounts | View, edit, change roles, delete | See names and emails of users | View and edit their own |

## Access control: what was wrong and how it was fixed

A review of the first version of this API found that roles were checked on the way in, but request bodies were trusted. Each fix has a test in [`test/access-control.test.js`](test/access-control.test.js).

| Problem | Fix |
|---|---|
| Anyone could sign up with `"role": "admin"` | Sign-up always creates a normal user |
| Users could promote themselves by updating their profile | Updates copy an allowlist of fields; only admins can change a role |
| A profile update could store a plain-text password | Passwords are not accepted by update routes |
| Moderators could edit tasks in other moderators' projects | Project ownership is checked before every task change |
| Any signed-in user could read any account | Users can only read their own |

## Run it locally

You need Node.js 20.19 or later and a MongoDB server.

```bash
git clone https://github.com/iamasadabbas/task-server.git
cd task-server
npm install
cp .env.example .env      # then set JWT_SECRET to a long random string
npm run dev               # http://localhost:5000
```

Sign-up only creates normal users, so create the first admin from the command line:

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' npm run create-admin
```

## Tests

```bash
npm test
```

The tests run against a real MongoDB database called `task-server-test` on `localhost:27017`, and they delete its contents. Set `MONGODB_TEST_URI` to use another one.

## Configuration

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string (required) |
| `JWT_SECRET` | Signs login tokens (required) |
| `JWT_EXPIRE` | How long a login lasts, for example `7d` |
| `CORS_ORIGIN` | Address of the frontend, default `http://localhost:3000` |
| `PORT` | Default `5000` |

## API

Every route except sign-up and login needs an `Authorization: Bearer <token>` header.

| Area | Routes |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET /api/users`, `GET` `PUT` `DELETE /api/users/:id`, `GET` `PUT /api/users/profile` |
| Projects | `GET` `POST /api/projects`, `GET` `PUT` `DELETE /api/projects/:id`, `GET /api/projects/:id/tasks` |
| Tasks | `GET` `POST /api/tasks`, `GET` `PUT` `DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/assign`, `PATCH /api/tasks/:id/status` |
| Tickets | `GET` `POST /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id/verify`, `PATCH /api/tickets/:id/reject`, `GET /api/tickets/user/:userId`, `GET /api/tickets/task/:taskId` |
| Analytics | `GET /api/analytics/overview`, `/projects/:id`, `/users/:id`, `/moderator/:id`, `/tickets` |

## Known limits

- A login token stays valid until it expires. There is no logout on the server side.
- Moderators can verify tickets from any project, not only their own.
