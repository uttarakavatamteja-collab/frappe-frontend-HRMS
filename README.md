# HRMS — Multi-Tenant SaaS Human Resource Management System

A production-ready, multi-tenant HRMS built with Next.js 14, Node.js/Express, PostgreSQL (with Row-Level Security), and Prisma.

---

## Table of Contents
- [Architecture](#architecture)
- [Quick Start (Local)](#quick-start-local)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Seed Data](#seed-data)
- [Deployment](#deployment)
- [API Reference](#api-reference)
- [Default Credentials](#default-credentials)
- [Module Overview](#module-overview)

---

## Architecture

```
hrms/
├── backend/               # Node.js + Express + TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma  # Full multi-tenant schema (27 models)
│   │   ├── rls.sql        # PostgreSQL Row-Level Security policies
│   │   └── seed.ts        # Seed: Acme Inc (10 emp) + Beta Corp (5 emp)
│   └── src/
│       ├── modules/       # Feature modules (auth, employees, payroll…)
│       └── shared/        # Middleware, utils, config
├── frontend/              # Next.js 14 App Router + TypeScript + Tailwind
│   └── src/
│       ├── app/           # Pages (dashboard, auth)
│       ├── components/    # Shared UI components
│       ├── hooks/         # useAuth, React Query hooks
│       └── lib/           # API client, utils
├── docker-compose.yml     # PostgreSQL + Redis + Backend + Frontend
├── docs/
│   └── PRD.md             # Full Product Requirements Document
└── .env.example           # All required environment variables
```

### Tenancy Model
- **Shared database, row-level isolation** — every table has `tenant_id UUID`
- **PostgreSQL RLS** enforces isolation at the database layer (`SET LOCAL app.tenant_id`)
- **JWT middleware** extracts `tenant_id` and attaches to `req.tenantId` on every request
- **Application layer** redundantly filters every query by `tenantId`

---

## Quick Start (Local)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- `pnpm` or `npm`

### 1. Clone and install

```bash
git clone https://github.com/yourorg/hrms.git
cd hrms

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env — at minimum set JWT_SECRET and JWT_REFRESH_SECRET
# Generate strong secrets:
openssl rand -base64 64
```

### 3. Start infrastructure

```bash
# From project root
docker-compose up postgres redis -d

# Wait for PostgreSQL to be healthy
docker-compose ps
```

### 4. Run database migrations

```bash
cd backend
npm run db:migrate       # Run Prisma migrations
npm run db:rls           # Apply Row-Level Security policies
npm run db:seed          # Seed Acme Inc + Beta Corp demo data
```

### 5. Start the services

```bash
# Terminal 1 — Backend (port 4000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 3000)
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Min 32 chars. Sign access tokens |
| `JWT_REFRESH_SECRET` | ✅ | Min 32 chars. Sign refresh tokens |
| `REDIS_URL` | ✅ | Redis connection string |
| `FRONTEND_URL` | ✅ | For CORS and invite email links |
| `NEXT_PUBLIC_API_URL` | ✅ | Frontend → Backend URL |
| `AWS_ACCESS_KEY_ID` | Optional | For S3 file uploads |
| `AWS_SECRET_ACCESS_KEY` | Optional | For S3 file uploads |
| `AWS_S3_BUCKET` | Optional | S3 bucket name |
| `RESEND_API_KEY` | Optional | For transactional emails |
| `STRIPE_SECRET_KEY` | Optional | For billing/subscriptions |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe webhook verification |
| `SUPER_ADMIN_EMAIL` | Optional | Defaults to `admin@hrms.app` |
| `SUPER_ADMIN_PASSWORD` | Optional | Defaults to `SuperAdmin@123` |

---

## Database Setup

### Migrations

```bash
# Create a new migration
cd backend
npx prisma migrate dev --name describe_change

# Apply in production
npm run db:migrate

# Apply RLS policies (run once after first migration)
npm run db:rls
```

### How Row-Level Security works

Every request sets a PostgreSQL session variable before executing queries:

```sql
SET LOCAL app.tenant_id = 'uuid-of-tenant';
```

All RLS policies read this variable:

```sql
CREATE POLICY tenant_isolation ON employees
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());
```

This means even a compromised query cannot read another tenant's data — the database enforces it.

---

## Seed Data

After running `npm run db:seed`:

### Company A — Acme Inc
- **10 employees** across Engineering, HR, Sales departments
- **2 leave requests** (1 pending annual leave, 1 approved sick leave)
- **1 open job posting** (Senior Software Engineer, $100k–$130k)
- **1 processed payroll run** (June 2024)
- **6 leave types** pre-configured

### Company B — Beta Corp
- **5 employees** in Technology department
- **1 completed payroll run** (June 2024, status: PAID)
- **Onboarding checklist** in progress for newest employee

---

## Deployment

### Docker Compose (Render / Coolify / VPS)

```bash
# Copy env and configure
cp .env.example .env
nano .env  # Set all production values

# Build and start everything
docker-compose up -d --build

# Run migrations + seed inside container
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:rls
docker-compose exec backend npm run db:seed
```

### Vercel (Frontend) + Render (Backend)

**Backend on Render:**
1. Create a new Web Service
2. Build command: `cd backend && npm install && npm run build`
3. Start command: `npm run db:migrate && node dist/server.js`
4. Add all environment variables from `.env.example`

**Frontend on Vercel:**
1. Import repository, set root to `frontend/`
2. Set `NEXT_PUBLIC_API_URL` to your Render backend URL
3. Deploy

### Coolify

Import `docker-compose.yml` as a Docker Compose application. Set environment variables via the Coolify UI. Enable health checks.

---

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@hrms.app` | `SuperAdmin@123` |
| Acme Inc Admin | `admin@acme-inc.com` | `Admin@1234` |
| Beta Corp Admin | `admin@beta-corp.com` | `Admin@1234` |

**⚠️ Change all passwords before deploying to production.**

---

## API Reference

Base URL: `http://localhost:4000/api`

All protected endpoints require: `Authorization: Bearer <access_token>`

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | Public | Create company + first admin |
| POST | `/auth/login` | Public | Login, get tokens |
| POST | `/auth/refresh` | Public | Refresh access token |
| POST | `/auth/logout` | ✅ | Revoke refresh token |
| GET | `/auth/me` | ✅ | Current user + tenant |
| POST | `/auth/invite` | ✅ Admin | Invite user via email |
| POST | `/auth/accept-invite` | Public | Accept invite, create account |

### Employees

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/employees` | ✅ | List (search, filter, paginate) |
| GET | `/employees/org-chart` | ✅ | Org chart tree |
| GET | `/employees/:id` | ✅ | Full employee profile |
| POST | `/employees` | HR+ | Create employee |
| PATCH | `/employees/:id` | HR+ | Update employee |
| DELETE | `/employees/:id` | Admin | Terminate (soft delete) |
| POST | `/employees/import` | HR+ | Bulk CSV import |
| GET | `/employees/export/csv` | HR+ | Export all as CSV |

### Attendance & Leave

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/attendance/clock-in` | ✅ | Clock in (geolocation optional) |
| POST | `/attendance/clock-out` | ✅ | Clock out |
| GET | `/attendance/today` | ✅ | Today's record |
| GET | `/attendance/my` | ✅ | My monthly attendance |
| GET | `/attendance` | HR+ | All records (filter by month/employee) |
| GET | `/attendance/leave-types` | ✅ | List leave types |
| POST | `/attendance/leave` | ✅ | Submit leave request |
| GET | `/attendance/leave` | ✅ | List leave requests |
| PATCH | `/attendance/leave/:id/approve` | HR+ | Approve or reject |

### Payroll

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/payroll` | HR+ | List payroll runs |
| POST | `/payroll/run` | HR+ | Create & process payroll run |
| GET | `/payroll/:id` | HR+ | Run with all payslip items |
| GET | `/payroll/payslip/:itemId` | HR+ | Download PDF payslip |

### Recruitment

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/recruitment/jobs` | ✅ | List jobs |
| POST | `/recruitment/jobs` | HR+ | Create job |
| PATCH | `/recruitment/jobs/:id` | HR+ | Update job |
| DELETE | `/recruitment/jobs/:id` | HR+ | Delete job |
| GET | `/recruitment/candidates` | HR+ | List candidates (filter by job/stage) |
| POST | `/recruitment/candidates` | HR+ | Add candidate |
| PATCH | `/recruitment/candidates/:id/stage` | HR+ | Move pipeline stage |
| POST | `/recruitment/interviews` | HR+ | Schedule interview |

### Analytics

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/analytics/dashboard` | HR+ | KPI summary |
| GET | `/analytics/headcount` | HR+ | Monthly headcount (6 months) |
| GET | `/analytics/attendance-summary` | HR+ | Status breakdown (current month) |
| GET | `/analytics/department-headcount` | HR+ | Employees per department |
| GET | `/analytics/turnover` | HR+ | Joined/left by month |
| GET | `/analytics/payroll-cost` | HR+ | Payroll cost trend |

### Performance

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/performance/goals` | ✅ | List goals |
| POST | `/performance/goals` | ✅ | Create goal |
| PATCH | `/performance/goals/:id` | ✅ | Update progress |
| GET | `/performance/review-cycles` | HR+ | List cycles |
| POST | `/performance/review-cycles` | HR+ | Create cycle |
| POST | `/performance/feedback` | ✅ | Submit 360° feedback |
| GET | `/performance/feedback/:employeeId` | ✅ | Get feedback for employee |

### Learning & Development

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/learning/courses` | ✅ | Course catalogue |
| POST | `/learning/courses` | HR+ | Create course |
| POST | `/learning/courses/:id/enroll` | HR+ | Enroll employees |
| PATCH | `/learning/enrollments/:id/progress` | ✅ | Update progress |
| GET | `/learning/my-courses` | ✅ | My enrollments |

### Engagement

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/engagement/announcements` | ✅ | Company announcements |
| POST | `/engagement/announcements` | HR+ | Create announcement |
| POST | `/engagement/badges` | ✅ | Give recognition badge |
| GET | `/engagement/surveys` | ✅ | List surveys |
| POST | `/engagement/surveys` | HR+ | Create survey |
| POST | `/engagement/surveys/:id/respond` | ✅ | Submit survey response |

### Super Admin

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/admin/tenants` | SuperAdmin | List all companies |
| GET | `/admin/tenants/:id` | SuperAdmin | Company details |
| PATCH | `/admin/tenants/:id/status` | SuperAdmin | Suspend/activate |
| PATCH | `/admin/tenants/:id/plan` | SuperAdmin | Change subscription plan |
| GET | `/admin/stats` | SuperAdmin | Platform-wide stats |
| GET | `/admin/audit-logs` | SuperAdmin | All audit logs |

---

## Module Overview

| Module | Features |
|--------|---------|
| **Auth** | Signup with company creation, JWT (15min) + refresh (7d), invite flow, role-based access |
| **Core HR** | Employee profiles, org chart, CSV import/export, document vault |
| **Recruitment** | Job postings, Kanban pipeline, interview scheduling |
| **Onboarding** | Task checklists, templates, progress tracking |
| **Attendance** | Web clock-in/out with geolocation, leave requests, approval workflow |
| **Payroll** | Monthly payroll runs, PDF payslips, attendance-integrated calculations |
| **Performance** | OKRs/KPIs, 360° feedback, review cycles |
| **Learning** | Course catalogue, enrollment, progress tracking |
| **Engagement** | Announcements, recognition badges, pulse surveys |
| **Analytics** | Headcount trends, turnover, payroll cost, department breakdown |
| **Super Admin** | Tenant management, plan control, audit logs |

---

## Security Checklist

- ✅ Passwords hashed with bcrypt (cost 12)
- ✅ Input validated with Zod on all endpoints
- ✅ SQL injection prevention via Prisma parameterised queries
- ✅ Row-Level Security at database layer
- ✅ Tenant isolation enforced at middleware + query layer
- ✅ Rate limiting: 300 req/15min globally, 20 req/15min on auth
- ✅ Helmet security headers
- ✅ CORS restricted to `FRONTEND_URL`
- ✅ JWT short-lived (15min) with rotation on refresh
- ✅ Audit log on all write operations with tenant context
- ✅ No SQL injection via parameterised queries + ORM
