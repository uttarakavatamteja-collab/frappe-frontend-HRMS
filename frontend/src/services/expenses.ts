import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface ExpenseClaimType {
  name: string;
  expense_type: string;
  [key: string]: any;
}

export interface ExpenseClaim {
  name: string;
  employee: string;
  employee_name?: string;
  company: string;
  status: string;
  total_claimed_amount: number;
  total_sanctioned_amount: number;
  posting_date: string;
  [key: string]: any;
}

export interface EmployeeAdvance {
  name: string;
  employee: string;
  advance_amount: number;
  purpose: string;
  status: string;
  [key: string]: any;
}

export interface TravelRequest {
  name: string;
  employee: string;
  purpose_of_travel: string;
  status: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Expense Claim Type
export const getExpenseClaimTypes = (params?: FrappeListParams) => getDocList<ExpenseClaimType>('Expense Claim Type', params);
export const getExpenseClaimType = (id: string) => getDoc<ExpenseClaimType>('Expense Claim Type', id);
export const createExpenseClaimType = (data: Partial<ExpenseClaimType>) => createDoc<ExpenseClaimType>('Expense Claim Type', data);
export const updateExpenseClaimType = (id: string, data: Partial<ExpenseClaimType>) => updateDoc<ExpenseClaimType>('Expense Claim Type', id, data);
export const deleteExpenseClaimType = (id: string) => deleteDoc('Expense Claim Type', id);

// Expense Claim
export const getExpenseClaims = (params?: FrappeListParams) => getDocList<ExpenseClaim>('Expense Claim', params);
export const getExpenseClaim = (id: string) => getDoc<ExpenseClaim>('Expense Claim', id);
export const createExpenseClaim = (data: Partial<ExpenseClaim>) => createDoc<ExpenseClaim>('Expense Claim', data);
export const updateExpenseClaim = (id: string, data: Partial<ExpenseClaim>) => updateDoc<ExpenseClaim>('Expense Claim', id, data);
export const approveExpenseClaim = (id: string) => updateDoc<ExpenseClaim>('Expense Claim', id, { status: 'Approved', approval_status: 'Approved' });
export const rejectExpenseClaim = (id: string) => updateDoc<ExpenseClaim>('Expense Claim', id, { status: 'Rejected', approval_status: 'Rejected' });
export const deleteExpenseClaim = (id: string) => deleteDoc('Expense Claim', id);

// Employee Advance
export const getEmployeeAdvances = (params?: FrappeListParams) => getDocList<EmployeeAdvance>('Employee Advance', params);
export const getEmployeeAdvance = (id: string) => getDoc<EmployeeAdvance>('Employee Advance', id);
export const createEmployeeAdvance = (data: Partial<EmployeeAdvance>) => createDoc<EmployeeAdvance>('Employee Advance', data);
export const updateEmployeeAdvance = (id: string, data: Partial<EmployeeAdvance>) => updateDoc<EmployeeAdvance>('Employee Advance', id, data);
export const deleteEmployeeAdvance = (id: string) => deleteDoc('Employee Advance', id);

// Travel Request
export const getTravelRequests = (params?: FrappeListParams) => getDocList<TravelRequest>('Travel Request', params);
export const getTravelRequest = (id: string) => getDoc<TravelRequest>('Travel Request', id);
export const createTravelRequest = (data: Partial<TravelRequest>) => createDoc<TravelRequest>('Travel Request', data);
export const updateTravelRequest = (id: string, data: Partial<TravelRequest>) => updateDoc<TravelRequest>('Travel Request', id, data);
export const deleteTravelRequest = (id: string) => deleteDoc('Travel Request', id);
