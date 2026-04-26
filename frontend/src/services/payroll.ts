import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams, callMethod } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface SalaryComponent {
  name: string;
  salary_component: string;
  type: 'Earning' | 'Deduction';
  [key: string]: any;
}

export interface SalaryStructure {
  name: string;
  is_active: string;
  [key: string]: any;
}

export interface SalaryStructureAssignment {
  name: string;
  employee: string;
  salary_structure: string;
  from_date: string;
  base: number;
  [key: string]: any;
}

export interface PayrollPeriod {
  name: string;
  company: string;
  start_date: string;
  end_date: string;
  [key: string]: any;
}

export interface PayrollEntry {
  name: string;
  payroll_frequency: string;
  company: string;
  start_date: string;
  end_date: string;
  status: string;
  [key: string]: any;
}

export interface SalarySlip {
  name: string;
  employee: string;
  employee_name?: string;
  start_date: string;
  end_date: string;
  net_pay: number;
  status: string;
  [key: string]: any;
}

export interface IncomeTaxSlab {
  name: string;
  company: string;
  currency: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Salary Component
export const getSalaryComponents = (params?: FrappeListParams) => getDocList<SalaryComponent>('Salary Component', params);
export const getSalaryComponent = (id: string) => getDoc<SalaryComponent>('Salary Component', id);
export const createSalaryComponent = (data: Partial<SalaryComponent>) => createDoc<SalaryComponent>('Salary Component', data);
export const updateSalaryComponent = (id: string, data: Partial<SalaryComponent>) => updateDoc<SalaryComponent>('Salary Component', id, data);
export const deleteSalaryComponent = (id: string) => deleteDoc('Salary Component', id);

// Salary Structure
export const getSalaryStructures = (params?: FrappeListParams) => getDocList<SalaryStructure>('Salary Structure', params);
export const getSalaryStructure = (id: string) => getDoc<SalaryStructure>('Salary Structure', id);
export const createSalaryStructure = (data: Partial<SalaryStructure>) => createDoc<SalaryStructure>('Salary Structure', data);
export const updateSalaryStructure = (id: string, data: Partial<SalaryStructure>) => updateDoc<SalaryStructure>('Salary Structure', id, data);
export const deleteSalaryStructure = (id: string) => deleteDoc('Salary Structure', id);

// Salary Structure Assignment
export const getSalaryStructureAssignments = (params?: FrappeListParams) => getDocList<SalaryStructureAssignment>('Salary Structure Assignment', params);
export const getSalaryStructureAssignment = (id: string) => getDoc<SalaryStructureAssignment>('Salary Structure Assignment', id);
export const assignSalaryStructure = (data: Partial<SalaryStructureAssignment>) => createDoc<SalaryStructureAssignment>('Salary Structure Assignment', data);
export const updateSalaryStructureAssignment = (id: string, data: Partial<SalaryStructureAssignment>) => updateDoc<SalaryStructureAssignment>('Salary Structure Assignment', id, data);
export const deleteSalaryStructureAssignment = (id: string) => deleteDoc('Salary Structure Assignment', id);

// Payroll Period
export const getPayrollPeriods = (params?: FrappeListParams) => getDocList<PayrollPeriod>('Payroll Period', params);
export const getPayrollPeriod = (id: string) => getDoc<PayrollPeriod>('Payroll Period', id);
export const createPayrollPeriod = (data: Partial<PayrollPeriod>) => createDoc<PayrollPeriod>('Payroll Period', data);
export const updatePayrollPeriod = (id: string, data: Partial<PayrollPeriod>) => updateDoc<PayrollPeriod>('Payroll Period', id, data);
export const deletePayrollPeriod = (id: string) => deleteDoc('Payroll Period', id);

// Payroll Entry
export const getPayrollEntries = (params?: FrappeListParams) => getDocList<PayrollEntry>('Payroll Entry', params);
export const getPayrollEntry = (id: string) => getDoc<PayrollEntry>('Payroll Entry', id);
export const runPayroll = (data: Partial<PayrollEntry>) => createDoc<PayrollEntry>('Payroll Entry', data); // creation triggers the run
export const updatePayrollEntry = (id: string, data: Partial<PayrollEntry>) => updateDoc<PayrollEntry>('Payroll Entry', id, data);
export const deletePayrollEntry = (id: string) => deleteDoc('Payroll Entry', id);

// Salary Slip
export const getSalarySlips = (params?: FrappeListParams) => getDocList<SalarySlip>('Salary Slip', params);
export const getSalarySlip = (id: string) => getDoc<SalarySlip>('Salary Slip', id);
export const getSalarySlipByEmployee = (employeeId: string, params?: FrappeListParams) => 
  getDocList<SalarySlip>('Salary Slip', { filters: [['employee', '=', employeeId]], ...params });

// Income Tax Slab
export const getIncomeTaxSlabs = (params?: FrappeListParams) => getDocList<IncomeTaxSlab>('Income Tax Slab', params);
export const getIncomeTaxSlab = (id: string) => getDoc<IncomeTaxSlab>('Income Tax Slab', id);
export const createIncomeTaxSlab = (data: Partial<IncomeTaxSlab>) => createDoc<IncomeTaxSlab>('Income Tax Slab', data);
export const updateIncomeTaxSlab = (id: string, data: Partial<IncomeTaxSlab>) => updateDoc<IncomeTaxSlab>('Income Tax Slab', id, data);
export const deleteIncomeTaxSlab = (id: string) => deleteDoc('Income Tax Slab', id);
