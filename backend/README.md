# Backend (Express + MongoDB + Mongoose)

See the project README for full setup. Quick start (PowerShell):

```powershell
Copy-Item .env.example .env      # then edit .env: set MONGODB_URI and JWT_SECRET
npm install
npm test                         # 30 unit/API tests, no database needed
npm run dev                      # http://localhost:5000
```

- API reference: [docs/API.md](docs/API.md)
- `npm run e2e` runs `scripts/e2e.js` against a running API + MongoDB (see project README).
