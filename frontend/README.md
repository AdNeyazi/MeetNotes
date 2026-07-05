# MeetNotes Frontend

React single-page app for [MeetNotes](../) — record meetings, capture live transcripts, extract notes, and export them as PDF or Word documents.

## Features

- **Authentication** — sign up, log in, and log out via the Rails API (JWT stored in `localStorage`)
- **Dashboard** — browse, open, and delete saved meeting sessions
- **Recording** — audio or video capture with live speech-to-text (Web Speech API)
- **Review** — edit title, participants, transcript, requirements, and action items
- **Summarization** — rule-based extraction of requirements and action items (runs entirely in the browser)
- **Export** — download meeting notes as PDF (`jsPDF`) or Word (`.docx`)

## Stack

- **React** 19 with **Create React App** + **CRACO**
- **React Router** 7 for routing
- **Tailwind CSS** + **Radix UI** components
- **Axios** for API requests
- **React Hook Form** + **Zod** for forms
- **Sonner** for toast notifications

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** or **Yarn**
- Rails API running locally (see [meet_notes_api/README.md](../meet_notes_api/README.md))

## Local setup

From the repo root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:4000
```

Start the dev server:

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

> **Port note:** The React dev server runs on **3000**. Run the Rails API on **4000** (`bin/rails s -p 4000`) so both apps can run at the same time.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `REACT_APP_BACKEND_URL` | Yes | Base URL of the Rails API (no trailing slash). Example: `http://localhost:4000` |
| `ENABLE_HEALTH_CHECK` | No | Set to `true` to enable optional webpack dev-server health endpoints |

Changes to `.env` require restarting the dev server.

## Available scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the development server (CRACO + hot reload) |
| `npm run build` | Production build in `build/` |
| `npm test` | Run tests in watch mode |

## Routes

| Path | Access | Page |
|------|--------|------|
| `/login` | Guest only | Sign in |
| `/signup` | Guest only | Create account |
| `/` | Authenticated | Dashboard — list of meetings |
| `/record` | Authenticated | New recording session |
| `/review/:id` | Authenticated | View and edit a meeting |

## Project structure

```
src/
├── components/       # Shared UI (Header, RouteGuards, shadcn-style ui/)
├── context/        # AuthContext — JWT auth state
├── hooks/          # useSpeechRecognition, useMediaRecorder
├── lib/
│   ├── api.js      # Axios client, token helpers, error formatting
│   ├── storage.js  # Session CRUD via API + in-memory media blob cache
│   ├── summarize.js# Client-side transcript summarizer
│   └── exporters.js# PDF and DOCX export
├── pages/          # Login, Signup, Dashboard, Record, Review
└── App.js          # Router and route guards
```

Path alias `@/` maps to `src/` (configured in `craco.config.js`).

## API integration

The frontend talks to the Rails API at `{REACT_APP_BACKEND_URL}/api`.

- Auth token key: `meetnotes.token.v1` in `localStorage`
- Sessions are stored on the server as `/api/sessions` (meetings)
- API responses use snake_case; `src/lib/storage.js` converts to camelCase for the UI
- Errors expect `{ "detail": "..." }` from the backend

### Auth flow

1. Register or log in → receive `access_token`
2. Token is sent as `Authorization: Bearer <token>` on every request
3. On app load, `GET /api/auth/me` restores the session
4. Logout calls `POST /api/auth/logout` and clears the token

## Browser requirements

Recording features depend on browser APIs:

- **Microphone / camera** — `getUserMedia` (HTTPS or localhost)
- **Live transcription** — Web Speech API (best supported in Chrome and Edge)
- **Media recording** — `MediaRecorder` API

Safari and Firefox may have limited speech-recognition support.

## Production build

```bash
REACT_APP_BACKEND_URL=https://api.yourdomain.com npm run build
```

Serve the `build/` folder with any static host (Nginx, S3 + CloudFront, Netlify, etc.). Ensure the production API URL is set at **build time** — Create React App inlines `REACT_APP_*` variables during the build.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Backend URL is not configured" | Add `REACT_APP_BACKEND_URL` to `.env` and restart `npm start` |
| CORS errors | Confirm Rails `CORS_ORIGINS` includes your frontend origin |
| Auth requests fail | Check the API is running and reachable at the configured URL |
| No live transcript | Use Chrome/Edge; grant microphone permission; speech API is not available in all browsers |

## Related

- [MeetNotes API (Rails)](../meet_notes_api/README.md) — backend setup, endpoints, and deployment
