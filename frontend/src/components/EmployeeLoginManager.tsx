/**
 * Employee Login Manager Component
 * ─────────────────────────────────
 * Admin panel for managing employee login accounts in Frappe HRMS.
 * Displays employee list with login management actions.
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { getEmployees, hasAdminAccess } from '@/services/userService';
import type { EmployeeWithLoginStatus, Employee } from '@/types/user';
import { CreateLoginForm } from './CreateLoginForm';
import { DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { toaster } from '@/components/ui/toaster';

// ──────────────────────────────────────────────
// COMPONENT
// ──────────────────────────────────────────────

export const EmployeeLoginManager: React.FC = () => {
  // ──────────────────────────────────────────────
  // STATE
  // ──────────────────────────────────────────────

  const [employees, setEmployees] = useState<EmployeeWithLoginStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const pageSize = 20;

  // ──────────────────────────────────────────────
  // EFFECTS
  // ──────────────────────────────────────────────

  useEffect(() => {
    // Check admin access
    if (!hasAdminAccess()) {
      setError('Access denied. Administrator or HR Manager role required.');
      setLoading(false);
      return;
    }

    loadEmployees();
  }, [currentPage, searchTerm]);

  // ──────────────────────────────────────────────
  // API CALLS
  // ──────────────────────────────────────────────

  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Build filters for search
      const filters: any[] = [];
      if (searchTerm.trim()) {
        filters.push(['employee_name', 'like', `%${searchTerm}%`]);
      }

      const data = await getEmployees(filters, undefined, pageSize, (currentPage - 1) * pageSize);

      // Add computed hasLinkedUser field
      const employeesWithStatus: EmployeeWithLoginStatus[] = data.map(emp => ({
        ...emp,
        hasLinkedUser: !!(emp.user_id && emp.user_id.trim()),
      }));

      setEmployees(employeesWithStatus);
      setTotalCount(data.length); // Note: In real Frappe, you'd get total_count from meta
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load employees';
      setError(errorMessage);
      toaster.error('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  // ──────────────────────────────────────────────
  // EVENT HANDLERS
  // ──────────────────────────────────────────────

  const handleCreateLogin = (employee: Employee) => {
    setSelectedEmployee(employee);
    setShowCreateForm(true);
  };

  const handleResetPassword = async (employee: EmployeeWithLoginStatus) => {
    if (!employee.user_id) return;

    try {
      // Import resetPassword here to avoid circular imports
      const { resetPassword } = await import('@/services/userService');
      await resetPassword(employee.user_id);
      toaster.success('Success', 'Password reset email sent to employee');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reset password';
      toaster.error('Error', errorMessage);
    }
  };

  const handleDisableLogin = async (employee: EmployeeWithLoginStatus) => {
    if (!employee.user_id) return;

    if (!confirm(`Are you sure you want to disable the login for ${employee.employee_name}?`)) {
      return;
    }

    try {
      // Import disableUser here to avoid circular imports
      const { disableUser } = await import('@/services/userService');
      await disableUser(employee.user_id);
      toaster.success('Success', 'User account disabled');
      // Refresh the list
      loadEmployees();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to disable user';
      toaster.error('Error', errorMessage);
    }
  };

  const handleCreateFormSuccess = () => {
    setShowCreateForm(false);
    setSelectedEmployee(null);
    // Refresh the list
    loadEmployees();
  };

  const handleCreateFormCancel = () => {
    setShowCreateForm(false);
    setSelectedEmployee(null);
  };

  // ──────────────────────────────────────────────
  // TABLE COLUMNS
  // ──────────────────────────────────────────────

  const columns = [
    {
      key: 'name',
      header: 'Employee ID',
      render: (employee: EmployeeWithLoginStatus) => (
        <span className="font-mono text-sm">{employee.name}</span>
      ),
    },
    {
      key: 'employee_name',
      header: 'Full Name',
      render: (employee: EmployeeWithLoginStatus) => (
        <span className="font-medium">{employee.employee_name}</span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (employee: EmployeeWithLoginStatus) => (
        <span>{employee.department || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (employee: EmployeeWithLoginStatus) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            employee.status === 'Active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
          }`}
        >
          {employee.status}
        </span>
      ),
    },
    {
      key: 'hasLinkedUser',
      header: 'Linked User',
      render: (employee: EmployeeWithLoginStatus) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            employee.hasLinkedUser
              ? 'bg-blue-100 text-blue-800'
              : 'bg-red-100 text-red-800'
          }`}
        >
          {employee.hasLinkedUser ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (employee: EmployeeWithLoginStatus) => (
        <div className="flex space-x-2">
          {!employee.hasLinkedUser ? (
            <button
              onClick={() => handleCreateLogin(employee)}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              Create Login
            </button>
          ) : (
            <>
              <button
                onClick={() => handleResetPassword(employee)}
                className="px-3 py-1 bg-yellow-600 text-white text-sm rounded hover:bg-yellow-700 transition-colors"
              >
                Reset Password
              </button>
              <button
                onClick={() => handleDisableLogin(employee)}
                className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
              >
                Disable Login
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  // ──────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────

  if (error && !loading) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Error Loading Employees</h3>
          <p className="text-red-600 mt-1">{error}</p>
          <button
            onClick={loadEmployees}
            className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Manage Employee Logins</h1>
        <p className="text-gray-600 mt-1">
          Create and manage login accounts for employees. Only administrators and HR managers can access this page.
        </p>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search employees by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Table */}
      <DataTable
        data={employees}
        columns={columns}
        isLoading={loading}
      />

      {/* Create Login Modal */}
      <Modal
        isOpen={showCreateForm}
        onClose={handleCreateFormCancel}
        title="Create Employee Login"
      >
        {selectedEmployee && (
          <CreateLoginForm
            employee={selectedEmployee}
            onSuccess={handleCreateFormSuccess}
            onCancel={handleCreateFormCancel}
          />
        )}
      </Modal>
    </div>
  );
};

export default EmployeeLoginManager;
