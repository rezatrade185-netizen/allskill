# AllSkill — Sprint 1: Foundation

A marketplace for AI Skills. This delivers Sprint 1 only: authentication, user
profiles, database foundation, and the base application shell, per SPRINT_PLAN.md.

## Structure

```
allskill/
├── backend/    Node.js + Express + TypeScript + PostgreSQL API
└── frontend/   React + TypeScript + Vite + Tailwind CSS
```

## Backend setup

```bash
cd backend
npm install
cp .env.example .env      # edit DATABASE_URL / JWT_SECRET as needed
npm run migrate           # creates the users table
npm run dev                # http://localhost:4000
```

Requires a running PostgreSQL instance matching DATABASE_URL.

## Frontend setup

```bash
cd frontend
npm install
cp .env.example .env      # points at the backend API
npm run dev                # http://localhost:5173
```

## Build for production

```bash
cd backend && npm run build && npm start
cd frontend && npm run build   # outputs static files to dist/
```

## API (Sprint 1)

| Method | Path                  | Auth | Description             |
|--------|-----------------------|------|--------------------------|
| GET    | /api/health            | No   | Health check             |
| POST   | /api/auth/register      | No   | Create account, returns JWT |
| POST   | /api/auth/login         | No   | Log in, returns JWT      |
| GET    | /api/users/me            | Yes  | Current user profile     |
| PATCH  | /api/users/me            | Yes  | Update own profile       |
| GET    | /api/users/:username      | No   | Public profile by username |

## API (Sprint 2)

| Method | Path                         | Auth        | Description                          |
|--------|------------------------------|-------------|---------------------------------------|
| GET    | /api/skills/platforms          | No          | List platforms                        |
| GET    | /api/skills/categories          | No          | List categories                       |
| GET    | /api/skills                      | No          | Search/filter/paginate published Skills |
| POST   | /api/skills                      | Yes         | Upload a Skill (multipart: metadata + .md file + optional cover) |
| GET    | /api/skills/:id                    | No          | Skill detail page                     |
| GET    | /api/skills/:id/download            | Yes         | Secure download (creator, or any user for Free Skills) |
| GET    | /api/settings/exchange-rate          | No          | Current admin-configured USD→IRT rate |
| PATCH  | /api/settings/exchange-rate          | Yes (admin) | Update the static exchange rate       |

## API (Sprint 3)

| Method | Path                          | Auth        | Description                          |
|--------|-------------------------------|-------------|----------------------------------------|
| POST   | /api/purchases                  | Yes         | Buy a paid Skill                      |
| GET    | /api/purchases/me                | Yes         | Buyer's purchase history              |
| GET    | /api/purchases/sales              | Yes         | Seller's sales (fee/net earnings)     |
| GET    | /api/wallet/me                     | Yes         | Wallet balances (USD + IRT)           |
| GET    | /api/wallet/transactions             | Yes         | Wallet transaction ledger             |
| POST   | /api/withdrawals                     | Yes         | Request a withdrawal                  |
| GET    | /api/withdrawals/me                   | Yes         | Own withdrawal requests               |
| PATCH  | /api/withdrawals/:id                    | Yes (admin) | Approve / reject / mark paid          |
| GET    | /api/settings/commission-rate            | No          | Current marketplace commission %      |
| PATCH  | /api/settings/commission-rate            | Yes (admin) | Update commission %                   |

## API (Sprint 4)

| Method | Path                                | Auth        | Description                              |
|--------|-------------------------------------|-------------|--------------------------------------------|
| POST   | /api/skills/:skillId/reviews          | Yes         | Submit or update a review                 |
| GET    | /api/skills/:skillId/reviews          | No          | List a Skill's reviews                    |
| PATCH  | /api/skills/:id                        | Yes (owner) | Edit a Skill (metadata, pricing, status)  |
| GET    | /api/skills/trending                    | No          | Weighted trending Skills                  |
| POST   | /api/users/:username/follow               | Yes         | Follow a creator                          |
| DELETE | /api/users/:username/follow               | Yes         | Unfollow a creator                        |
| GET    | /api/users/:username/followers             | No          | List followers                            |
| GET    | /api/users/:username/following             | No          | List following                            |
| GET    | /api/dashboard/creator                       | Yes         | Creator dashboard aggregates               |
| GET    | /api/dashboard/buyer                          | Yes         | Buyer dashboard aggregates                 |
| POST   | /api/skill-requests                            | Yes         | Create a Skill Request                    |
| GET    | /api/skill-requests                            | No          | Browse Skill Requests                     |
| GET    | /api/skill-requests/:id                         | No          | Skill Request detail + fulfilling Skills  |
| PATCH  | /api/skill-requests/:id/close                    | Yes (requester) | Close an open Skill Request           |

## API (Sprint 5 — Admin Panel, requires is_admin)

| Method | Path                                    |
|--------|-------------------------------------------|
| GET    | /api/admin/stats                             |
| GET    | /api/admin/users                              |
| PATCH  | /api/admin/users/:id/deactivate \| /reactivate |
| GET    | /api/admin/skills                              |
| PATCH  | /api/admin/skills/:id/unpublish \| /republish   |
| DELETE | /api/admin/skills/:id                            |
| GET    | /api/admin/duplicate-flags                        |
| PATCH  | /api/admin/duplicate-flags/:id                     |
| GET/POST | /api/admin/categories \| /api/admin/platforms     |
| PATCH  | /api/admin/categories/:id \| /api/admin/platforms/:id |
| DELETE | /api/admin/reviews/:id                                |
| GET    | /api/withdrawals (admin listing)                       |

See `ENGINEERING_REPORT_SPRINT_1.md` through `ENGINEERING_REPORT_SPRINT_5.md`
for full verification results, and `CHANGELOG.md` for a running history.
