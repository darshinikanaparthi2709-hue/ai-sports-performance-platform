# AthletiQ — AI Sports Performance & Career Platform

[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20PostgreSQL%20%7C%20FastAPI-059669)](#technology-stack)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](#license)

## 1. Project Overview

**AthletiQ** is a full-stack, SaaS-style AI Sports Performance & Career Platform engineered for **athletes**, **coaches**, and **recruiters/scouts**. It centralizes performance telemetry, training session logging, Acute:Chronic Workload Ratio (ACWR) modeling, career achievements, recruiter discovery, and optional Python MediaPipe posture analysis in one responsive web application.

## 2. Problem Statement

Emerging collegiate and semi-pro athletes typically track workouts in disconnected spreadsheets, lack structured analytics to detect overtraining/injury spikes, and struggle to present verified performance proof to coaches and recruiters.

## 3. Proposed Solution

AthletiQ connects objective athletic data with role-based workflows:
- Athletes log metrics, training sessions, and achievements, then generate ACWR-aware AI coaching plans.
- Coaches verify milestones, monitor workload trends, and evaluate athletes across sports.
- Recruiters discover opted-in prospects filtered by sport, career tier, position, and readiness score.

## 4. Main Objectives

- Deliver a clean, responsive SaaS dashboard with light/dark mode and interactive Recharts analytics.
- Enforce secure JWT access/refresh token rotation and role-based access control (RBAC).
- Persist all operational data in a normalized PostgreSQL database managed via Prisma ORM and SQL schemas.
- Provide transparent AI coaching recommendations and honest optional MediaPipe CV diagnostics (no fabricated scores).

## 5. Features

- **Authentication & RBAC**: Registration and login for `ATHLETE`, `COACH`, and `RECRUITER` roles, hashed passwords (`bcryptjs`), rotating SHA-256 hashed refresh tokens, password change endpoint.
- **Role-Adaptive Dashboard**: KPIs, percentile breakdown bar chart, metric trend area chart, sport distribution, recent sessions, and AI priority cards.
- **Athlete Discovery**: Searchable, paginated directory with sport, career level, and readiness score filters plus detailed athlete modal.
- **Performance Tracking**: Full CRUD for sport-specific metrics with benchmark values, percentiles, category filters, and progression line chart.
- **Training History & Planner**: Full CRUD for sessions with intensity (`LOW`/`MODERATE`/`HIGH`/`MAX`), RPE (1–10), calories, and one-click completion.
- **Achievements Portfolio**: Track competition medals, records, and awards with coach verification workflow.
- **AI Performance Coach**: Computes Acute:Chronic Workload Ratio (ACWR) and weakest percentile gaps via Python FastAPI service or built-in TypeScript sports-science engine, with optional Gemini/OpenAI LLM enrichment.
- **Video/Image Posture Analysis**: Secure Multer upload routed to optional Python MediaPipe + OpenCV microservice; transparently records `UNAVAILABLE` if CV dependencies are absent.
- **Profile & Settings**: Update athletic metadata, recruiter discoverability toggle, password, and light/dark theme.

## 6. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Recharts, React Router v6, Axios |
| **Backend** | Node.js, Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, Morgan, Express Rate Limit |
| **Database** | PostgreSQL 15+ / Supabase PostgreSQL, Prisma ORM |
| **AI Service (Optional)** | Python 3.11+, FastAPI, Uvicorn, Pydantic; optional `opencv-python-headless` & `mediapipe` |
| **Testing** | Vitest + Supertest |
| **Deployment** | Vercel (Frontend), Render (Backend & AI Service), Supabase (PostgreSQL), Docker Compose |

## 7. System Architecture

```mermaid
flowchart LR
  U[Browser Client] -->|HTTPS / JWT| FE[React + Vite Frontend]
  FE -->|REST API /api/v1| BE[Node.js + Express API]
  BE -->|Prisma ORM| DB[(PostgreSQL / Supabase)]
  BE -->|Optional HTTP| AI[Python FastAPI AI Service]
  AI -->|Optional| CV[OpenCV + MediaPipe Pose]
  BE -->|Optional API Key| LLM[Gemini / OpenAI API]
```

## 8. Folder Structure

```text
ai-sports-performance-platform/
├── frontend/                   # React + Vite + TypeScript + Tailwind SaaS UI
│   ├── src/components/         # Layout sidebar + reusable UI primitives
│   ├── src/context/            # Auth, Theme, Toast contexts
│   ├── src/lib/                # Axios interceptor + helpers
│   ├── src/pages/              # Landing, Auth, Dashboard, Discovery, Performance, Training, Achievements, AI Coach, Profile, Settings
│   ├── src/types/              # Shared TypeScript interfaces
│   ├── Dockerfile
│   └── vercel.json
├── backend/                    # Express + TypeScript REST API
│   ├── prisma/schema.prisma    # Prisma relational schema
│   ├── prisma/seed.ts          # Idempotent sample seed script
│   ├── src/config/env.ts       # Environment configuration
│   ├── src/lib/                # Prisma client, JWT/token helpers, error utils
│   ├── src/middleware/         # Auth, RBAC, Multer upload, Zod/Prisma error handler
│   ├── src/routes/             # 10 REST API modules
│   ├── src/services/aiEngine.ts# Sports-science ACWR + optional Python/LLM engine
│   ├── tests/api.test.ts       # Vitest + Supertest backend tests
│   └── Dockerfile
├── ai-service/                 # Optional Python FastAPI AI & MediaPipe service
│   ├── main.py
│   ├── requirements.txt
│   ├── requirements-cv.txt
│   └── Dockerfile
├── database/
│   ├── schema.sql              # Full standalone PostgreSQL DDL + indexes + triggers
│   ├── migrations/             # Ordered SQL migration scripts
│   ├── ER_DIAGRAM.md           # Mermaid Entity-Relationship diagram
│   └── SETUP.md                # Supabase / Docker / local Postgres setup guide
├── docker-compose.yml
├── render.yaml
├── .env.example
└── README.md
```

## 9. Database Schema

Normalized PostgreSQL schema with UUID primary keys, `TIMESTAMPTZ` columns, strict `CHECK` constraints, foreign keys with cascading rules, `updated_at` triggers, and targeted indexes:

- `users`
- `refresh_tokens`
- `sports`
- `athletes`
- `coaches`
- `performance`
- `training_sessions`
- `achievements`
- `recommendations`
- `posture_analyses`

Full DDL: [database/schema.sql](database/schema.sql)

## 10. ER Diagram

See [database/ER_DIAGRAM.md](database/ER_DIAGRAM.md) for the complete Mermaid Entity-Relationship diagram.

## 11. Prerequisites

- Node.js 20+ and npm 10+
- PostgreSQL 15+ (local, Docker, or Supabase)
- Optional: Python 3.11+ for the FastAPI AI / MediaPipe service

## 12. Installation Instructions

```bash
git clone https://github.com/<your-username>/ai-sports-performance-platform.git
cd ai-sports-performance-platform

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

## 13. Environment Variable Setup

Copy the example environment files and populate secrets:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key variables (`backend/.env`):
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong random secrets
- `CORS_ORIGIN` — Frontend URL (e.g. `http://localhost:5173`)
- `AI_SERVICE_URL` — Optional Python AI microservice URL (default `http://localhost:8001`)
- `GEMINI_API_KEY` / `OPENAI_API_KEY` — Optional LLM keys for enriched coaching plans

## 14. Database Configuration

See [database/SETUP.md](database/SETUP.md). Quick setup:

```bash
cd backend
npx prisma generate
npx prisma db push      # or: npx prisma migrate deploy
npm run db:seed
```

## 15. How to Run the Backend

```bash
cd backend
npm run dev
# API: http://localhost:5001
# Health check: http://localhost:5001/api/v1/health
```

Run tests:
```bash
cd backend
npm test
```

## 16. How to Run the Frontend

```bash
cd frontend
npm run dev
# App: http://localhost:5173
```

Production build:
```bash
npm run build
```

## 17. Optional Python AI Service

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate      # Windows (or: source .venv/bin/activate)
pip install -r requirements.txt
# Optional for real posture angle detection:
# pip install -r requirements-cv.txt
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

## 18. API Endpoint Documentation

Base URL: `/api/v1`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Backend, DB, AI service, and MediaPipe diagnostics |
| `POST` | `/auth/register` | Public | Register Athlete, Coach, or Recruiter |
| `POST` | `/auth/login` | Public | Authenticate & issue access + refresh tokens |
| `POST` | `/auth/refresh` | Public | Rotate refresh token and issue new access token |
| `POST` | `/auth/logout` | Public | Revoke refresh token |
| `GET` | `/auth/me` | Bearer | Current user profile |
| `PATCH` | `/auth/profile` | Bearer | Update name, bio, avatar |
| `POST` | `/auth/change-password` | Bearer | Change password & revoke active refresh tokens |
| `GET` | `/sports` | Public | List sports with athlete/coach counts |
| `POST` | `/sports` | Coach/Admin | Create sport |
| `GET` | `/athletes` | Bearer | Paginated discovery with search, sport, level filters |
| `GET/PATCH` | `/athletes/me` | Athlete | View/update own athlete profile |
| `GET` | `/athletes/:id` | Bearer | Full athlete profile, metrics, sessions, achievements |
| `GET` | `/coaches` | Bearer | List coaches |
| `GET/POST/PATCH/DELETE` | `/performance` | Bearer | CRUD performance metrics (RBAC read-only for Recruiters) |
| `GET/POST/PATCH/DELETE` | `/training` | Bearer | CRUD training sessions |
| `GET/POST/DELETE` | `/achievements` | Bearer | Manage athlete achievements |
| `PATCH` | `/achievements/:id/verify` | Coach/Admin | Verify an achievement |
| `GET` | `/recommendations` | Bearer | List AI recommendations |
| `POST` | `/recommendations/generate` | Athlete/Coach | Generate ACWR & percentile-gap recommendations |
| `PATCH` | `/recommendations/:id/status` | Bearer | Accept, complete, or dismiss a recommendation |
| `GET` | `/posture` | Bearer | List posture analysis logs |
| `POST` | `/posture/analyze` | Bearer | Upload video/image (`media` field) for analysis |
| `GET` | `/analytics/overview` | Bearer | Role-adaptive KPIs and chart series |

## 19. Screenshots

> Add screenshots after running locally with a connected PostgreSQL database:
> - `docs/landing.png` — Landing Page (Light & Dark Mode)
> - `docs/dashboard.png` — Athlete Performance Overview
> - `docs/ai-coach.png` — AI Recommendations & Posture Analysis
> - `docs/discovery.png` — Recruiter Athlete Discovery

## 20. Sample Demo Credentials (Local Development Only)

After running `npm run db:seed`, all demo accounts share password `Demo@12345`:
- **Athlete**: `athlete@athletiq.demo`
- **Coach**: `coach@athletiq.demo`
- **Recruiter**: `recruiter@athletiq.demo`

> **Security Note**: Never leave seeded demo credentials enabled in a public production database without changing passwords.

## 21. Deployment Instructions

- **Database**: Provision PostgreSQL on Supabase and apply `database/schema.sql`.
- **Backend & AI Service**: Use `render.yaml` blueprint on Render (build/start commands and `/api/v1/health` preconfigured).
- **Frontend**: Import `frontend/` into Vercel, set `VITE_API_URL` to your deployed Render API URL + `/api/v1`. `vercel.json` handles SPA routing.

## 22. Future Enhancements

- Real-time coach-athlete chat and session live telemetry via WebSockets.
- Full multi-frame skeletal tracking overlay exported from MediaPipe.
- Wearable integrations (Garmin, Strava, Apple Health).
- PDF athlete scouting dossier export.

## 23. Contribution & License

Contributions are welcome via feature branch + pull request. Ensure backend tests (`npm test`) and frontend build (`npm run build`) pass before submitting PRs.

Licensed under the **MIT License**.
