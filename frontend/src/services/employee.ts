import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface Employee {
  name: string;
  employee_name: string;
  company: string;
  first_name: string;
  middle_name?: string;
  last_name?: string;
  salutation?: string;
  blood_group?: string;
  naming_series?: string;
  department?: string;
  designation?: string;
  status: string;
  gender?: string;
  date_of_birth?: string;
  date_of_joining?: string;
  cell_phone?: string;
  personal_email?: string;
  company_email?: string;
  image?: string;
  reports_to?: string;
  [key: string]: any;
}

export interface EmployeeTransfer {
  name: string;
  employee: string;
  employee_name?: string;
  transfer_date: string;
  new_company?: string;
  new_department?: string;
  new_designation?: string;
  status: string;
  [key: string]: any;
}

export interface EmployeePromotion {
  name: string;
  employee: string;
  employee_name?: string;
  promotion_date: string;
  new_designation?: string;
  new_department?: string;
  new_grade?: string;
  status: string;
  [key: string]: any;
}

export interface EmployeeSeparation {
  name: string;
  employee: string;
  employee_name?: string;
  resignation_letter_date?: string;
  relieving_date?: string;
  status: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Employee
export const getEmployees = (params?: FrappeListParams) => getDocList<Employee>('Employee', params);
export const getEmployee = (id: string) => getDoc<Employee>('Employee', id);
export const createEmployee = (data: Partial<Employee> & Pick<Employee, 'employee_name' | 'company'>) => createDoc<Employee>('Employee', data);
export const updateEmployee = (id: string, data: Partial<Employee>) => updateDoc<Employee>('Employee', id, data);
export const deleteEmployee = (id: string) => deleteDoc('Employee', id);

/** 
 * Fetch all employees for high-level lists 
 * Requirement: Calls /api/resource/Employee?limit=100&order_by=creation desc
 */
export const fetchAllEmployees = async (filters: any[] = []): Promise<Employee[]> => {
  try {
    return await getDocList<Employee>('Employee', {
      filters,
      limit_page_length: 100,
      order_by: 'creation desc',
      fields: ['name', 'employee_name', 'designation', 'department', 'status', 'company_email', 'image'],
    });
  } catch (err) {
    console.error('API Error: fetchAllEmployees failed', err);
    throw err;
  }
};

/**
 * Get employee by current user identifier.
 * Tries the linked user_id first, then falls back to matching company_email or personal_email.
 */
export const getEmployeeByUser = async (userId: string): Promise<Employee | null> => {
  try {
    if (!userId) return null;

    const byUserId = await getDocList<Employee>('Employee', {
      filters: [['user_id', '=', userId]],
      limit_page_length: 1,
    });
    if (byUserId[0]) return byUserId[0];

    const byCompanyEmail = await getDocList<Employee>('Employee', {
      filters: [['company_email', '=', userId]],
      limit_page_length: 1,
    });
    if (byCompanyEmail[0]) return byCompanyEmail[0];

    const byPersonalEmail = await getDocList<Employee>('Employee', {
      filters: [['personal_email', '=', userId]],
      limit_page_length: 1,
    });
    return byPersonalEmail[0] || null;
  } catch (err) {
    console.error('Error fetching employee by user:', err);
    return null;
  }
};

// Employee Transfer
export const getEmployeeTransfers = (params?: FrappeListParams) => getDocList<EmployeeTransfer>('Employee Transfer', params);
export const getEmployeeTransfer = (id: string) => getDoc<EmployeeTransfer>('Employee Transfer', id);
export const createEmployeeTransfer = (data: Partial<EmployeeTransfer>) => createDoc<EmployeeTransfer>('Employee Transfer', data);
export const updateEmployeeTransfer = (id: string, data: Partial<EmployeeTransfer>) => updateDoc<EmployeeTransfer>('Employee Transfer', id, data);
export const deleteEmployeeTransfer = (id: string) => deleteDoc('Employee Transfer', id);

// Employee Promotion
export const getEmployeePromotions = (params?: FrappeListParams) => getDocList<EmployeePromotion>('Employee Promotion', params);
export const getEmployeePromotion = (id: string) => getDoc<EmployeePromotion>('Employee Promotion', id);
export const createEmployeePromotion = (data: Partial<EmployeePromotion>) => createDoc<EmployeePromotion>('Employee Promotion', data);
export const updateEmployeePromotion = (id: string, data: Partial<EmployeePromotion>) => updateDoc<EmployeePromotion>('Employee Promotion', id, data);
export const deleteEmployeePromotion = (id: string) => deleteDoc('Employee Promotion', id);

// Employee Separation
export const getEmployeeSeparations = (params?: FrappeListParams) => getDocList<EmployeeSeparation>('Employee Separation', params);
export const getEmployeeSeparation = (id: string) => getDoc<EmployeeSeparation>('Employee Separation', id);
export const createEmployeeSeparation = (data: Partial<EmployeeSeparation>) => createDoc<EmployeeSeparation>('Employee Separation', data);
export const updateEmployeeSeparation = (id: string, data: Partial<EmployeeSeparation>) => updateDoc<EmployeeSeparation>('Employee Separation', id, data);
export const deleteEmployeeSeparation = (id: string) => deleteDoc('Employee Separation', id);
