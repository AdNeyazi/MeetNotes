# MeetNotes

MeetNotes is a full-stack app for recording meetings, capturing live transcripts, and turning them into structured notes you can review and export.

Record audio or video in the browser, get real-time speech-to-text, extract requirements and action items, then download notes as PDF or Word. Sessions are saved per user with JWT authentication.

## Project structure

| Folder | Description |
|--------|-------------|
| [`frontend/`](frontend/) | React SPA — recording UI, dashboard, notes review, and export |
| [`meet_notes_api/`](meet_notes_api/) | Rails 8 JSON API — auth and meeting storage |

## Quick start

1. **API** — see [meet_notes_api/README.md](meet_notes_api/README.md)

   ```bash
   cd meet_notes_api
   bundle install
   bin/rails db:create db:migrate
   bin/rails s -p 4000
   ```

2. **Frontend** — see [frontend/README.md](frontend/README.md)

   ```bash
   cd frontend
   npm install
   # create frontend/.env with REACT_APP_BACKEND_URL=http://localhost:4000
   npm start
   ```

Open [http://localhost:3000](http://localhost:3000).
