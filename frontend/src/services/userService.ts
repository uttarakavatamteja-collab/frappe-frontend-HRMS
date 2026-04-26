/**
 * User Management Service for Frappe HRMS
 * ──────────────────────────────────────
 * Handles user account creation, linking to employees, and management operations
 * using Frappe's REST API with cookie-based authentication.
 */

import { api } from '@/services/api'; // Axios instance with withCredentials: true
import type {
  User,
  Employee,
  CreateUserPayload,
  UpdateEmployeePayload,
  FrappeListResponse,
  FrappeDocResponse,
} from '@/types/user';
import { FrappeApiError } from '@/types/user';

// ──────────────────────────────────────────────
// ERROR HANDLING
// ──────────────────────────────────────────────

/**
 * Handle Frappe API errors consistently
 */
function handleFrappeError(error: any): never {
  if (error.response) {
    const status = error.response.status;
    const data = error.response.data;

    // Frappe returns errors in various formats
    let message = 'Unknown error occurred';
    if (data?.message) {
      message = data.message;
    } else if (data?.exc) {
      message = data.exc;
    } else if (data?._server_messages) {
      try {
        const messages = JSON.parse(data._server_messages);
        message = messages.map((msg: string) => JSON.parse(msg).message).join('; ');
      } catch {
        message = 'Server error';
      }
    }

    throw new FrappeApiError(status, message);
  }

  throw new FrappeApiError(500, error.message || 'Network error');
}

// ──────────────────────────────────────────────
// API FUNCTIONS
// ──────────────────────────────────────────────

/**
 * Create a new user account in Frappe
 * @param payload - User creation data
 * @returns Created user document
 * @throws FrappeApiError
 *
 * @example
 * ```
 * const user = await createUser({
 *   email: 'john.doe@company.com',
 *   first_name: 'John',
 *   last_name: 'Doe',
 *   username: 'john.doe',
 *   role_profile_name: 'Employee',
 *   send_welcome_email: 1,
 * });
 * ```
 */
export async function createUser(payload: CreateUserPayload): Promise<User> {
  try {
    const response = await api.post<FrappeDocResponse<User>>('/api/resource/User', {
      data: payload,
    });

    return response.data.data;
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Update an employee's user_id field to link them to a user account
 * @param employeeId - Employee document name/ID
 * @param userId - User document name/ID to link
 * @throws FrappeApiError
 *
 * @example
 * ```
 * await updateEmployeeUserLink('EMP-001', 'john.doe@company.com');
 * ```
 */
export async function updateEmployeeUserLink(employeeId: string, userId: string): Promise<void> {
  try {
    await api.put<FrappeDocResponse<Employee>>(`/api/resource/Employee/${employeeId}`, {
      data: {
        user_id: userId,
      },
    });
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Disable a user account (set enabled=0)
 * @param userId - User document name/ID
 * @throws FrappeApiError
 *
 * @example
 * ```
 * await disableUser('john.doe@company.com');
 * ```
 */
export async function disableUser(userId: string): Promise<void> {
  try {
    await api.put<FrappeDocResponse<User>>(`/api/resource/User/${userId}`, {
      data: {
        enabled: 0,
      },
    });
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Reset a user's password
 * Uses Frappe's built-in reset password method
 * @param userId - User document name/ID (email)
 * @param newPassword - Optional new password (if not provided, Frappe generates and emails)
 * @throws FrappeApiError
 *
 * @example
 * ```
 * // Reset and let Frappe email new password
 * await resetPassword('john.doe@company.com');
 *
 * // Set specific password
 * await resetPassword('john.doe@company.com', 'NewPass123!');
 * ```
 */
export async function resetPassword(userId: string, newPassword?: string): Promise<void> {
  try {
    const payload: any = {
      user: userId,
    };

    if (newPassword) {
      payload.new_password = newPassword;
    }

    await api.post('/api/method/frappe.core.doctype.user.user.reset_password', payload);
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Fetch list of employees with optional filters
 * @param filters - Array of filter conditions [['field', 'operator', 'value'], ...]
 * @param fields - Array of fields to return (default: basic employee fields)
 * @param limit - Number of records to return (default: 20)
 * @param start - Starting offset (default: 0)
 * @returns List of employees
 * @throws FrappeApiError
 *
 * @example
 * ```
 * // Get all active employees
 * const employees = await getEmployees([['status', '=', 'Active']]);
 *
 * // Get employees with user_id field
 * const employees = await getEmployees([], ['name', 'employee_name', 'user_id', 'status']);
 * ```
 */
export async function getEmployees(
  filters: any[] = [],
  fields: string[] = ['name', 'employee_name', 'first_name', 'last_name', 'company_email', 'department', 'status', 'user_id'],
  limit: number = 20,
  start: number = 0
): Promise<Employee[]> {
  try {
    const response = await api.get<FrappeListResponse<Employee>>('/api/resource/Employee', {
      params: {
        filters: JSON.stringify(filters),
        fields: JSON.stringify(fields),
        limit,
        start,
      },
    });

    return response.data.data;
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Get a single employee by ID
 * @param employeeId - Employee document name/ID
 * @param fields - Fields to return
 * @returns Employee document
 * @throws FrappeApiError
 */
export async function getEmployee(
  employeeId: string,
  fields: string[] = ['name', 'employee_name', 'first_name', 'last_name', 'company_email', 'department', 'status', 'user_id']
): Promise<Employee> {
  try {
    const response = await api.get<FrappeDocResponse<Employee>>(`/api/resource/Employee/${employeeId}`, {
      params: {
        fields: JSON.stringify(fields),
      },
    });

    return response.data.data;
  } catch (error) {
    handleFrappeError(error);
  }
}

/**
 * Check if current user has admin/HR manager role
 * Uses the AuthContext assumption
 * @returns True if user has required role
 */
export function hasAdminAccess(): boolean {
  // This would use the AuthContext - assuming it's available
  // For now, return true (implement based on your AuthContext)
  return true; // Replace with actual role check
}

// ──────────────────────────────────────────────
// UTILITY FUNCTIONS
// ──────────────────────────────────────────────

/**
 * Generate a suggested username from employee data
 * @param employee - Employee object
 * @returns Suggested username
 */
export function generateUsername(employee: Employee): string {
  const firstName = employee.first_name?.toLowerCase().replace(/[^a-z]/g, '') || '';
  const lastName = employee.last_name?.toLowerCase().replace(/[^a-z]/g, '') || '';
  const employeeId = employee.name?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';

  // Try first.last, fallback to employee ID
  if (firstName && lastName) {
    return `${firstName}.${lastName}`;
  }
  return employeeId || 'user';
}

/**
 * Validate user creation payload
 * @param payload - Payload to validate
 * @throws Error if invalid
 */
export function validateCreateUserPayload(payload: CreateUserPayload): void {
  if (!payload.email || !payload.email.includes('@')) {
    throw new Error('Valid email is required');
  }
  if (!payload.first_name?.trim()) {
    throw new Error('First name is required');
  }
  if (!payload.last_name?.trim()) {
    throw new Error('Last name is required');
  }
  if (!payload.username?.trim()) {
    throw new Error('Username is required');
  }
}

// ──────────────────────────────────────────────
// EXPORT DEFAULT
// ──────────────────────────────────────────────

export default {
  createUser,
  updateEmployeeUserLink,
  disableUser,
  resetPassword,
  getEmployees,
  getEmployee,
  hasAdminAccess,
  generateUsername,
  validateCreateUserPayload,
};
