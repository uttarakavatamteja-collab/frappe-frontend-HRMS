# Product Requirements Document — Multi-Tenant HRMS SaaS

**Version**: 1.0  
**Status**: Active  

---

## 1. Overview

A cloud-based Human Resource Management System (HRMS) delivered as a multi-tenant SaaS platform. Each company (tenant) is fully isolated — employees, data, files, and settings are never shared across tenants. The platform supports everything from core HR through payroll, recruitment, and analytics.

---

## 2. Tenancy Model

- **Shared database, row-level isolation** via `tenant_id` UUID on every table.
- Tenant identified from JWT claim (`tenant_id`) on every authenticated request.
- Middleware enforces tenant scope before any database query executes.
- PostgreSQL Row-Level Security (RLS) as a second layer of defence.
- File storage: `s3://bucket/tenant_{id}/employees/{emp_id}/documents/`

---

## 3. User Roles & Permissions

| Role | Scope | Capabilities |
|------|-------|-------------|
| Super Admin | Platform | All tenants, billing, suspension, audit logs |
| Company Admin | Own tenant | All HR functions, settings, invite users |
| HR Manager | Own tenant | Employees, payroll, recruitment, reports |
| Employee | Own profile | Self-service: leave, payslips, profile, courses |

---

## 4. Modules

### 4.1 Auth & Multi-Tenancy
- Email/password signup with company creation
- First user becomes Company Admin automatically
- Invite flow: Admin sends invite link with `tenant_id` embedded
- JWT: `{ sub, tenant_id, role, email }`
- Session: 7-day refresh token, 15-min access token

### 4.2 Company Dashboard
- Summary: headcount, open positions, attendance today, pending leaves
- Company profile: name, logo, timezone, fiscal year
- Subscription status badge

### 4.3 Core HR — Employee Database
- Full employee profile: personal, job details, compensation, emergency contacts
- Org chart (hierarchical, manager relationship)
- Bulk CSV import/export
- Document vault per employee (contracts, IDs, certificates)
- Employment status: active, on leave, terminated, probation

### 4.4 Recruitment (ATS)
- Job postings (title, department, description, requirements, status)
- Candidate pipeline: applied → screening → interview → offer → hired/rejected
- Resume/CV upload (S3 per tenant)
- Interview scheduling with notes
- Offer letter generation

### 4.5 Onboarding
- Onboarding checklist per new hire
- Task assignment (IT setup, HR paperwork, buddy assignment)
- Document collection (signed contracts, ID verification)
- Welcome email trigger on task completion

### 4.6 Time & Attendance
- Web clock-in/out with optional geolocation
- Manual attendance entry (HR only)
- Leave types: annual, sick, casual, unpaid, maternity/paternity
- Leave request → approval workflow
- Leave balance tracker per employee
- Attendance calendar view (monthly)
- Overtime calculation

### 4.7 Payroll
- Salary structure: basic, HRA, allowances, deductions
- Monthly payroll run (auto-calculate from attendance)
- Payslip PDF generation (tenant-branded)
- Payroll history and audit trail
- Tax calculation (configurable per tenant)

### 4.8 Performance Management
- Goal setting: OKRs and KPIs per employee/team
- Review cycles (quarterly, annual)
- 360° feedback (peer, manager, self)
- Performance rating with calibration
- Development plans

### 4.9 Learning & Development
- Course catalogue (internal + external links)
- Course assignment to employees/departments
- Progress tracking (% complete, quiz scores)
- Certificate generation on completion
- Learning path creation

### 4.10 Employee Engagement
- Company-wide announcements
- Recognition badges (peer-to-peer)
- Pulse surveys (5-question, anonymous)
- Survey results dashboard (HR only)

### 4.11 Analytics & Reporting
- Headcount over time
- Attendance rate, late arrivals, absenteeism
- Turnover and attrition rate
- Payroll cost by department
- Leave utilisation
- Export: PNG chart, PDF report, CSV data

### 4.12 Super Admin Panel
- List all tenants with status, plan, employee count
- Suspend/activate tenant
- Impersonate tenant (read-only audit)
- Platform-wide usage stats
- Billing management (Stripe)

---

## 5. Non-Functional Requirements

- Response time: < 300ms for API (p95), < 2s page load
- Uptime: 99.9% SLA
- Security: bcrypt passwords, parameterised queries, Zod validation, helmet, CORS, rate limiting
- Audit log: every write operation logged with `(tenant_id, user_id, table, action, diff, timestamp)`
- GDPR: data export and deletion per employee on request
- Accessibility: WCAG 2.1 AA

---

## 6. Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Shadcn/ui |
| Backend | Node.js + Express, TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 15 |
| Cache | Redis 7 |
| Auth | Supabase Auth (or JWT + bcrypt) |
| File storage | AWS S3 / Cloudflare R2 |
| Email | Resend / SendGrid |
| Payments | Stripe |
| Realtime | Supabase Realtime / Socket.io |
| Deployment | Docker + docker-compose, Render/Coolify/Vercel |

---

## 7. Seed Data

### Company A — Acme Inc
- 10 employees across Engineering, HR, Sales
- 2 leave requests (1 pending, 1 approved)
- 1 open job posting (Senior Engineer)
- 1 completed payroll run

### Company B — Beta Corp
- 5 employees
- 1 completed payroll run
- 1 onboarding checklist in progress
