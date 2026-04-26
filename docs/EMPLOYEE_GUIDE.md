# Employee Self-Service Setup & Usage Guide

## Overview
The HRMS now has a complete **employee self-service portal** where:
- ✅ Employees have **separate login credentials**
- ✅ Employees can **only see their own data** (privacy enforced by database)
- ✅ Employees can **view/download payslips**
- ✅ Employees can **clock in/out** and **view attendance**
- ✅ Employees can **request leave**
- ✅ Employees can **view their personal details**

---

## **How to Add an Employee & Create Login**

### **Step 1: HR Admin Adds Employee Details**

**Navigate to**: `/dashboard/employees/new`

Fill in these details (all saved to database):

**Personal Information:**
- First name, Last name
- Email address (becomes their login username)
- Phone number
- Date of birth
- Address (street, city, state, zip)
- Emergency contact (name, relationship, phone)

**Job Information:**
- Job title (e.g., "Software Engineer", "Manager")
- Department (select from dropdown)
- Employment type (Full-time, Part-time, Contract)
- Hire date
- Reporting manager (select from list)
- Annual salary
- Currency

**Status & Documents:**
- Employment status (Active, Probation, On Leave, etc.)
- Attachments (ID, certificates, contracts)

```
All data is stored in PostgreSQL with encryption at rest
Automatic audit log: who created, when, and what changed
```

### **Step 2: HR Sends Invite Email**

When employee is created, HR can:
1. Click "Send invite" button
2. System sends email to employee with link
3. Email includes temporary password reset link
4. Employee clicks link → sets their own password
5. Employee gets access

**OR** HR Admin can manually send credentials:
- Email: `employee@company.com` (the email you added)
- Temporary password: Generated automatically
- Employee must change password on first login

---

## **Employee Login & Access**

### **Login Page**: `http://localhost:3000/auth/login`

**Employees enter:**
- Email: Their company email (e.g., `john.smith@company.com`)
- Password: The password they set

**After login, employees see:**
- Dashboard with their own data only
- **Cannot see** other employees' salaries/attendance/personal info
- **Can only access** their own records

---

## **Employee Pages (New)**

### **1. My Profile** → `/dashboard/profile`

**Personal Section:**
- View/edit personal info (phone, DOB, address, emergency contact)
- All details saved to database

**Job Section:**
- Job title, department, manager
- Hire date, employment type
- Salary (displayed to employee)

**Quick Stats:**
- Attendance rate this month
- Annual leave available
- Employment status
- Months employed

**Recent Payslips:**
- Last 6 months visible
- Click to download PDF

---

### **2. My Attendance** → `/dashboard/my-attendance`

**Clock In/Out Card:**
```
Today: 9:15 AM (Clock in)
       5:45 PM (Clock out)
Total: 8.5 hours
```
- Real-time status display
- Automatic calculations
- Works on mobile too

**Monthly Attendance Table:**
- Selectable month (January, February, etc.)
- Shows: Date, Clock in time, Clock out time, Hours worked, Status
- Color-coded status (Present=Green, Absent=Red, On Leave=Blue)

**Monthly Stats:**
- Attendance rate: 92%
- Present days: 20 of 22
- Absent days: 1
- On leave days: 1

**My Leave Requests:**
- View all submitted leave requests
- Shows: Type, date range, days, approval status (Pending/Approved/Rejected)
- Click "+ Request" to submit new leave request

**Leave Request Form:**
```
Leave type:     [Dropdown: Annual, Sick, Personal, etc.]
Start date:     [Date picker]
End date:       [Date picker]
Reason:         [Text area - optional]
                [Submit button]
```

All leave requests automatically:
- Calculate working days (excludes weekends)
- Send notification to manager
- Update in database with timestamp
- Show approval status

---

### **3. My Payslips** → `/dashboard/my-payslips`

**Left Panel - Payroll History:**
- List of last 12 months
- Shows month + status (Disbursed, Processed, Draft)
- Color-coded by status

**Right Panel - Detailed Payslip:**

```
═════════════════════════════════════
        PAYSLIP - May 2024
═════════════════════════════════════

EARNINGS:
  Basic salary         $5,000.00
  HRA allowance        $2,000.00
  Transport            $500.00
  Medical              $500.00
  ─────────────────────────────────
  GROSS SALARY         $8,000.00

DEDUCTIONS:
  Income tax           -$800.00
  PF (12%)             -$600.00
  Insurance            -$200.00
  ─────────────────────────────────
  TOTAL DEDUCTIONS     -$1,600.00

ATTENDANCE:
  Working days: 22    Present: 22
  Paid leave: 2       Unpaid: 0

═════════════════════════════════════
  NET SALARY           $6,400.00
═════════════════════════════════════
```

**Features:**
- Download as PDF (button at top right)
- Automatic calculation of deductions
- Based on actual attendance from clock-in/out
- Attendance section shows presence breakdown

---

## **Database: What Gets Saved**

### **Employees Table**
```sql
id              UUID
tenantId        UUID (company identifier)
userId          UUID (links to user account)
firstName       STRING
lastName        STRING
email           STRING
phone           STRING
dateOfBirth     DATE
address         JSON {street, city, state, zip}
emergencyContact JSON {name, relation, phone}
jobTitle        STRING
departmentId    UUID (reference to Department)
employmentType  ENUM (Full-time, Part-time, Contract)
hireDate        DATE
managerId       UUID (reference to another Employee)
salary          DECIMAL(12,2)
currency        STRING (USD, INR, etc.)
status          ENUM (Active, Probation, On Leave, Terminated)
createdAt       TIMESTAMP
updatedAt       TIMESTAMP
```

### **User Account** (Separate table for login)
```sql
id              UUID
tenantId        UUID (same company)
email           STRING (unique)
passwordHash    STRING (bcrypt + salt)
firstName       STRING
lastName        STRING
role            ENUM (EMPLOYEE, HR_MANAGER, COMPANY_ADMIN, SUPER_ADMIN)
createdAt       TIMESTAMP
lastLogin       TIMESTAMP
```

### **Attendance Records**
```sql
id              UUID
tenantId        UUID
employeeId      UUID (which employee)
date            DATE
clockInTime     TIMESTAMP (stored in UTC)
clockOutTime    TIMESTAMP
totalHours      DECIMAL(5,2)
status          ENUM (Present, Absent, On Leave)
createdAt       TIMESTAMP
```

### **Leave Requests**
```sql
id              UUID
tenantId        UUID
employeeId      UUID
leaveTypeId     UUID
startDate       DATE
endDate         DATE
totalDays       INT (auto-calculated, excludes weekends)
reason          TEXT
status          ENUM (Pending, Approved, Rejected, Cancelled)
approvedBy      UUID (which manager approved)
approvedAt      TIMESTAMP
createdAt       TIMESTAMP
```

### **Payroll Items** (In payroll run)
```sql
id              UUID
payrollRunId    UUID
employeeId      UUID
basicSalary     DECIMAL(12,2)
allowances      JSON {hra, transport, medical, etc.}
grossSalary     DECIMAL(12,2)
deductions      JSON {tax, pf, insurance, etc.}
netSalary       DECIMAL(12,2)
workingDays     INT
presentDays     INT
leaveDays       INT
unpaidLeaveDays INT
```

---

## **Privacy & Security**

### **How Employee Data is Protected:**

**1. Database-Level Security (Row-Level Security)**
```sql
-- PostgreSQL enforces this automatically
WHERE tenant_id = current_user_tenant
```
Even if a hacker gets database access, they can only see one company's data.

**2. Application-Level Filtering**
```typescript
// Every API call checks:
if (user.tenantId !== record.tenantId) {
  throw new Unauthorized("Cannot access other tenant's data");
}
if (user.role === 'EMPLOYEE' && record.employeeId !== user.id) {
  throw new Forbidden("Cannot access other employee's data");
}
```

**3. JWT Token Security**
```typescript
// Employee's token payload:
{
  sub: 'emp-123-uuid',           // Their employee ID
  tenantId: 'company-123-uuid',  // Their company
  role: 'EMPLOYEE',               // Their role
  email: 'john@company.com',
  iat: 1704067200,                // Issued at
  exp: 1704067200 + 15mins        // Expires in 15 minutes
}
// After refresh, new token with same claims but new exp time
```

**4. Password Security**
```typescript
// Passwords hashed with bcrypt (cost=12)
const hash = await bcrypt.hash(password, 12);
// Example: $2b$12$R9h7cIPz0gi.URNNGHQ1d.ez6vCYDpqvZYBALVMYXyPmWHI1YjLky
```

**5. HTTPS/TLS Required**
- In production, all traffic encrypted
- Tokens never sent in URL
- Cookies can be httpOnly (secure)

---

## **Complete Employee Workflow**

### **Day 1: Employee is Added**
```
HR Admin:
  1. Go to /dashboard/employees/new
  2. Fill in all details
  3. Click "Save"
  ↓
System:
  - Saves to `employees` table
  - Creates `user` account with role='EMPLOYEE'
  - Sends invite email with password reset link
  - Logs in audit_logs: "Employee John Smith created by admin"
  ↓
Employee:
  - Receives email
  - Clicks link
  - Sets password
  - Can now log in
```

### **Day 2-30: Employee Uses System**
```
Employee:
  1. Logs in at /auth/login
  2. Sees /dashboard (their personal data only)
  3. Goes to /dashboard/my-attendance
     - Clicks "Clock in" at 9:00 AM
     - System records time + geolocation (optional)
  4. Works all day...
  5. Clicks "Clock out" at 5:30 PM
     - System calculates 8.5 hours
  6. Views /dashboard/profile
     - Sees personal details
     - Reviews job info & salary
  7. Views /dashboard/my-payslips
     - Previous month's payslip available
     - Downloads PDF for record
  8. Needs time off
     - Goes to /dashboard/my-attendance
     - Clicks "Request leave"
     - Selects "Annual Leave", Jan 15-17, 2024
     - System auto-calculates: 3 working days (2 weekdays)
     - Manager gets notification
     - Employee sees "Pending" status
  9. Manager approves
     - Employee sees "Approved"
     - System auto-marks Jan 15-17 as "ON_LEAVE"
     - No clock-in/out required those days
```

### **Month-End: Payroll**
```
HR Admin:
  1. Goes to /dashboard/payroll
  2. Clicks "Run May 2024"
  ↓
System:
  - Calculates for all 10 employees:
    - Attendance: days present vs. absent
    - Basic = Monthly salary
    - Allowances = HRA 40%, Transport 10%, Medical $500
    - Gross = Basic + Allowances
    - Tax = 20% if gross > $100k, 10% if > $50k, 5% otherwise
    - PF = Basic × 12%
    - Insurance = $200
    - Net = Gross - Tax - PF - Insurance
  - Creates payroll_items for each employee
  - Status: "PROCESSED"
  ↓
Employee:
  - Goes to /dashboard/my-payslips
  - Sees "May 2024" now available
  - Clicks "Download PDF"
  - Gets formatted payslip with:
    - Earnings breakdown
    - Deductions breakdown
    - Attendance summary
    - Net take-home
```

---

## **Testing Locally**

### **1. Add Test Employee**

```bash
# Start the app
npm run dev  # Both backend and frontend

# Go to: http://localhost:3000/auth/login
# Login as: admin@acme-inc.com / Admin@1234

# Click: /dashboard/employees/new
# Fill in:
  Name: John Smith
  Email: john.smith@test.com
  Phone: +1-555-0123
  DOB: 1990-05-15
  Job Title: Software Engineer
  Department: Engineering
  Hire Date: 2024-01-01
  Salary: $120,000 USD

# Click: Save
```

### **2. Create User Account for Employee**

```bash
# Option A: Email invite (manual for testing)
POST http://localhost:4000/api/auth/invite
Authorization: Bearer <admin_token>
{
  "email": "john.smith@test.com",
  "firstName": "John",
  "lastName": "Smith"
}

# Option B: Direct in database (for quick testing)
# Just sign up at /auth/signup with John's email
# System auto-links to employee record
```

### **3. Employee Logs In**

```bash
# Go to: http://localhost:3000/auth/login
Email: john.smith@test.com
Password: <whatever they set>

# They see:
- /dashboard → personal KPIs
- /dashboard/profile → all their details
- /dashboard/my-attendance → clock in/out + leave
- /dashboard/my-payslips → salary details
```

### **4. Test Clock In/Out**

```bash
# In /dashboard/my-attendance
# Click "Clock in" → timestamp saved
# After 1 minute, click "Clock out" → auto-calculates hours
# Go to /dashboard/profile → see attendance rate updated
```

### **5. Test Leave Request**

```bash
# In /dashboard/my-attendance
# Click "+ Request"
# Select: Annual Leave
# Start: 2024-01-15
# End: 2024-01-17
# Reason: Family emergency
# Click "Submit request"

# Request stored with status: PENDING
# Manager sees notification
# Manager can approve → employee sees "APPROVED"
# Attendance calendar auto-marked as ON_LEAVE
```

### **6. Test Payslips**

```bash
# HR runs payroll: /dashboard/payroll → "Run May 2024"
# System calculates all deductions
# Employee goes to /dashboard/my-payslips
# Clicks "May 2024"
# Clicks "Download PDF"
# Gets formatted payslip in browser
```

---

## **API Endpoints for Employee Operations**

### **Get My Profile**
```
GET /api/employees?search=me
Authorization: Bearer <token>

Response:
{
  "data": {
    "id": "emp-123",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john.smith@company.com",
    "phone": "+1-555-0123",
    "dateOfBirth": "1990-05-15",
    "jobTitle": "Software Engineer",
    "department": { "id": "...", "name": "Engineering" },
    "salary": 120000,
    "currency": "USD",
    "status": "ACTIVE",
    "manager": { "firstName": "Jane", "lastName": "Doe" },
    ...
  }
}
```

### **Clock In**
```
POST /api/attendance/clock-in
Authorization: Bearer <token>
{
  "geolocation": { "latitude": 40.7128, "longitude": -74.0060 }  // optional
}

Response:
{
  "data": {
    "id": "att-456",
    "clockIn": "2024-05-15T09:15:00Z",
    "date": "2024-05-15"
  }
}
```

### **Clock Out**
```
POST /api/attendance/clock-out
Authorization: Bearer <token>

Response:
{
  "data": {
    "clockOut": "2024-05-15T17:45:00Z",
    "totalHours": 8.5
  }
}
```

### **Request Leave**
```
POST /api/attendance/leave
Authorization: Bearer <token>
{
  "leaveTypeId": "lt-789",
  "startDate": "2024-05-20",
  "endDate": "2024-05-22",
  "reason": "Family visit"
}

Response:
{
  "data": {
    "id": "lr-321",
    "status": "PENDING",
    "totalDays": 3,
    "createdAt": "2024-05-15T10:00:00Z"
  }
}
```

### **Get My Payslips**
```
GET /api/payroll?employeeId=<my-id>
Authorization: Bearer <token>

Response:
{
  "data": [
    {
      "id": "pr-001",
      "period": "2024-05",
      "basicSalary": 10000,
      "allowances": { "hra": 4000, "transport": 1000, "medical": 500 },
      "grossSalary": 15500,
      "deductions": { "tax": 1000, "pf": 600, "insurance": 200 },
      "netSalary": 13700,
      "status": "PAID"
    }
  ]
}
```

---

## **Summary**

✅ **Employee Details** → Saved in `employees` table with all fields
✅ **Separate Login** → Each employee has unique email + password
✅ **Privacy** → Row-level security + database + app-level checks
✅ **Attendance Tracking** → Clock in/out timestamps, auto-calculations
✅ **Leave Management** → Request → Approve → Status tracking
✅ **Salary Visibility** → See gross, deductions, net in payslip
✅ **Personal Dashboard** → View only own data, profile, history

All ready to use locally! Just follow the "Testing Locally" section above.
