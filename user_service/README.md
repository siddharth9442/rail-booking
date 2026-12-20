# User Service

The **User Service** is one of the microservices in the **Rail Booking** platform. It will own everything to do with users: registration, authentication, profiles and account management.

The service is in its **early stage**. What exists today is the foundation that the user features will build on:

- an Express 5 HTTP server
- security headers, cookie parsing and JSON body parsing
- structured request logging with Winston
- a set of typed API error classes and a central error-handling middleware

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running the Service](#running-the-service)
- [API Endpoints](#api-endpoints)
- [Architecture](#architecture)
  - [Request Lifecycle](#request-lifecycle)
  - [Middlewares](#middlewares)
  - [Logging](#logging)
  - [Error Handling](#error-handling)
  - [Async Handler](#async-handler)
- [Adding a New Route](#adding-a-new-route)
- [Scripts](#scripts)
- [Known Issues](#known-issues)
- [Roadmap](#roadmap)
- [License](#license)

---

## Tech Stack

| Package | Version | Purpose |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | 18+ (developed on v24) | JavaScript runtime |
| [Express](https://expressjs.com/) | ^5.3.0 | HTTP server and routing |
| [Helmet](https://helmetjs.github.io/) | ^9.0.0 | Sets secure HTTP response headers |
| [cookie-parser](https://github.com/expressjs/cookie-parser) | ^1.4.7 | Parses cookies into `req.cookies` |
| [dotenv](https://github.com/motdotla/dotenv) | ^18.0.10 | Loads environment variables from `.env` |
| [Winston](https://github.com/winstonjs/winston) | ^3.19.0 | Logging |

The project uses **ES Modules** (`"type": "module"` in `package.json`), so use `import` / `export` and include the `.js` extension in relative imports.

---

## Project Structure

```
user_service/
├── src/
│   ├── config/
│   │   └── logger.js              # Winston logger configuration
│   ├── middlewares/
│   │   ├── req.middleware.js      # Logs every request (method, URL, status, duration)
│   │   └── error.middleware.js    # Central error handler
│   ├── utils/
│   │   ├── error.js               # ApiError and its HTTP error subclasses
│   │   └── asyncHandler.js        # Forwards errors from async route handlers
│   ├── app.js                     # Express app: middlewares and routes
│   └── index.js                   # Entry point: loads env vars and starts the server
├── .env                           # Local environment variables (not committed)
├── package.json
└── README.md
```

`app.js` builds and exports the Express app; `index.js` starts it. Keeping them apart lets you import the app in tests (for example with Supertest) without opening a port.

---

## Getting Started

### Prerequisites

- **Node.js** 18 or later (Express 5 requires Node 18+)
- **npm**

### Installation

From the repository root:

```bash
cd user_service
npm install
```

### Environment Variables

Create a `.env` file in the `user_service/` folder. It is listed in `.gitignore` and must not be committed.

```env
PORT=3001
NODE_ENV=development
SERVICE_NAME=user_service
LOG_LEVEL=info
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | Yes | – | Port the HTTP server listens on. If it is missing, Node picks a random free port. |
| `NODE_ENV` | No | – | Runtime environment: `development`, `production` or `test`. |
| `SERVICE_NAME` | No | – | Name shown in the startup log message. |
| `LOG_LEVEL` | No | `info` | Minimum Winston log level: `error`, `warn`, `info`, `http`, `verbose`, `debug` or `silly`. See [Known Issues](#known-issues). |

> Tip: commit a `.env.example` with the same keys and no secret values. The `.gitignore` already allows it (`!.env.example`).

### Running the Service

```bash
npm start
```

Expected output:

```
user_service is running on port http://localhost:3001
```

Check that it is up:

```bash
curl http://localhost:3001/health
# {"message":"ok"}
```

---

## API Endpoints

| Method | Path | Description | Success Response |
| --- | --- | --- | --- |
| `GET` | `/` | Welcome message | `200` – `Hello travellers` (plain text) |
| `GET` | `/health` | Health check for load balancers, Docker or Kubernetes probes | `200` – `{ "message": "ok" }` |

### Error response format

Any error thrown as an `ApiError` (or a subclass) is returned in this shape:

```json
{
  "success": false,
  "error": "NOT_FOUND",
  "message": "User not found"
}
```

---

## Architecture

### Request Lifecycle

Middlewares run in the order they are registered in [src/app.js](src/app.js):

```
Incoming request
   │
   ▼
helmet()            → adds security headers
   │
   ▼
cookieParser()      → fills req.cookies
   │
   ▼
express.json()      → parses JSON bodies into req.body
   │
   ▼
reqLogger           → starts a timer; logs when the response finishes
   │
   ▼
Route handlers      → /, /health, (future user routes)
   │
   ▼  (only if an error is thrown or passed to next(err))
errorMiddleware     → logs the error and sends a JSON error response
```

### Middlewares

#### `reqLogger` – [src/middlewares/req.middleware.js](src/middlewares/req.middleware.js)

Records the start time of each request and, when the response's `finish` event fires, logs one line:

```
2026-12-20 10:15:42 info: GET /health 200 3ms
```

#### `errorMiddleware` – [src/middlewares/error.middleware.js](src/middlewares/error.middleware.js)

Must be registered **after** all routes. It handles two cases:

1. **Known errors** (`err instanceof ApiError`): logged at `warn` level with the message, code, status, path and method, then returned to the client using the [error response format](#error-response-format).
2. **Unexpected errors** (anything else): logged at `error` level with the stack trace.

### Logging

The logger lives in [src/config/logger.js](src/config/logger.js) and writes coloured, timestamped lines to the console:

```
<YYYY-MM-DD HH:mm:ss> <level>: <message>{optional JSON metadata}
```

Usage:

```js
import logger from "../config/logger.js";

logger.info("User registered", { userId: 42 });
logger.warn("Login attempt failed", { email });
logger.error("Database connection lost", { error: err.message });
```

Any extra object you pass is printed as JSON after the message.

### Error Handling

[src/utils/error.js](src/utils/error.js) defines a base `ApiError` class and one subclass per common HTTP status:

| Class | Status | Default `code` |
| --- | --- | --- |
| `BadRequestError` | 400 | `BAD REQUEST` |
| `UnauthorizedError` | 401 | `UNAUTHORIZED` |
| `ForbiddenError` | 403 | `FORBIDDEN` |
| `NotFoundError` | 404 | `NOT_FOUND` |
| `ConflictError` | 409 | `CONFLICT` |
| `TooManyRequestsError` | 429 | `TOO_MANY_REQUESTS` |
| `InternalServerError` | 500 | `SERVER_ERROR` |

Each takes `(message, code?)`. `ApiError` itself takes `(message, statusCode, code)` for any other status.

```js
import { NotFoundError, ConflictError } from "../utils/error.js";

throw new NotFoundError("User not found");
throw new ConflictError("Email already registered", "EMAIL_TAKEN");
```

### Async Handler

[src/utils/asyncHandler.js](src/utils/asyncHandler.js) is meant to wrap async route handlers so that a rejected promise is passed to `next(err)` and reaches `errorMiddleware`.

Express 5 already forwards rejected promises from route handlers to the error middleware, so the wrapper is optional here. It is still useful if code is shared with Express 4 or for being explicit. See [Known Issues](#known-issues) before using it.

---

## Adding a New Route

1. Create a router, for example `src/routes/user.routes.js`:

   ```js
   import { Router } from "express";
   import { NotFoundError } from "../utils/error.js";

   const router = Router();

   router.get("/:id", async (req, res) => {
       const user = null; // TODO: look up the user
       if (!user) throw new NotFoundError("User not found");
       res.json({ success: true, data: user });
   });

   export default router;
   ```

2. Mount it in [src/app.js](src/app.js) **before** `errorMiddleware`:

   ```js
   import userRoutes from "./routes/user.routes.js";

   app.use("/api/v1/users", userRoutes);
   app.use(errorMiddleware); // must stay last
   ```

Suggested folders as the service grows: `routes/`, `controllers/`, `services/`, `models/`, `validators/`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm start` | Starts the server with `node src/index.js` |
| `npm test` | Placeholder; no tests yet |

For automatic restarts during development you can add a script using Node's built-in watch mode:

```json
"dev": "node --watch src/index.js"
```

---

## Known Issues

These were found in the current code and should be fixed before building features on top of it:

1. **`asyncHandler` calls itself forever.** [src/utils/asyncHandler.js](src/utils/asyncHandler.js) calls `asyncHandler(...)` inside its own body, which causes a stack overflow. It should take a handler and return a middleware:

   ```js
   const asyncHandler = (fn) => (req, res, next) =>
       Promise.resolve(fn(req, res, next)).catch(next);
   ```

2. **Unexpected errors never get a response.** In [src/middlewares/error.middleware.js](src/middlewares/error.middleware.js), the non-`ApiError` branch logs the error but does not send anything, so the client request hangs. It should end with something like `res.status(500).json({ success: false, error: "SERVER_ERROR", message: "Internal Server Error" })`.

3. **The `error` field in error responses is always empty.** The middleware sends `err.error`, but `ApiError` stores the code in `err.code`. Use `error: err.code`.

4. **Wrong fields in the unexpected-error log.** It logs `err.path` (should be `req.path`) and sets `method` to the string `'Internal Server Error'` (should be `req.method`).

5. **`LOG_LEVEL` from `.env` is ignored.** ES module imports run before the body of `index.js`, so the logger is created before `dotenv.config()` runs. Load env vars first, for example by adding `import "dotenv/config";` as the first line of [src/index.js](src/index.js).

6. **Startup errors are not caught.** `app.listen` reports errors such as "port already in use" through the server's `error` event, not by throwing, so the `try/catch` in `index.js` never sees them. Listen for `server.on("error", ...)` instead. The startup message also uses `console.log` rather than the Winston logger.

7. **Misnamed code.** `BadRequestError` uses the default code `BAD REQUEST` (with a space) while the others use underscores; `BAD_REQUEST` would be consistent.

---

## Roadmap

Planned work for this service:

- [ ] Database connection and `User` model
- [ ] User registration with password hashing
- [ ] Login / logout with JWT (access and refresh tokens in HTTP-only cookies)
- [ ] Authentication and role-based authorization middleware
- [ ] Profile read and update endpoints
- [ ] Request body validation
- [ ] Rate limiting on auth endpoints
- [ ] CORS configuration
- [ ] 404 handler for unknown routes
- [ ] Graceful shutdown on `SIGINT` / `SIGTERM`
- [ ] Unit and integration tests
- [ ] Dockerfile and docker-compose setup
- [ ] `.env.example`

---

## License

ISC. See the `license` field in [package.json](package.json).
