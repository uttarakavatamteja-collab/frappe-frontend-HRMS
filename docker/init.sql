-- Create admin role that bypasses RLS (for super admin operations)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'hrms_admin') THEN
    CREATE ROLE hrms_admin WITH LOGIN PASSWORD 'hrms_admin_change_me' BYPASSRLS;
  END IF;
END $$;

GRANT ALL PRIVILEGES ON DATABASE hrms TO hrms_admin;
