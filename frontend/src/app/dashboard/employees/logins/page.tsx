/**
 * Manage Employee Logins Page
 * ────────────────────────────
 * Admin page for managing employee login accounts in Frappe HRMS.
 * Accessible only to users with Administrator or HR Manager roles.
 */

'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { EmployeeLoginManager } from '@/components/EmployeeLoginManager';

// ──────────────────────────────────────────────
// COMPONENT
// ──────────────────────────────────────────────

export default function ManageEmployeeLoginsPage() {
  const { user, isLoading } = useAuth();

  // ──────────────────────────────────────────────
  // AUTHORIZATION CHECK
  // ──────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Please log in to access this page.</p>
        </div>
      </div>
    );
  }

  // Check for admin/HR manager roles
  const allowedRoles = ['COMPANY_ADMIN', 'HR_MANAGER'];
  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">
            You need Administrator or HR Manager privileges to access this page.
          </p>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────

  return <EmployeeLoginManager />;
}
