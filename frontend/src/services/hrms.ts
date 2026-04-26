/**
 * HRMS Service Module
 * ───────────────────
 * High-level wrappers around common ERPNext HRMS DocTypes.
 * All functions delegate to the generic CRUD helpers in `./api.ts`.
 *
 * Usage in a React component:
 *   import { getAllEmployees, createLeaveApplication } from '@/services/hrms';
 */

export * from './organization';
export * from './employee';
export * from './lifecycle';
export * from './leave';
export * from './attendance';
export * from './recruitment';
export * from './performance';
export * from './expenses';
export * from './payroll';
export * from './training';
export * from './fleet';

import { callMethod } from './api';

// ═══════════════════════════════════════════════════════════════════════════
//  Analytics & Reports (Stubs for standard ERPNext Reports)
// ═══════════════════════════════════════════════════════════════════════════

export const getHeadcountReport = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Employee Information', filters });
};

export const getAttendanceTrends = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Monthly Attendance Sheet', filters });
};

export const getLeaveBalanceReport = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Employee Leave Balance', filters });
};

export const getPayrollSummary = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Salary Register', filters });
};

export const getHiringAnalytics = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Job Applicant Summary', filters });
};

export const getAttritionReport = async (filters: any) => {
  return callMethod('frappe.desk.query_report.run', { report_name: 'Employee Exits', filters });
};

// Also export the generic getDocList from api.ts if needed for unmapped DocTypes
export { getDocList, getDoc, createDoc, updateDoc, deleteDoc } from './api';
