# Employee Data Flow & Architecture

## Complete Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    HR ADMIN WORKFLOW                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  1. HR Admin logs in                                             │
│     → /auth/login with admin@company.com / password              │
│     → JWT token issued: {role: 'COMPANY_ADMIN', tenantId: '...'}│
│                                                                   │
│  2. HR creates employee                                          │
│     → /dashboard/employees/new                                   │
│     → Fills form:                                                │
│        - firstName, lastName, email                              │
│        - phone, dateOfBirth                                      │
│        - address, emergencyContact                               │
│        - jobTitle, departmentId                                  │
│        - employmentType, hireDate                                │
│        - managerId, salary, currency                             │
│        - status (ACTIVE, PROBATION, etc.)                        │
│     → POST /api/employees                                        │
│     → Prisma creates record:                                     │
│        INSERT INTO employees (tenantId, ...) VALUES (...)        │
│     → Database returns: employee ID                              │
│     → HR sees success message                                    │
│                                                                   │
│  3. HR sends invite (or employee signs up directly)              │
│     → Option A: HR clicks "Send invite"                          │
│        - Email sent to employee@company.com                      │
│        - Link: /auth/accept-invite?token=xxx                     │
│     → Option B: Employee self-registers at /auth/signup          │
│        - System auto-links to employee record                    │
│                                                                   │
│  4. Employee creates account                                     │
│     → Email link or /auth/signup                                 │
│     → Sets password (hashed with bcrypt)                         │
│     → CREATE user account                                        │
│        INSERT INTO users (                                       │
│          tenantId, email, passwordHash, role='EMPLOYEE'          │
│        )                                                         │
│     → User record created with tenantId + employeeId link        │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    EMPLOYEE WORKFLOW                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  5. Employee logs in                                             │
│     → /auth/login                                                │
│     → Email: employee@company.com                                │
│     → Password: (entered by employee)                            │
│     → Server:                                                    │
│        1. Find user by email                                     │
│        2. Verify password with bcrypt.compare()                  │
│        3. Check passwordHash matches                             │
│        4. Generate JWT token:                                    │
│           {                                                      │
│             sub: 'user-id',                                      │
│             tenantId: 'company-id',                              │
│             role: 'EMPLOYEE',                                    │
│             email: 'employee@company.com',                       │
│             iat: 1704067200,                                     │
│             exp: 1704067200 + 15mins                             │
│           }                                                      │
│        5. Return: accessToken + refreshToken                     │
│     → Frontend stores tokens (localStorage)                      │
│     → Redirects to /dashboard                                    │
│                                                                   │
│  6. Employee views their profile                                 │
│     → GET /dashboard/profile                                     │
│     → Frontend queries: GET /api/employees?search=me             │
│     → Server receives request:                                   │
│        - Extract JWT from Authorization header                   │
│        - Verify token signature                                  │
│        - Extract: tenantId, userId, role                         │
│        - Attach to req: {req.tenantId, req.userId, req.role}     │
│     → Query database:                                            │
│        SELECT * FROM employees                                   │
│        WHERE                                                     │
│          tenantId = req.tenantId AND                             │
│          userId = req.userId                                     │
│        LIMIT 1                                                   │
│     → Also applies PostgreSQL RLS:                               │
│        SET LOCAL app.tenant_id = 'company-id'                    │
│        (automatic filtering at database level)                   │
│     → Returns ONLY that employee's record:                       │
│        {                                                         │
│          id: 'emp-123',                                          │
│          firstName: 'John',                                      │
│          lastName: 'Smith',                                      │
│          email: 'john@company.com',                              │
│          phone: '+1-555-0123',                                   │
│          dateOfBirth: '1990-05-15',                              │
│          jobTitle: 'Software Engineer',                          │
│          department: {id, name},                                 │
│          salary: 120000,                                         │
│          status: 'ACTIVE',                                       │
│          hireDate: '2024-01-01'                                  │
│        }                                                         │
│     → Frontend displays in /dashboard/profile                    │
│                                                                   │
│  7. Employee clocks in                                           │
│     → Clicks "Clock in" button                                   │
│     → POST /api/attendance/clock-in                              │
│     → Server:                                                    │
│        1. Verify JWT token (same as step 6)                      │
│        2. Get current timestamp (UTC)                            │
│        3. Create attendance record:                              │
│           INSERT INTO attendance_records (                       │
│             tenantId, employeeId, date, clockInTime              │
│           ) VALUES (                                             │
│             'company-id', 'emp-123', '2024-05-15', NOW()         │
│           )                                                      │
│        4. PostgreSQL RLS enforces:                               │
│           WHERE tenantId = 'company-id'                          │
│        5. Return: {clockInTime: '09:15:00Z', date: '2024-05-15'} │
│     → Frontend shows: "Clock in: 9:15 AM"                        │
│                                                                   │
│  8. Employee clocks out                                          │
│     → Clicks "Clock out" button (after 8.5 hours)                │
│     → POST /api/attendance/clock-out                             │
│     → Server:                                                    │
│        1. Get today's attendance record for employee             │
│           SELECT * FROM attendance_records                       │
│           WHERE                                                  │
│             tenantId = 'company-id' AND                          │
│             employeeId = 'emp-123' AND                           │
│             date = '2024-05-15'                                  │
│        2. Update with clockOutTime:                              │
│           UPDATE attendance_records                              │
│           SET clockOutTime = NOW()                               │
│           WHERE id = 'rec-id'                                    │
│        3. Calculate hours:                                       │
│           totalHours = (clockOutTime - clockInTime) / 3600       │
│        4. Update total_hours and status:                         │
│           UPDATE attendance_records                              │
│           SET                                                    │
│             totalHours = 8.5,                                    │
│             status = 'PRESENT'                                   │
│           WHERE id = 'rec-id'                                    │
│        5. Return: {clockOutTime: '17:45:00Z', totalHours: 8.5}   │
│     → Frontend shows: "Clock out: 5:45 PM" + "8.5 hours"         │
│                                                                   │
│  9. Employee requests leave                                      │
│     → Goes to /dashboard/my-attendance                           │
│     → Clicks "+ Request leave"                                   │
│     → Fills form:                                                │
│        - Leave type: "Annual Leave"                              │
│        - Start date: 2024-06-10 (Monday)                         │
│        - End date: 2024-06-12 (Wednesday)                        │
│        - Reason: "Family visit"                                  │
│     → POST /api/attendance/leave                                 │
│     → Server:                                                    │
│        1. Verify dates (end >= start)                            │
│        2. Calculate working days (excluding weekends):           │
│           Mon 10 = 1 day                                         │
│           Tue 11 = 1 day                                         │
│           Wed 12 = 1 day                                         │
│           Total = 3 working days                                 │
│        3. Insert leave request:                                  │
│           INSERT INTO leave_requests (                           │
│             tenantId, employeeId, leaveTypeId,                   │
│             startDate, endDate, totalDays, reason, status        │
│           ) VALUES (                                             │
│             'company-id', 'emp-123', 'lt-annual',                │
│             '2024-06-10', '2024-06-12', 3, 'Family visit',       │
│             'PENDING'                                            │
│           )                                                      │
│        4. Return: {                                              │
│             id: 'lr-456',                                        │
│             status: 'PENDING',                                   │
│             totalDays: 3                                         │
│           }                                                      │
│     → Frontend shows: "Leave request submitted - Pending approval"│
│                                                                   │
│  10. Employee views attendance summary                           │
│      → GET /dashboard/my-attendance (select month)               │
│      → Frontend: GET /api/attendance/my?month=2024-05            │
│      → Server queries:                                           │
│         SELECT * FROM attendance_records                         │
│         WHERE                                                    │
│           tenantId = 'company-id' AND                            │
│           employeeId = 'emp-123' AND                             │
│           EXTRACT(MONTH FROM date) = 5 AND                       │
│           EXTRACT(YEAR FROM date) = 2024                         │
│         ORDER BY date DESC                                       │
│      → Returns: [                                                │
│          {date: '2024-05-15', clockIn: '09:15', clockOut: '17:45',│
│           totalHours: 8.5, status: 'PRESENT'},                   │
│          {date: '2024-05-14', clockIn: '09:00', clockOut: '17:30',│
│           totalHours: 8.5, status: 'PRESENT'},                   │
│          ...more records                                         │
│        ]                                                         │
│      → Calculates stats:                                         │
│         Present days: 20                                         │
│         Absent days: 1                                           │
│         On leave days: 1                                         │
│         Total recorded: 22                                       │
│         Attendance rate: 20/22 = 90.9%                           │
│      → Frontend displays table + stats                           │
│                                                                   │
│  11. Employee views payslip                                      │
│      → GET /dashboard/my-payslips                                │
│      → Frontend: GET /api/payroll (filters by employeeId)        │
│      → Server queries all payroll runs, finds ones with:         │
│         SELECT pr.* FROM payroll_runs pr                         │
│         JOIN payroll_items pi ON pr.id = pi.payrollRunId         │
│         WHERE                                                    │
│           pr.tenantId = 'company-id' AND                         │
│           pi.employeeId = 'emp-123'                              │
│      → Returns: [{period: '2024-05', status: 'PAID'}, ...]       │
│      → Employee clicks month (e.g., May 2024)                    │
│      → GET /api/payroll/May-2024                                 │
│      → Server queries payroll_items for that run + employee:     │
│         SELECT pi.* FROM payroll_items pi                        │
│         WHERE                                                    │
│           pi.payrollRunId = 'pr-may-2024' AND                    │
│           pi.employeeId = 'emp-123'                              │
│      → Returns detailed payslip:                                 │
│         {                                                        │
│           basicSalary: 10000,                                    │
│           allowances: {hra: 4000, transport: 1000, medical: 500},│
│           grossSalary: 15500,                                    │
│           deductions: {tax: 1000, pf: 600, insurance: 200},      │
│           netSalary: 13700,                                      │
│           workingDays: 22,                                       │
│           presentDays: 20,                                       │
│           unpaidLeaveDays: 0                                     │
│         }                                                        │
│      → Frontend displays formatted payslip                       │
│      → Employee clicks "Download PDF"                            │
│      → GET /api/payroll/payslip/:itemId                          │
│      → Server generates PDF using pdfkit library                 │
│      → Returns PDF blob to browser                               │
│      → Browser auto-downloads payslip.pdf                        │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                  MONTHLY PAYROLL WORKFLOW                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  12. HR runs payroll                                             │
│      → /dashboard/payroll → "Run May 2024"                       │
│      → POST /api/payroll/run {period: '2024-05'}                 │
│      → Server:                                                   │
│         1. Fetch all ACTIVE employees:                           │
│            SELECT * FROM employees                               │
│            WHERE status = 'ACTIVE' AND tenantId = 'company-id'   │
│         2. For each employee, get attendance:                    │
│            SELECT COUNT(*) as presentDays                        │
│            FROM attendance_records                               │
│            WHERE                                                 │
│              employeeId = 'emp-id' AND                           │
│              EXTRACT(MONTH FROM date) = 5 AND                    │
│              status = 'PRESENT'                                  │
│         3. Calculate salary for each:                            │
│            basicSalary = employee.salary / 22 (working days)     │
│            allowances = {                                        │
│              hra: basicSalary * 0.40,                            │
│              transport: basicSalary * 0.10,                      │
│              medical: 500                                        │
│            }                                                     │
│            grossSalary = basicSalary + sum(allowances)           │
│            taxRate = grossSalary > 100k ? 0.20 :                 │
│                      grossSalary > 50k ? 0.10 : 0.05             │
│            tax = grossSalary * taxRate                           │
│            pf = basicSalary * 0.12                               │
│            insurance = 200                                       │
│            netSalary = grossSalary - tax - pf - insurance        │
│         4. Create payroll_items for each employee:               │
│            INSERT INTO payroll_items (                           │
│              payrollRunId, employeeId, basicSalary,              │
│              allowances, grossSalary, deductions,                │
│              netSalary, workingDays, presentDays                 │
│            )                                                     │
│         5. Update payroll_run status to 'PROCESSED'              │
│      → HR sees: "Payroll processed for 10 employees"             │
│      → Employees can now view payslips                           │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Database Schema (Simplified)

```sql
-- Companies/Tenants
CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  name VARCHAR(255),
  subscriptionPlan ENUM ('FREE', 'PRO', 'ENTERPRISE'),
  createdAt TIMESTAMP
);

-- User Accounts
CREATE TABLE users (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  email VARCHAR(255) UNIQUE,
  passwordHash VARCHAR(255),  -- bcrypt
  role ENUM ('EMPLOYEE', 'HR_MANAGER', 'COMPANY_ADMIN', 'SUPER_ADMIN'),
  createdAt TIMESTAMP
);

-- Employee Records
CREATE TABLE employees (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  userId UUID REFERENCES users(id),
  firstName VARCHAR(255),
  lastName VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(20),
  dateOfBirth DATE,
  address JSONB,  -- {street, city, state, zip}
  emergencyContact JSONB,  -- {name, relation, phone}
  jobTitle VARCHAR(255),
  departmentId UUID,
  employmentType ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT'),
  hireDate DATE,
  managerId UUID REFERENCES employees(id),
  salary DECIMAL(12,2),
  currency VARCHAR(3),
  status ENUM ('ACTIVE', 'PROBATION', 'ON_LEAVE', 'TERMINATED'),
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);

-- Clock In/Out Records
CREATE TABLE attendance_records (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  employeeId UUID REFERENCES employees(id),
  date DATE,
  clockInTime TIMESTAMP,
  clockOutTime TIMESTAMP,
  totalHours DECIMAL(5,2),
  status ENUM ('PRESENT', 'ABSENT', 'ON_LEAVE'),
  createdAt TIMESTAMP
);

-- Leave Types
CREATE TABLE leave_types (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  name VARCHAR(255),  -- "Annual Leave", "Sick Leave"
  daysAllowed INT,
  color VARCHAR(7),  -- "#FF5733"
  createdAt TIMESTAMP
);

-- Leave Requests
CREATE TABLE leave_requests (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  employeeId UUID REFERENCES employees(id),
  leaveTypeId UUID REFERENCES leave_types(id),
  startDate DATE,
  endDate DATE,
  totalDays INT,  -- auto-calculated, excludes weekends
  reason TEXT,
  status ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'),
  approvedBy UUID REFERENCES users(id),
  approvedAt TIMESTAMP,
  createdAt TIMESTAMP
);

-- Payroll Runs (monthly)
CREATE TABLE payroll_runs (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  period VARCHAR(7),  -- "2024-05"
  status ENUM ('DRAFT', 'PROCESSING', 'PROCESSED', 'PAID'),
  createdAt TIMESTAMP
);

-- Payroll Items (per employee, per month)
CREATE TABLE payroll_items (
  id UUID PRIMARY KEY,
  tenantId UUID REFERENCES tenants(id),
  payrollRunId UUID REFERENCES payroll_runs(id),
  employeeId UUID REFERENCES employees(id),
  basicSalary DECIMAL(12,2),
  allowances JSONB,  -- {hra, transport, medical}
  grossSalary DECIMAL(12,2),
  deductions JSONB,  -- {tax, pf, insurance}
  netSalary DECIMAL(12,2),
  workingDays INT,
  presentDays INT,
  leaveDays INT,
  unpaidLeaveDays INT,
  createdAt TIMESTAMP
);

-- Row-Level Security Policies
CREATE POLICY employee_isolation ON employees
  USING (tenantId = current_setting('app.tenant_id')::UUID);

CREATE POLICY attendance_isolation ON attendance_records
  USING (tenantId = current_setting('app.tenant_id')::UUID);

-- And so on for all tables...
```

---

## Security Layers

```
Layer 1: Database (PostgreSQL RLS)
  ├─ Automatic filtering by tenant_id
  ├─ Set LOCAL app.tenant_id before queries
  └─ Even if app code is compromised, DB enforces isolation

Layer 2: Application (Middleware)
  ├─ Verify JWT token signature
  ├─ Extract tenantId from token
  ├─ Attach to every request: req.tenantId, req.userId, req.role
  └─ Check: can this user access this data?

Layer 3: Query Level (Prisma)
  ├─ Redundant filtering by tenantId on every query
  ├─ .where({tenantId: req.tenantId})
  └─ Belt-and-suspenders approach

Layer 4: Password (bcrypt)
  ├─ Hash with cost=12 (slow, intentional)
  ├─ Salt automatically generated
  ├─ Example: $2b$12$R9h7cIPz0gi.URNNGHQ1d.ez6vCYDpqvZYBALVMYXyPmWHI1YjLky
  └─ Cannot be reversed

Layer 5: Tokens (JWT)
  ├─ Signed with JWT_SECRET
  ├─ Expire: access token in 15 minutes
  ├─ Refresh: new tokens every 7 days max
  └─ Stored in localStorage (or httpOnly cookie in production)
```

---

## Audit Trail

Every action is logged:

```
INSERT INTO audit_logs (
  tenantId, userId, action, entity, entityId, changes, createdAt
) VALUES (
  'company-123',
  'admin-456',
  'CREATE',
  'EMPLOYEE',
  'emp-789',
  '{name: "John Smith", email: "john@company.com"}',
  NOW()
)
```

**Example log entries:**
```
2024-05-15 09:00 | admin@company.com | CREATE | EMPLOYEE | emp-123 | John Smith hired
2024-05-15 09:15 | john@company.com  | CLOCK_IN | ATTENDANCE | att-456 | Clock in: 9:15 AM
2024-05-15 17:45 | john@company.com  | CLOCK_OUT | ATTENDANCE | att-456 | Clock out: 5:45 PM
2024-05-20 10:30 | john@company.com  | REQUEST_LEAVE | LEAVE_REQ | lr-789 | Annual Leave Jun 10-12
2024-05-22 14:00 | hr@company.com    | APPROVE_LEAVE | LEAVE_REQ | lr-789 | Approved Jun 10-12
```

All traceable, all encrypted.
