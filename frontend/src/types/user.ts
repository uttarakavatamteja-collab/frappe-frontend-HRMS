/**
 * User Management Types
 * ──────────────────────
 * TypeScript interfaces for user management in Frappe HRMS.
 */

// ──────────────────────────────────────────────
// FRAPPE API RESPONSE TYPES
// ──────────────────────────────────────────────

export interface FrappeListResponse<T> {
  data: T[];
  meta?: {
    page_length: number;
    total_count: number;
    [key: string]: any;
  };
}

export interface FrappeDocResponse<T> {
  data: T;
}

// ──────────────────────────────────────────────
// USER TYPES
// ──────────────────────────────────────────────

export interface User {
  name: string; // Usually the email or username
  email: string;
  first_name: string;
  last_name: string;
  username: string;
  role_profile_name?: string;
  enabled: number; // 1 = enabled, 0 = disabled
  user_type: string; // 'System User', 'Website User', etc.
  creation: string;
  modified: string;
  owner: string;
  // Additional Frappe fields
  [key: string]: any;
}

// ──────────────────────────────────────────────
// EMPLOYEE TYPES
// ──────────────────────────────────────────────

export interface Employee {
  name: string; // Employee ID (document name)
  employee_name: string; // Full display name
  first_name: string;
  last_name: string;
  company_email?: string;
  personal_email?: string;
  department?: string;
  designation?: string;
  status: string; // 'Active', 'Inactive', 'Left', etc.
  user_id?: string; // Linked user ID (email/username)
  // Additional Frappe fields
  [key: string]: any;
}

// ──────────────────────────────────────────────
// API PAYLOAD TYPES
// ──────────────────────────────────────────────

export interface CreateUserPayload {
  email: string;
  first_name: string;
  last_name: string;
  username: string;
  role_profile_name?: string; // 'Employee' or 'HR User'
  send_welcome_email?: number; // 1 = send email, 0 = don't send
}

export interface UpdateEmployeePayload {
  user_id: string;
}

// ──────────────────────────────────────────────
// COMPONENT PROP TYPES
// ──────────────────────────────────────────────

export interface EmployeeWithLoginStatus extends Employee {
  hasLinkedUser: boolean;
}

export interface CreateLoginFormProps {
  employee: Employee;
  onSuccess: () => void;
  onCancel: () => void;
}

export interface EmployeeLoginManagerProps {
  // Add any props if needed
}

// ──────────────────────────────────────────────
// ERROR TYPES
// ──────────────────────────────────────────────

export class FrappeApiError extends Error {
  public status: number;
  public frappeMessage: string;

  constructor(status: number, message: string) {
    super(`Frappe API Error (${status}): ${message}`);
    this.status = status;
    this.frappeMessage = message;
    this.name = 'FrappeApiError';
  }
}

// ──────────────────────────────────────────────
// UTILITY TYPES
// ──────────────────────────────────────────────

export type UserRole = 'Administrator' | 'HR Manager' | 'Employee' | 'HR User';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
  isAdmin: boolean;
  isHR: boolean;
}

// ──────────────────────────────────────────────
// EXPORT DEFAULT
// ──────────────────────────────────────────────

// Types are exported above - no default export needed
