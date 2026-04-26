import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface Department {
  name: string;
  department_name?: string;
  company?: string;
  parent_department?: string;
  is_group?: 0 | 1;
  [key: string]: any;
}

export interface Branch {
  name: string;
  branch?: string;
  company?: string;
  [key: string]: any;
}

export interface Designation {
  name: string;
  designation_name?: string;
  description?: string;
  [key: string]: any;
}

export interface EmploymentType {
  name: string;
  employment_type_name?: string;
  [key: string]: any;
}

export interface EmployeeGrade {
  name: string;
  grade_name?: string;
  [key: string]: any;
}

export interface EmployeeGroup {
  name: string;
  employee_group_name?: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Department
export const getDepartments = (params?: FrappeListParams) => getDocList<Department>('Department', { limit_page_length: 0, order_by: 'name asc', ...params });
export const getDepartment = (id: string) => getDoc<Department>('Department', id);
export const createDepartment = (data: Partial<Department>) => createDoc<Department>('Department', data);
export const updateDepartment = (id: string, data: Partial<Department>) => updateDoc<Department>('Department', id, data);
export const deleteDepartment = (id: string) => deleteDoc('Department', id);

// Branch
export const getBranches = (params?: FrappeListParams) => getDocList<Branch>('Branch', { limit_page_length: 0, order_by: 'name asc', ...params });
export const getBranch = (id: string) => getDoc<Branch>('Branch', id);
export const createBranch = (data: Partial<Branch>) => createDoc<Branch>('Branch', data);
export const updateBranch = (id: string, data: Partial<Branch>) => updateDoc<Branch>('Branch', id, data);
export const deleteBranch = (id: string) => deleteDoc('Branch', id);

// Designation
export const getDesignations = (params?: FrappeListParams) => getDocList<Designation>('Designation', { limit_page_length: 0, order_by: 'name asc', ...params });
export const getDesignation = (id: string) => getDoc<Designation>('Designation', id);
export const createDesignation = (data: Partial<Designation>) => createDoc<Designation>('Designation', data);
export const updateDesignation = (id: string, data: Partial<Designation>) => updateDoc<Designation>('Designation', id, data);
export const deleteDesignation = (id: string) => deleteDoc('Designation', id);

// Employment Type
export const getEmploymentTypes = (params?: FrappeListParams) => getDocList<EmploymentType>('Employment Type', { limit_page_length: 0, ...params });
export const getEmploymentType = (id: string) => getDoc<EmploymentType>('Employment Type', id);
export const createEmploymentType = (data: Partial<EmploymentType>) => createDoc<EmploymentType>('Employment Type', data);
export const updateEmploymentType = (id: string, data: Partial<EmploymentType>) => updateDoc<EmploymentType>('Employment Type', id, data);
export const deleteEmploymentType = (id: string) => deleteDoc('Employment Type', id);

// Employee Grade
export const getEmployeeGrades = (params?: FrappeListParams) => getDocList<EmployeeGrade>('Employee Grade', { limit_page_length: 0, ...params });
export const getEmployeeGrade = (id: string) => getDoc<EmployeeGrade>('Employee Grade', id);
export const createEmployeeGrade = (data: Partial<EmployeeGrade>) => createDoc<EmployeeGrade>('Employee Grade', data);
export const updateEmployeeGrade = (id: string, data: Partial<EmployeeGrade>) => updateDoc<EmployeeGrade>('Employee Grade', id, data);
export const deleteEmployeeGrade = (id: string) => deleteDoc('Employee Grade', id);

// Employee Group
export const getEmployeeGroups = (params?: FrappeListParams) => getDocList<EmployeeGroup>('Employee Group', { limit_page_length: 0, ...params });
export const getEmployeeGroup = (id: string) => getDoc<EmployeeGroup>('Employee Group', id);
export const createEmployeeGroup = (data: Partial<EmployeeGroup>) => createDoc<EmployeeGroup>('Employee Group', data);
export const updateEmployeeGroup = (id: string, data: Partial<EmployeeGroup>) => updateDoc<EmployeeGroup>('Employee Group', id, data);
export const deleteEmployeeGroup = (id: string) => deleteDoc('Employee Group', id);
