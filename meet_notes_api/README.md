# MeetNotes API

Rails 8 JSON API for [MeetNotes](../) — meeting transcripts and notes with JWT authentication.

## Stack

- **Rails** 8.1 (API-only)
- **PostgreSQL** with UUID primary keys
- **Auth:** `bcrypt` + `has_secure_password`, stateless JWT (`jwt` gem, 7-day expiry)
- **CORS:** `rack-cors` for the React SPA
- **Jobs / cache / cable:** Solid Queue, Solid Cache, Solid Cable

## Prerequisites

- **Ruby** 3.4+ (see `.ruby-version`)
- **PostgreSQL** 14+
- **Bundler**

## Local setup

```bash
cd meet_notes_api
bundle install
bin/rails db:create db:migrate
bin/rails s -p 4000
```

API base URL: `http://localhost:4000/api`

> Run on port **4000** so the React dev server can use **3000** at the same time.

### One-command setup

```bash
bin/setup
```

Installs gems, prepares the database, and starts the server (defaults to port 3000 — pass `-p 4000` if running alongside the frontend).

## Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:4000
```

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

See [frontend/README.md](../frontend/README.md) for full frontend documentation.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Production | Secret for signing JWT tokens |
| `CORS_ORIGINS` | Production | Comma-separated frontend origins (default: `http://localhost:3000`) |
| `PORT` | Optional | Server port (default: `3000`; use `4000` for local dev with React) |
| `PGHOST` | Optional | PostgreSQL host (default: `localhost`) |
| `PGPORT` | Optional | PostgreSQL port (default: `5432`) |
| `PGUSER` | Optional | PostgreSQL user (default: `postgres`) |
| `PGPASSWORD` | Optional | PostgreSQL password (default in `database.yml`: `1234`) |
| `DATABASE_URL` | Production | Full DB URL (overrides `database.yml`) |
| `RAILS_MAX_THREADS` | Optional | Puma thread count / connection pool size (default: `5`) |

Development and test use a fallback `JWT_SECRET` if unset. **Always set `JWT_SECRET` in production.**

## Data model

### User

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | Primary key |
| `email` | string | Unique (case-insensitive index) |
| `name` | string | Display name |
| `password_digest` | string | bcrypt hash |

### Meeting (exposed as "sessions" in the API)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID | Primary key |
| `user_id` | UUID | Owner (foreign key) |
| `title` | string | Max 200 chars |
| `participants` | string | Max 500 chars |
| `date` | date | Meeting date |
| `mode` | string | `audio` or `video` |
| `duration_sec` | integer | Recording length in seconds |
| `duration_label` | string | Human-readable duration (e.g. `05:32`) |
| `transcript` | text | Full transcript |
| `notes` | jsonb | `{ "requirements": [], "action_items": [] }` |

## API endpoints

### Health

| Method | Path | Auth |
|--------|------|------|
| GET | `/up` | No |
| GET | `/api` | No |

### Auth

| Method | Path | Auth | Body |
|--------|------|------|------|
| POST | `/api/auth/register` | No | `{ "email", "password", "name" }` |
| POST | `/api/auth/login` | No | `{ "email", "password" }` |
| GET | `/api/auth/me` | Bearer JWT | — |
| POST | `/api/auth/logout` | Bearer JWT | — |

Successful register/login returns:

```json
{
  "access_token": "<jwt>",
  "user": { "id": "...", "email": "...", "name": "..." }
}
```

### Sessions (meetings)

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/sessions` | Bearer JWT |
| POST | `/api/sessions` | Bearer JWT |
| GET | `/api/sessions/:id` | Bearer JWT |
| PATCH | `/api/sessions/:id` | Bearer JWT |
| DELETE | `/api/sessions/:id` | Bearer JWT |

All session queries are scoped to the authenticated user. Cross-user access returns `404` with:

```json
{ "detail": "Session not found" }
```

Errors use `{ "detail": "message" }` for compatibility with the React client.

## Running tests

```bash
bin/rails db:test:prepare
bin/rails test
```

Includes integration tests for auth and sessions and model tests for `User` and `Meeting`.

CI (`.github/workflows/ci.yml`) runs Brakeman, Bundler Audit, RuboCop, and the test suite on push/PR.

## Project structure

```
app/
├── controllers/api/
│   ├── auth/           # Registrations, sessions, me
│   ├── base_controller.rb
│   └── meetings_controller.rb
├── models/
│   ├── user.rb
│   └── meeting.rb
└── services/
    └── json_web_token.rb
config/
├── initializers/cors.rb
├── database.yml
└── routes.rb
db/
├── migrate/
└── schema.rb
test/
├── integration/api/
└── models/
```

## Production checklist

- [ ] Set a strong `JWT_SECRET` (never commit to git)
- [ ] Set `CORS_ORIGINS` to your production frontend URL only
- [ ] Use `DATABASE_URL` or production credentials in `database.yml`
- [ ] Run `RAILS_ENV=production bin/rails db:migrate`
- [ ] Serve over HTTPS (reverse proxy / load balancer)
- [ ] Build frontend with `REACT_APP_BACKEND_URL` pointing at the production API

## Security notes

- Passwords stored as bcrypt digests; never returned in API responses
- Stateless JWT — client stores token in `localStorage`
- Meeting records always filtered by `current_user` (`owner_id` in JSON)
- Email uniqueness enforced case-insensitively at DB and model level

## Deployment

The app includes Kamal and a Dockerfile:

```bash
# Configure config/deploy.yml and .kamal/secrets first
bin/kamal setup
bin/kamal deploy
```

See [Kamal docs](https://kamal-deploy.org/) for full deployment steps.

## Related

- [MeetNotes Frontend (React)](../frontend/README.md) — UI setup, routes, and browser requirements
