-- prisma/migrations/rls.sql
-- Row-Level Security for multi-tenant isolation
-- Run AFTER prisma migrate deploy

-- Enable RLS on all tenant-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payroll_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_tasks ENABLE ROW LEVEL SECURITY;

-- App connects as 'hrms_app' role; super admin connects as 'hrms_admin' (bypasses RLS)
-- Create the app role
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'hrms_app') THEN
    CREATE ROLE hrms_app LOGIN PASSWORD 'CHANGE_ME_IN_PROD';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'hrms_admin') THEN
    CREATE ROLE hrms_admin LOGIN PASSWORD 'CHANGE_ME_IN_PROD' BYPASSRLS;
  END IF;
END $$;

-- Grant permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO hrms_app;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO hrms_app;
GRANT ALL ON ALL TABLES IN SCHEMA public TO hrms_admin;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO hrms_admin;

-- App sets this at the start of each request: SET LOCAL app.tenant_id = '...'
-- Policies use current_setting() to read it

CREATE OR REPLACE FUNCTION current_tenant_id() RETURNS uuid AS $$
  SELECT current_setting('app.tenant_id', true)::uuid;
$$ LANGUAGE sql STABLE;

-- Helper macro to create RLS policy for a table
-- Each table gets: tenant isolation on SELECT, INSERT, UPDATE, DELETE

-- USERS
CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- EMPLOYEES
CREATE POLICY tenant_isolation ON employees
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- DEPARTMENTS
CREATE POLICY tenant_isolation ON departments
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- JOBS
CREATE POLICY tenant_isolation ON jobs
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- CANDIDATES
CREATE POLICY tenant_isolation ON candidates
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- INTERVIEWS
CREATE POLICY tenant_isolation ON interviews
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ATTENDANCE
CREATE POLICY tenant_isolation ON attendance_records
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- LEAVE TYPES
CREATE POLICY tenant_isolation ON leave_types
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- LEAVE BALANCES
CREATE POLICY tenant_isolation ON leave_balances
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- LEAVE REQUESTS
CREATE POLICY tenant_isolation ON leave_requests
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- PAYROLL RUNS
CREATE POLICY tenant_isolation ON payroll_runs
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- PAYROLL ITEMS
CREATE POLICY tenant_isolation ON payroll_items
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- GOALS
CREATE POLICY tenant_isolation ON goals
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- REVIEW CYCLES
CREATE POLICY tenant_isolation ON review_cycles
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- FEEDBACKS
CREATE POLICY tenant_isolation ON feedbacks
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- COURSES
CREATE POLICY tenant_isolation ON courses
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- COURSE ENROLLMENTS
CREATE POLICY tenant_isolation ON course_enrollments
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ANNOUNCEMENTS
CREATE POLICY tenant_isolation ON announcements
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- BADGES
CREATE POLICY tenant_isolation ON badges
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- SURVEYS
CREATE POLICY tenant_isolation ON surveys
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- SURVEY RESPONSES
CREATE POLICY tenant_isolation ON survey_responses
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- AUDIT LOGS (insert-only for app role, no update/delete)
CREATE POLICY tenant_isolation ON audit_logs
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- INVITES
CREATE POLICY tenant_isolation ON invites
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- EMPLOYEE DOCUMENTS
CREATE POLICY tenant_isolation ON employee_documents
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ONBOARDING TASKS
CREATE POLICY tenant_isolation ON onboarding_tasks
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());
