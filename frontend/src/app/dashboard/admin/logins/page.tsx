'use client';

/**
 * Login Management Page
 * ──────────────────────
 * Route: /dashboard/admin/logins
 * Accessible only to Administrator or HR Manager roles.
 */

import React from 'react';
import { useRequireAuth } from '@/hooks/useAuth';
import EmployeeLoginManager from '@/components/EmployeeLoginManager';

export default function LoginManagementPage() {
  // Enforce access control
  const { isLoading } = useRequireAuth(['SUPER_ADMIN', 'HR_MANAGER']);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-7xl animate-in fade-in duration-500">
      <EmployeeLoginManager />
    </div>
  );
}
