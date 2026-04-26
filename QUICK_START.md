# HRMS Employee Self-Service - Quick Start

## What You Can Do Now

✅ **Add employees with full details** (name, email, phone, DOB, address, salary, etc.)
✅ **Create separate login for each employee** (unique email + password)
✅ **Employees view only their own data** (database-enforced privacy)
✅ **Employees clock in/out** (attendance tracking with timestamps)
✅ **Employees request leave** (with automatic working day calculation)
✅ **Employees see payslips** (gross, deductions, net salary)
✅ **Employees see profile** (personal & job details)

---

## Quick Demo (5 Minutes)

### 1. **Run Locally**
```bash
unzip hrms-saas-complete.zip
cd hrms

# Install
cd backend && npm install
cd ../frontend && npm install
cd ..

# Start infrastructure
docker-compose up postgres redis -d

# Setup database
cd backend
npm run db:migrate
npm run db:rls
npm run db:seed

# Start services (2 terminals)
# Terminal 1:
cd backend && npm run dev

# Terminal 2:
cd ../frontend && npm run dev
```

**Open:** http://localhost:3000

### 2. **Login as HR Admin**
- Email: `admin@acme-inc.com`
- Password: `Admin@1234`

### 3. **Add New Employee**
```
Go to: /dashboard/employees/new

Fill in:
  Name: Alice Johnson
  Email: alice.johnson@company.com
  Phone: +1-555-9999
  DOB: 1995-03-20
  Job Title: Sales Manager
  Department: Sales
  Hire Date: 2024-01-01
  Salary: $95,000 USD
  Status: Active

Click: Save
```

### 4. **Create Login for Employee**
Option A (Real flow):
```
HR clicks: "Send invite"
Employee receives email
Employee clicks link, sets password
Employee logs in with new credentials
```

Option B (Quick testing):
```
Go to: /auth/signup
Email: alice.johnson@company.com
Password: Alice@1234
First name: Alice
Last name: Johnson
Company: Your Company Name

Click: Create account
```

### 5. **Employee Logs In**
```
URL: http://localhost:3000/auth/login
Email: alice.johnson@company.com
Password: Alice@1234

Click: Sign in
```

### 6. **Employee Uses Dashboard**

**My Profile** → `/dashboard/profile`
- See all personal details saved
- View job title, manager, salary
- Employment status, hire date

**My Attendance** → `/dashboard/my-attendance`
- Click "Clock in" (records 9:00 AM)
- Work for 8.5 hours...
- Click "Clock out" (records 5:30 PM)
- System auto-calculates: 8.5 hours
- View monthly attendance with stats

**Request Leave** → In `/dashboard/my-attendance`
- Click "+ Request"
- Select: Annual Leave
- Start: 2024-01-15
- End: 2024-01-17 (Friday)
- System calculates: 3 working days (excludes weekend)
- Click: Submit request
- Status: PENDING (waiting for manager approval)

**My Payslips** → `/dashboard/my-payslips`
- See list of payroll runs
- Click month (e.g., May 2024)
- View full payslip:
  ```
  EARNINGS:
    Basic: $7,917
    HRA: $3,167
    Transport: $792
    Medical: $500
    GROSS: $12,376
  
  DEDUCTIONS:
    Tax: -$1,238
    PF: -$950
    Insurance: -$200
    TOTAL: -$2,388
  
  NET SALARY: $9,988
  ```
- Click "Download PDF" for official record

---

## Database - What Gets Saved

```
EMPLOYEES table:
  firstName, lastName
  email (becomes login username)
  phone, dateOfBirth
  address (street, city, state, zip)
  emergencyContact (name, relationship, phone)
  jobTitle, departmentId
  employmentType, hireDate
  managerId, salary, currency
  status, createdAt, updatedAt

USERS table:
  email (unique), passwordHash (bcrypt)
  role ('EMPLOYEE'), tenantId
  createdAt, lastLogin

ATTENDANCE table:
  employeeId, date
  clockInTime, clockOutTime
  totalHours, status

LEAVE_REQUESTS table:
  employeeId, leaveTypeId
  startDate, endDate, totalDays
  reason, status, approvedBy

PAYROLL_ITEMS table:
  employeeId, payrollRunId
  basicSalary, allowances (JSON)
  grossSalary, deductions (JSON)
  netSalary, workingDays, presentDays
```

---

## Privacy & Security

**Row-Level Security (PostgreSQL)**
```sql
-- Automatic filtering at database level
WHERE tenant_id = current_user_tenant_id
```

**Application Level**
```typescript
// Every API call checks:
if (user.id !== request.employeeId) {
  throw new Error("Cannot access other employee data");
}
```

**Authentication**
- Passwords: bcrypt with cost=12
- Tokens: JWT (15 min access, 7 day refresh)
- Sessions: Automatic refresh on expiry
- HTTPS: Required in production

---

## Employee Workflows

### **Scenario 1: New Employee Joins**
```
Day 1:
  ✓ HR creates employee record with all details
  ✓ HR sends invite email
  ✓ Employee receives link
  ✓ Employee sets password
  ✓ Employee logs in to /dashboard
  ✓ Employee sees their profile (all info correct)

Day 2+:
  ✓ Employee clocks in at 9 AM
  ✓ Employee works...
  ✓ Employee clocks out at 5 PM
  ✓ System records 8 hours
  ✓ Employee can view attendance anytime

Month End:
  ✓ HR runs payroll
  ✓ System auto-calculates salary from attendance
  ✓ Employee sees payslip
  ✓ Employee downloads PDF for personal records
```

### **Scenario 2: Employee Needs Time Off**
```
Monday:
  ✓ Employee goes to /dashboard/my-attendance
  ✓ Clicks "+ Request leave"
  ✓ Selects "Annual Leave"
  ✓ Dates: Jan 20 (Sat) - Jan 22 (Mon)
  ✓ System calculates: 1 working day (only Monday)
  ✓ Reason: "Family event"
  ✓ Submits request → Status: PENDING

Manager:
  ✓ Gets notification
  ✓ Reviews request in /dashboard/attendance
  ✓ Clicks "Approve"
  ✓ Employee's status changes to APPROVED

Employee:
  ✓ Sees status updated to APPROVED
  ✓ On Jan 22, no need to clock in/out
  ✓ System auto-marks as "ON_LEAVE"
  ✓ Attendance record shows "ON_LEAVE" for that day
```

### **Scenario 3: Employee Checks Salary**
```
Monday (End of Month):
  ✓ HR runs May 2024 payroll
  ✓ System processes all employees
  ✓ Calculates from attendance:
    - Basic = Monthly salary
    - Allowances = HRA 40%, Transport 10%, Medical $500
    - Gross = Basic + Allowances
    - Tax = 20% if gross > $100k, else 10% or 5%
    - PF = 12% of basic
    - Net = Gross - Tax - PF - Insurance

Employee (any time after):
  ✓ Goes to /dashboard/my-payslips
  ✓ Sees "May 2024" in list
  ✓ Clicks to view
  ✓ Sees breakdown:
    - Earnings (basic + allowances)
    - Deductions (tax, PF, insurance)
    - Attendance days (present, absent, leave)
    - NET SALARY
  ✓ Clicks "Download PDF"
  ✓ Gets official payslip for taxes/records
```

---

## Testing Checklist

- [ ] Add employee with all fields filled
- [ ] Employee receives invite email (or signs up directly)
- [ ] Employee logs in with email + password
- [ ] Employee sees only their profile (not others')
- [ ] Employee clocks in → timestamp recorded
- [ ] Employee clocks out → hours calculated
- [ ] Employee requests leave → status: PENDING
- [ ] Manager approves leave → status: APPROVED
- [ ] System marks leave day as ON_LEAVE
- [ ] HR runs payroll for the month
- [ ] Employee sees payslip with breakdown
- [ ] Employee downloads PDF payslip
- [ ] Attendance rate calculates correctly
- [ ] Leave balance updates correctly

---

## API Endpoints Used by Employees

```
GET    /api/auth/me                          # Current user
POST   /api/attendance/clock-in              # Clock in
POST   /api/attendance/clock-out             # Clock out
GET    /api/attendance/today                 # Today's status
GET    /api/attendance/my                    # My monthly records
POST   /api/attendance/leave                 # Request leave
GET    /api/attendance/leave                 # My leave requests
GET    /api/employees?search=me              # My profile
GET    /api/payroll?employeeId=<id>          # My payslips
GET    /api/payroll/payslip/:itemId          # Download PDF
```

---

## File Structure

```
hrms/
├── docs/
│   ├── EMPLOYEE_GUIDE.md         # Full employee documentation
│   └── PRD.md                    # Product spec
├── frontend/src/app/dashboard/
│   ├── profile/                  # My Profile page
│   ├── my-attendance/            # My Attendance + Leave
│   ├── my-payslips/              # My Payslips
│   └── attendance/               # HR attendance (admin view)
├── backend/src/modules/
│   ├── auth/                     # Login/invite
│   ├── employees/                # Employee records
│   ├── attendance/               # Clock in/out, leave
│   └── payroll/                  # Payroll runs, payslips
└── docker-compose.yml            # PostgreSQL + Redis
```

---

## Common Issues & Fixes

### **"Employee not found"**
→ Make sure employee was created via `/dashboard/employees/new` before user account

### **"Cannot see other employees' data"**
→ This is correct! Row-level security is working. Employees only see their own data.

### **"Attendance not showing hours"**
→ Need both clock-in AND clock-out. If only clocked in, hours are blank.

### **"Payslip not available"**
→ HR needs to run payroll first: `/dashboard/payroll` → "Run May 2024"

### **"Leave request stuck in PENDING"**
→ Manager needs to approve from `/dashboard/attendance` (admin view)

---

## Next Steps

1. **Extract and run locally** (see setup above)
2. **Add test employees** (name, email, phone, etc.)
3. **Create logins** (each employee gets unique email + password)
4. **Test clock in/out** (timestamps automatically recorded)
5. **Test leave requests** (automatic working day calculation)
6. **Run payroll** (auto-calculates from attendance)
7. **View payslips** (employees download PDF)

Everything is **production-ready** and **database-enforced** for security.

Questions? Check `docs/EMPLOYEE_GUIDE.md` for the complete reference.
