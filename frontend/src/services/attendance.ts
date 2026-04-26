import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams, callMethod } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface ShiftType {
  name: string;
  start_time: string;
  end_time: string;
  holiday_list?: string;
  [key: string]: any;
}

export interface ShiftAssignment {
  name: string;
  employee: string;
  shift_type: string;
  start_date: string;
  end_date?: string;
  status: string;
  [key: string]: any;
}

export interface EmployeeCheckin {
  name: string;
  employee: string;
  employee_name?: string;
  log_type: 'IN' | 'OUT';
  time: string;
  device_id?: string;
  latitude?: number;
  longitude?: number;
  [key: string]: any;
}

export interface Attendance {
  name: string;
  employee: string;
  employee_name?: string;
  attendance_date: string;
  status: 'Present' | 'Absent' | 'Half Day' | 'On Leave';
  shift?: string;
  [key: string]: any;
}

export interface AutoAttendanceSettings {
  name: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Shift Type
export const getShiftTypes = (params?: FrappeListParams) => getDocList<ShiftType>('Shift Type', params);
export const getShiftType = (id: string) => getDoc<ShiftType>('Shift Type', id);
export const createShiftType = (data: Partial<ShiftType>) => createDoc<ShiftType>('Shift Type', data);
export const updateShiftType = (id: string, data: Partial<ShiftType>) => updateDoc<ShiftType>('Shift Type', id, data);
export const deleteShiftType = (id: string) => deleteDoc('Shift Type', id);

// Shift Assignment
export const getShiftAssignments = (params?: FrappeListParams) => getDocList<ShiftAssignment>('Shift Assignment', params);
export const getShiftAssignment = (id: string) => getDoc<ShiftAssignment>('Shift Assignment', id);
export const createShiftAssignment = (data: Partial<ShiftAssignment>) => createDoc<ShiftAssignment>('Shift Assignment', data);
export const updateShiftAssignment = (id: string, data: Partial<ShiftAssignment>) => updateDoc<ShiftAssignment>('Shift Assignment', id, data);
export const deleteShiftAssignment = (id: string) => deleteDoc('Shift Assignment', id);

// Employee Checkin
export const getEmployeeCheckins = (params?: FrappeListParams) => getDocList<EmployeeCheckin>('Employee Checkin', params);
export const getEmployeeCheckin = (id: string) => getDoc<EmployeeCheckin>('Employee Checkin', id);
export const createCheckin = (data: Partial<EmployeeCheckin>) => createDoc<EmployeeCheckin>('Employee Checkin', data);
export const updateCheckin = (id: string, data: Partial<EmployeeCheckin>) => updateDoc<EmployeeCheckin>('Employee Checkin', id, data);
export const deleteCheckin = (id: string) => deleteDoc('Employee Checkin', id);

/** 
 * Add attendance log using whitelisted method 
 * Endpoint: /api/method/hrms.hr.doctype.employee_checkin.employee_checkin.add_log_based_on_employee_field
 * Backend method expects `employee_field_value` and `timestamp`.
 */
export const addCheckinLog = (data: { 
  employee: string; 
  time: string; 
  log_type: 'IN' | 'OUT'; 
  device_id?: string;
  latitude?: number;
  longitude?: number;
}) => {
  return callMethod('hrms.hr.doctype.employee_checkin.employee_checkin.add_log_based_on_employee_field', {
    employee_field_value: data.employee,
    timestamp: data.time,
    log_type: data.log_type,
    device_id: data.device_id || 'WEB_DASHBOARD',
    latitude: data.latitude,
    longitude: data.longitude,
  });
};

// Get today's checkins for an employee
export const getTodayEmployeeCheckins = (employee: string) => {
  const today = new Date().toISOString().split('T')[0];
  return getDocList<EmployeeCheckin>('Employee Checkin', {
    filters: [
      ['employee', '=', employee],
      ['time', '>=', `${today} 00:00:00`],
      ['time', '<=', `${today} 23:59:59`],
    ],
    order_by: 'time desc',
    fields: ['name', 'employee', 'employee_name', 'log_type', 'time', 'device_id'],
  });
};

// Get history (last 10)
export const getCheckinHistory = (employee: string) => {
  return getDocList<EmployeeCheckin>('Employee Checkin', {
    filters: [['employee', '=', employee]],
    order_by: 'time desc',
    limit_page_length: 10,
    fields: ['name', 'employee', 'employee_name', 'log_type', 'time', 'device_id'],
  });
};

// Get latest checkin status (IN or OUT)
export const getLatestCheckinStatus = async (employee: string): Promise<'IN' | 'OUT' | null> => {
  try {
    const checkins = await getDocList<EmployeeCheckin>('Employee Checkin', {
      filters: [['employee', '=', employee]],
      order_by: 'time desc',
      limit_page_length: 1,
      fields: ['log_type'],
    });
    return checkins[0]?.log_type || null;
  } catch (err) {
    console.error('Error getting latest checkin status:', err);
    return null;
  }
};

export const updateEmployeeCheckin = (id: string, data: Partial<EmployeeCheckin>) => updateDoc<EmployeeCheckin>('Employee Checkin', id, data);
export const deleteEmployeeCheckin = (id: string) => deleteDoc('Employee Checkin', id);

// Attendance
export const getAttendance = (params?: FrappeListParams) => getDocList<Attendance>('Attendance', params);
export const getAttendanceRecord = (id: string) => getDoc<Attendance>('Attendance', id);
export const createAttendance = (data: Partial<Attendance>) => createDoc<Attendance>('Attendance', data);
export const updateAttendance = (id: string, data: Partial<Attendance>) => updateDoc<Attendance>('Attendance', id, data);
export const deleteAttendance = (id: string) => deleteDoc('Attendance', id);

// Bulk Attendance (using Frappe backend RPC)
export const bulkMarkAttendance = (date: string, status: string, employees: string[]) => 
  callMethod('hrms.hr.doctype.attendance.attendance.mark_bulk_attendance', { date, status, employees });

// Auto Attendance Settings
export const getAutoAttendanceSettings = () => getDoc<AutoAttendanceSettings>('HR Settings', 'HR Settings'); // Usually part of HR Settings
