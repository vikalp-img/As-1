# Express Mongo Starter Backend

Production-style starter backend built with Node.js, Express, MongoDB, Redis, cron, and Swagger.

## What is included

- Layered architecture with shared domain modules and separate `app` and `admin` route surfaces
- JWT auth with refresh token rotation
- Role-based access control for `admin` and `user`
- MongoDB with Mongoose models and validation
- Optional Redis cache layer with graceful degradation
- Socket.IO starter with JWT-protected connections and room helpers
- Cron bootstrap with starter heartbeat job
- Swagger UI and raw OpenAPI spec endpoints
- Shared HTTP status constants via JSON
- Zod request validation
- Secure file upload flow with avatar and document support
- Centralized error handling and structured logging
- Security middleware: helmet, CORS, rate limit, hpp, mongo sanitize, compression
- Docker setup for API, MongoDB, and Redis
- Admin seed script and starter test

## Folder structure

```text
src
  config
  constants
  cron
  docs
  middlewares
  modules
    admin
    app
    auth
    upload
    user
  routes
    v1
  services
  socket
  utils
scripts
tests
uploads
logs
```

## Quick start

```bash
npm install
npm run dev
```

## Required environment

Update at least these values inside `.env`:

- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD`

Optional infra flags:

- `REDIS_ENABLED`
- `REDIS_REQUIRED`
- `CRON_ENABLED`
- `SOCKET_ENABLED`
- `SWAGGER_ENABLED`

## Useful scripts

```bash
npm run dev
npm start
npm run lint
npm run test
npm run seed:admin
```

## Core API routes

```text
GET    /health
GET    /docs
GET    /docs.json

POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
GET    /api/v1/auth/me
PATCH  /api/v1/auth/change-password

GET    /api/v1/app/profile
PATCH  /api/v1/app/profile
GET    /api/v1/app/uploads
POST   /api/v1/app/uploads/avatar
POST   /api/v1/app/uploads/document
GET    /api/v1/app/uploads/:id/download

GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id
PATCH  /api/v1/admin/users/:id
GET    /api/v1/admin/uploads
GET    /api/v1/admin/uploads/:id/download
```

## Socket starter

Socket.IO runs on the same HTTP server and uses JWT access tokens during the handshake.

Client connection example:

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  path: '/socket.io',
  auth: {
    token: 'Bearer <access-token>'
  }
});

socket.on('system:connected', (payload) => {
  console.log(payload);
});
```

Starter events available out of the box:

```text
system:connected
system:ping
system:pong
user:profile.updated
user:upload.created
user:avatar.updated
admin:user.updated
admin:upload.created
```

## Notes

- Files are stored locally inside `uploads/`. For cloud production, swap this layer with S3 or similar object storage.
- Refresh token strategy is single-session per user by default. You can extend it to multi-device sessions later.
- Redis is optional by default. If enabled and available, cache helpers and cron heartbeat storage start working automatically.
- If Redis is enabled, Socket.IO also attempts to use the Redis adapter for horizontal scaling.
- The current split keeps domain logic in shared modules (`user`, `upload`) and exposes separate app/admin controllers and route namespaces for cleaner large-project scaling.
