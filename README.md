# AI Content Intelligence & Strategy Platform

A full-stack analytics app: upload content performance data (CSV or manual entry), analyse it with Google Gemini, see calculated performance analytics, and get evidence-based content strategy recommendations.

> **Data source:** CSV uploads and manual entries only. There are **no live social-media API integrations**.
> **Metrics** (engagement rate, totals, trends) are calculated in code, never by the LLM. **AI** is used for content analysis, recommendations and the assistant.
> **Demo mode:** with no `GEMINI_API_KEY` the app still works end to end; AI features return clearly labelled mock/rule-based output.

## Features
Dashboard (cards, trends, platform comparison, sentiment and category charts, top/lowest posts) · Content Library (CSV import, manual CRUD, search, filters, pagination) · Content Analysis (summary, keywords, sentiment, topics, category, audience relevance, quality, tone) · AI Insights · Strategy Recommendations (with the evidence they were based on) · AI Assistant (grounded in your stored data) · Content Calendar (month view, planned/drafted/published) · Settings.

## Tech stack
React 18 + Vite · Tailwind CSS 4 · Recharts · Node.js + Express · MongoDB + Mongoose (official `mongodb` driver) · Google Gemini API (server-side only) · JWT + bcrypt · Zod validation · Jest + Supertest.

## Architecture
```mermaid
flowchart LR
  B["React + Tailwind + Recharts<br/>Vite dev server :5173"] -- "/api (dev proxy)" --> A["Express API :5000<br/>routes - middleware - services"]
  A --> M[("MongoDB<br/>via Mongoose")]
  A -- "server-side only" --> G["Google Gemini API"]
```
The browser only ever talks to your API. The Gemini key lives in the backend environment and is never sent to React. In development, Vite proxies `/api/*` to `http://localhost:5000`, so the browser sees one origin (no CORS involved).

```
backend/src/  server.js  app.js  config/(db, cors)  routes/  middleware/(auth, error, rateLimit)
              services/(analytics, gemini, recommendations, assistant, llm)  models/  utils/(csv, engagement, untrusted)
backend/tests  backend/scripts/e2e.js  backend/sample-data/*.csv  backend/docs/API.md
frontend/src/  pages/  components/  layouts/  hooks/  services/api.js  utils/
```

## Database design (MongoDB collections)
| Collection (model) | Key fields | Indexes / relations |
|---|---|---|
| `users` (User) | name, email, passwordHash (bcrypt, never returned) | unique `email` |
| `contents` (Content) | user, title, description, platform, publishedAt, metrics{likes, comments, shares, views, impressions}, engagementRate, dedupeKey | `user` ref; **unique (user, dedupeKey)** blocks duplicate imports; (user, publishedAt) |
| `analyses` (Analysis) | user, content, result{...}, demo, model | refs to `user` and `content`; history kept per content |
| `recommendations` (Recommendation) | user, evidence{...}, result{...}, demo, model | `user` ref; stores the evidence used |
| `calendarentries` (CalendarEntry) | user, title, platform, category, plannedDate, status, content? | (user, plannedDate); optional `content` ref |

Analytics are computed on demand from `contents` (always correct, nothing to keep in sync), so there is no separate stored analytics collection.

---
# Windows setup (PowerShell)

## 1. Prerequisites
| Tool | Install | Check |
|---|---|---|
| Node.js 20 LTS or newer | https://nodejs.org (LTS installer) | `node -v` |
| MongoDB | **Option A (local):** MongoDB Community Server MSI from https://www.mongodb.com/try/download/community - choose "Run service as Network Service user" (default) so it starts automatically. **Option B (cloud):** a free MongoDB Atlas cluster. | `Get-Service MongoDB` shows `Running` |
| Git | https://git-scm.com | `git --version` |
| Gemini key (optional) | https://aistudio.google.com/apikey | - |

If PowerShell blocks npm scripts ("running scripts is disabled"), run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
If the MongoDB service is stopped, start it from an **Administrator** PowerShell: `Start-Service MongoDB`.
Atlas users: create a database user, allow your IP under *Network Access*, and copy the connection string.

## 2. Get the code
```powershell
git clone <your-repo-url> ai-content-platform
cd ai-content-platform
```
(or unzip the project and `cd` into it). The folder must contain `backend\` and `frontend\`.

## 3. Configure the backend
```powershell
cd backend
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # copy this output
notepad .env
```
In `.env` set at least:
```
MONGODB_URI=mongodb://127.0.0.1:27017/content_intel     # or your Atlas URI
JWT_SECRET=<paste the generated value>
```
Leave `GEMINI_API_KEY` blank for demo mode, or paste your key for real AI. Never commit `.env` (it is git-ignored).

### Environment variables
| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | yes | - | MongoDB connection URI (local or Atlas) |
| `JWT_SECRET` | yes | - | Signs login tokens; server refuses to start without it |
| `PORT` | no | 5000 | API port |
| `JWT_EXPIRES_IN` | no | 7d | Token lifetime |
| `GEMINI_API_KEY` | no | blank | Blank = demo mode |
| `GEMINI_MODEL` | no | gemini-2.0-flash | Gemini model name; if Google retires it, set a current model from AI Studio |
| `CLIENT_ORIGIN` | prod: yes | `http://localhost:5173` | Comma-separated CORS allow-list. Never `*`; production refuses to start if missing |
| `NODE_ENV` | no | development | Set `production` when deployed |
| `TRUST_PROXY` | no | - | `1` behind a reverse proxy (correct IPs for rate limiting) |
| `AUTH_LOGIN_MAX` / `AUTH_REGISTER_MAX` | no | 10 / 5 | Rate-limit overrides |

Frontend (`frontend\.env`, optional): `VITE_API_URL` defaults to `/api` (use the dev proxy).

## 4. Install and test the backend
```powershell
npm install
npm test          # 30 tests; no database needed
```

## 5. Install the frontend
```powershell
cd ..\frontend
npm install
```

## 6. Run both servers
**Recommended: two PowerShell windows.**

Window 1 (API):
```powershell
cd ai-content-platform\backend
npm run dev
# expect:  MongoDB connected   /   API on :5000
```
Window 2 (web):
```powershell
cd ai-content-platform\frontend
npm run dev
# expect:  Local: http://localhost:5173/
```
Open **http://localhost:5173**, choose *Create account*, then go to *Content Library -> Import CSV* and import the sample files (download links are on that page, or use `backend\sample-data\*.csv`).

**One-window alternative** (from the project root):
```powershell
cd ai-content-platform
npm run install:all     # once: installs root, backend and frontend dependencies
npm run dev             # starts API + web together; Ctrl+C stops both
```

## 7. How the frontend connects to the backend
1. `frontend\vite.config.js` proxies `/api` to `http://localhost:5000`; `frontend\src\services\api.js` calls relative `/api/...` URLs and sends `Authorization: Bearer <token>` (token saved in `localStorage` after login).
2. If you change the backend `PORT`, update the proxy `target` in `frontend\vite.config.js`.
3. To call the API directly instead, set `VITE_API_URL=http://localhost:5000/api` in `frontend\.env`, restart Vite, and make sure the backend `CLIENT_ORIGIN` contains the exact frontend origin (e.g. `http://localhost:5173`).
4. Quick connectivity check while both run: open http://localhost:5173/api/health (should show `"status":"ok"`) or look at **Settings -> System status**.

## 8. Using the app (suggested demo flow)
1. Create an account and import all four sample CSVs. 2. Open **Dashboard**. 3. **Content Analysis -> Analyse all unanalysed**. 4. **AI Insights** and **Strategy** (then "Add to calendar"). 5. Ask the **AI Assistant** or compare two posts. 6. Check **Content Calendar** and **Settings**.

## Testing
| Command (in `backend\`) | What it covers |
|---|---|
| `npm test` | Engagement math, CSV parsing/validation, Gemini response validation, analytics, recommendations, assistant prompt-injection isolation, upload errors, CORS, rate limiting, auth guards |
| `npm run e2e` | 60 live HTTP checks (auth, CSV import, filters, CRUD, analytics, demo analysis, recommendations, assistant, calendar, user isolation) against a **running API + MongoDB** |

Running the E2E script (API must run in demo mode, ideally on a throwaway database):
```powershell
# Window 1
cd backend
$env:MONGODB_URI = "mongodb://127.0.0.1:27017/content_intel_test"
$env:GEMINI_API_KEY = ""
npm run dev
# Window 2
cd backend
$env:API_URL = "http://localhost:5000/api"
npm run e2e
```
Each E2E run registers 2 users; registration is limited to 5/hour per IP (in memory), so restart the API if you re-run it many times.

## Security notes
Passwords hashed with bcrypt; JWT auth; Zod validation on all inputs; per-user data isolation; rate-limited login/register; strict CSV validation (extension, MIME, size, content); CORS allow-list (never `*`); Gemini key server-side only; prompts isolate uploaded/stored data and chat history as untrusted. The JWT is kept in `localStorage` (simple, but readable by any XSS); for production consider httpOnly cookies.

## Troubleshooting
| Symptom | Fix |
|---|---|
| `MongooseServerSelectionError` / `ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running: `Get-Service MongoDB`, then `Start-Service MongoDB` (admin). Atlas: check IP allow-list and credentials |
| `JWT_SECRET is required` | Create `backend\.env` from `.env.example` and set it |
| `EADDRINUSE :5000` | `netstat -ano \| findstr :5000`, then `taskkill /PID <pid> /F`, or change `PORT` (and the Vite proxy) |
| Login page shows "Cannot reach the server" | Backend isn't running, or the proxy target port is wrong |
| Browser CORS error | You're calling the API directly; add the exact origin to `CLIENT_ORIGIN` or use the proxy |
| "Too many login/registration attempts" (429) | Wait, or restart the API in development |
| Settings shows "Demo (mock analysis)" | No `GEMINI_API_KEY`; add it to `backend\.env` and restart the API |
| Gemini errors / 502 | Check the key and `GEMINI_MODEL`; invalid AI output is rejected, not stored |

## Screenshots checklist (for the GitHub README)
Login/Register · Dashboard (full, with charts) · Content Library with filters · CSV import result · Content Analysis result · AI Insights · Strategy with evidence · AI Assistant conversation · Compare posts · Content Calendar month view · Settings (system status) · Mobile layout of the dashboard.

## Future improvements
Refresh-token / httpOnly-cookie auth · analysis queue with progress for large datasets · richer calendar (drag and drop) · export to PDF/CSV · scheduled re-analysis · Docker Compose · CI (tests + build) · optional real platform integrations behind clearly separated adapters · Redis-backed rate limits for multi-instance deployments.

## API documentation
See [backend/docs/API.md](backend/docs/API.md).
