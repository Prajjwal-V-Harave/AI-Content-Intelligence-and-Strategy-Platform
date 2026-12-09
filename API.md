# API Reference

Base URL (local): `http://localhost:5000/api`. All bodies are JSON unless noted. All routes except `/health` and `/auth/register|login` need `Authorization: Bearer <token>`.

## Response format
```json
{ "success": true, "data": { } }
{ "success": false, "error": "Human-readable message", "details": [ ] }
```
`details` (Zod issues) appears on validation errors; `code` appears on upload errors.

| Status | Meaning |
|---|---|
| 400 | Validation failed / bad id / missing file |
| 401 | Missing, invalid or expired token; wrong credentials |
| 404 | Not found (also returned for another user's resource) |
| 409 | Duplicate (email, or same platform + title + date) |
| 413 | CSV larger than 5 MB |
| 415 | Not a `.csv` / wrong MIME type / binary content |
| 422 | CSV rejected entirely (e.g. missing required columns) |
| 429 | Rate limit (login: 10 failed/15 min, register: 5/hour, per IP) |
| 502 | Gemini returned invalid output (not stored) |

---
## Health
**GET /health** (public)
```json
{ "success": true, "data": { "status": "ok", "demoMode": true } }
```
`demoMode: true` means no `GEMINI_API_KEY` is set; AI features return clearly labelled mock output.

## Auth
**POST /auth/register** (public) - name, email, password (min 8)
```json
{ "name": "Asha", "email": "asha@example.com", "password": "S3cure-pass!" }
```
`201`
```json
{ "success": true, "data": { "token": "eyJhbGciOi...", "user": { "id": "665e...", "name": "Asha", "email": "asha@example.com" } } }
```
Errors: `400` validation, `409` `{"error":"Email already registered"}`, `429`.

**POST /auth/login** (public) `{ "email": "...", "password": "..." }` -> `200` same shape as register. `401` `{"error":"Invalid credentials"}`.

**GET /auth/me** -> `{ "success": true, "data": { "id": "665e...", "name": "Asha", "email": "asha@example.com" } }`

## Content
Content document:
```json
{ "_id": "665f...", "user": "665e...", "title": "Quick tip: lighting for reels", "description": "Three lighting tricks",
  "platform": "instagram", "publishedAt": "2026-01-10T00:00:00.000Z",
  "metrics": { "likes": 1450, "comments": 120, "shares": 310, "views": 0, "impressions": 14200 },
  "engagementRate": 13.24, "dedupeKey": "9f2c...", "createdAt": "...", "updatedAt": "..." }
```
`engagementRate = (likes + comments + shares) / (impressions, or views if impressions is 0) * 100`, rounded to 2 decimals, calculated in code.

**POST /content** - `title` (required, <=300), `description`, `platform` (`instagram|youtube|linkedin|twitter`), `publishedAt` (date), `metrics` (all optional, default 0)
```json
{ "title": "Why we moved to microservices", "platform": "linkedin", "publishedAt": "2026-01-19",
  "metrics": { "likes": 410, "comments": 67, "shares": 55, "impressions": 8100 } }
```
`201` -> content document. `409` if the same platform + title + date exists.

**GET /content** - query: `page` (1), `limit` (20, max 100), `platform`, `search` (case-insensitive, partial match on title/description, max 100 chars), `from`, `to` (dates), `minEngagement`, `sort` (`publishedAt` | `engagementRate`, descending)
```json
{ "success": true, "data": [ { "...content document..." } ], "pagination": { "page": 1, "limit": 20, "total": 17, "pages": 1 } }
```

**PUT /content/:id** - full body as in POST; recalculates engagement. `200` -> updated document, `404` if not yours.
**DELETE /content/:id** -> `{ "success": true, "data": { "id": "665f..." } }`

**POST /content/import** - `multipart/form-data`, field name `file`, `.csv` only, max 5 MB.
```powershell
curl.exe -X POST http://localhost:5000/api/content/import -H "Authorization: Bearer $TOKEN" -F "file=@sample-data/youtube.csv;type=text/csv"
```
CSV columns: required `title, platform, publishedAt`; optional `description, likes, comments, shares, views, impressions`. `platform` accepts `x` as an alias for `twitter`. Dates: `YYYY-MM-DD` or ISO. UTF-8 (BOM ok).
`200`
```json
{ "success": true, "data": { "inserted": 4, "duplicates": 0, "rejected": 1,
  "errors": [ { "row": 3, "message": "platform: Invalid enum value" } ] } }
```
Rows that fail validation or duplicate another row in the file are rejected; rows already stored are counted as `duplicates` and skipped. If nothing could be inserted and rows were rejected -> `422` with `success:false`.

## Analytics
**GET /analytics/overview** - computed from stored metrics (no AI)
```json
{ "success": true, "data": {
  "totals": { "count": 17, "likes": 14420, "comments": 2011, "shares": 1810, "views": 146000, "impressions": 131100, "avgEngagementRate": 7.12 },
  "topPerforming": [ { "...content..." } ], "lowestPerforming": [ { "...content..." } ],
  "platforms": [ { "platform": "youtube", "count": 4, "likes": 6700, "comments": 1005, "shares": 462, "views": 146000, "impressions": 0, "avgEngagementRate": 5.6 } ],
  "trend": [ { "month": "2026-01", "count": 10, "likes": 6000, "comments": 500, "shares": 400, "views": 0, "impressions": 0, "avgEngagementRate": 6.9 } ] } }
```
(Numbers illustrative.) Top/lowest lists hold 5 items.

**POST /analytics/analyze/:contentId** (no body) - runs Gemini (or demo mock) on one item, validates the JSON, stores it. `201`
```json
{ "success": true, "notice": "DEMO MODE: mock analysis, no Gemini key configured",
  "data": { "_id": "6660...", "content": "665f...", "demo": true, "model": "demo-mock",
    "result": { "summary": "[DEMO] Quick tip: lighting for reels", "keywords": ["lighting", "reels"],
      "sentiment": { "label": "neutral", "score": 0 }, "topics": ["lighting"], "category": "General",
      "audienceRelevance": { "audience": "General audience", "score": 5, "reasoning": "..." },
      "quality": { "score": 5, "strengths": ["..."], "weaknesses": ["..."] }, "tone": { "tone": "neutral", "style": "..." } },
    "createdAt": "..." } }
```
`notice` appears only in demo mode. With a key, `demo` is `false` and `model` is the Gemini model. `404` unknown content, `502` invalid AI output.

**GET /analytics/analyses** - latest 300 analyses (newest first) with their content, plus a chart-ready summary of the latest analysis per content.
```json
{ "success": true, "data": [ { "_id": "6660...", "result": { "...": "..." }, "demo": true, "content": { "_id": "665f...", "title": "...", "platform": "instagram", "engagementRate": 13.24, "publishedAt": "..." } } ],
  "summary": { "analysedCount": 3, "sentiment": { "positive": 1, "neutral": 2, "negative": 0 }, "categories": [ { "name": "Tips", "count": 2 } ],
    "topics": [ { "name": "lighting", "count": 2 } ], "keywords": [ { "name": "reels", "count": 2 } ], "avgQuality": 6.33,
    "scatter": [ { "quality": 7, "engagementRate": 13.24, "title": "..." } ] } }
```

## Recommendations
**POST /recommendations/generate** (no body; needs >= 3 content items, else `400`). The server first computes evidence (platform/weekday/category/keyword averages, posting frequency, top and bottom posts), then asks Gemini to use only that evidence. Output is schema-validated. In demo mode it is rule-based, not AI. `201`
```json
{ "success": true, "data": { "_id": "6661...", "demo": false, "model": "gemini-2.0-flash",
  "evidence": { "totalPosts": 17, "analysedPosts": 3, "platforms": [ { "key": "instagram", "posts": 6, "avgEngagementRate": 13.1 } ], "weekdays": [ ], "categories": [ ], "keywords": [ ], "postsPerWeek": { "instagram": 1.4 }, "topPosts": [ ], "bottomPosts": [ ] },
  "result": { "topics": [ { "topic": "...", "reason": "..." } ], "keywords": [ { "keyword": "...", "reason": "..." } ],
    "improvements": [ { "suggestion": "...", "evidence": "..." } ], "platformTips": [ { "platform": "instagram", "tip": "...", "evidence": "..." } ],
    "patterns": [ "..." ], "postingFrequency": [ { "platform": "instagram", "postsPerWeek": 2, "rationale": "..." } ],
    "calendarIdeas": [ { "title": "...", "platform": "instagram", "category": "Tips", "suggestedDay": "Friday" } ] } } }
```
**GET /recommendations** -> last 10 generations, newest first.

## AI Assistant
**POST /assistant/chat** - `question` (1-2000 chars), `history` (<=20 items of `{role: "user"|"assistant", text <=4000}`; only the last 10 are used). The server loads the user's content and analytics as context. Stored data and history are sent to Gemini as untrusted data; the question is the instruction.
```json
{ "question": "Why did my top post win?", "history": [ { "role": "user", "text": "hi" }, { "role": "assistant", "text": "Hello!" } ] }
```
`200`
```json
{ "success": true, "data": { "reply": "Your top post ... 13.24% ...", "demo": false } }
```
Demo mode: `demo: true` and a short summary reply. `400` if the user has no content.

## Content calendar
Entry: `{ "_id", "title", "description", "platform", "category", "plannedDate", "status": "planned|drafted|published", "content"?: "<contentId>" }`

**POST /calendar** - `title`, `platform`, `plannedDate` required; `description`, `category` ("General"), `status` ("planned") optional
```json
{ "title": "Follow-up: editing workflow", "platform": "instagram", "category": "Tips", "plannedDate": "2026-12-15" }
```
`201` -> entry.
**GET /calendar** - query `from`, `to` (dates), `status`; sorted by `plannedDate` ascending -> `{ "success": true, "data": [ entry ] }`
**PUT /calendar/:id** - full body (as POST) -> updated entry; `404` if not yours.
**DELETE /calendar/:id** -> `{ "success": true, "data": { "id": "..." } }`
