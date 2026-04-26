import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, callMethod, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface LeaveType {
  name: string;
  leave_type_name?: string;
  max_leaves_allowed?: number;
  is_carry_forward?: 0 | 1;
  is_earned_leave?: 0 | 1;
  [key: string]: any;
}

export interface LeavePolicy {
  name: string;
  title?: string;
  [key: string]: any;
}

export interface LeavePolicyAssignment {
  name: string;
  employee: string;
  leave_policy: string;
  effective_from: string;
  effective_to?: string;
  [key: string]: any;
}

export interface LeaveAllocation {
  name: string;
  employee: string;
  leave_type: string;
  from_date: string;
  to_date: string;
  new_leaves_allocated: number;
  [key: string]: any;
}

export interface LeaveApplication {
  name: string;
  employee: string;
  employee_name?: string;
  leave_type: string;
  from_date: string;
  to_date: string;
  total_leave_days?: number;
  status: string;
  description?: string;
  leave_approver?: string;
  posting_date?: string;
  [key: string]: any;
}

export interface CompensatoryLeaveRequest {
  name: string;
  employee: string;
  work_end_date: string;
  reason: string;
  status: string;
  [key: string]: any;
}

export interface LeaveEncashment {
  name: string;
  employee: string;
  leave_type: string;
  encashment_date: string;
  encashable_days: number;
  [key: string]: any;
}

export interface HolidayList {
  name: string;
  holiday_list_name?: string;
  from_date: string;
  to_date: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Leave Type
export const getLeaveTypes = (params?: FrappeListParams) => getDocList<LeaveType>('Leave Type', params);
export const getLeaveType = (id: string) => getDoc<LeaveType>('Leave Type', id);
export const createLeaveType = (data: Partial<LeaveType>) => createDoc<LeaveType>('Leave Type', data);
export const updateLeaveType = (id: string, data: Partial<LeaveType>) => updateDoc<LeaveType>('Leave Type', id, data);
export const deleteLeaveType = (id: string) => deleteDoc('Leave Type', id);

// Leave Policy
export const getLeavePolicies = (params?: FrappeListParams) => getDocList<LeavePolicy>('Leave Policy', params);
export const getLeavePolicy = (id: string) => getDoc<LeavePolicy>('Leave Policy', id);
export const createLeavePolicy = (data: Partial<LeavePolicy>) => createDoc<LeavePolicy>('Leave Policy', data);
export const updateLeavePolicy = (id: string, data: Partial<LeavePolicy>) => updateDoc<LeavePolicy>('Leave Policy', id, data);
export const deleteLeavePolicy = (id: string) => deleteDoc('Leave Policy', id);

// Leave Policy Assignment
export const getLeavePolicyAssignments = (params?: FrappeListParams) => getDocList<LeavePolicyAssignment>('Leave Policy Assignment', params);
export const getLeavePolicyAssignment = (id: string) => getDoc<LeavePolicyAssignment>('Leave Policy Assignment', id);
export const assignLeavePolicy = (data: Partial<LeavePolicyAssignment>) => createDoc<LeavePolicyAssignment>('Leave Policy Assignment', data);
export const updateLeavePolicyAssignment = (id: string, data: Partial<LeavePolicyAssignment>) => updateDoc<LeavePolicyAssignment>('Leave Policy Assignment', id, data);
export const deleteLeavePolicyAssignment = (id: string) => deleteDoc('Leave Policy Assignment', id);

// Leave Allocation
export const getLeaveAllocations = (params?: FrappeListParams) => getDocList<LeaveAllocation>('Leave Allocation', params);
export const getLeaveAllocation = (id: string) => getDoc<LeaveAllocation>('Leave Allocation', id);
export const createLeaveAllocation = (data: Partial<LeaveAllocation>) => createDoc<LeaveAllocation>('Leave Allocation', data);
export const updateLeaveAllocation = (id: string, data: Partial<LeaveAllocation>) => updateDoc<LeaveAllocation>('Leave Allocation', id, data);
export const deleteLeaveAllocation = (id: string) => deleteDoc('Leave Allocation', id);

// Leave Application
export const getLeaveApplications = (params?: FrappeListParams) => getDocList<LeaveApplication>('Leave Application', params);
export const getLeaveApplication = (id: string) => getDoc<LeaveApplication>('Leave Application', id);
export const createLeaveApplication = (data: Partial<LeaveApplication>) => createDoc<LeaveApplication>('Leave Application', data);
export const updateLeaveApplication = (id: string, data: Partial<LeaveApplication>) => updateDoc<LeaveApplication>('Leave Application', id, data);
export const deleteLeaveApplication = (id: string) => deleteDoc('Leave Application', id);
export const approveLeaveApplication = (id: string) => updateDoc<LeaveApplication>('Leave Application', id, { status: 'Approved' });
export const rejectLeaveApplication = (id: string) => updateDoc<LeaveApplication>('Leave Application', id, { status: 'Rejected' });

// Compensatory Leave Request
export const getCompensatoryLeaveRequests = (params?: FrappeListParams) => getDocList<CompensatoryLeaveRequest>('Compensatory Leave Request', params);
export const getCompensatoryLeaveRequest = (id: string) => getDoc<CompensatoryLeaveRequest>('Compensatory Leave Request', id);
export const createCompensatoryLeaveRequest = (data: Partial<CompensatoryLeaveRequest>) => createDoc<CompensatoryLeaveRequest>('Compensatory Leave Request', data);
export const updateCompensatoryLeaveRequest = (id: string, data: Partial<CompensatoryLeaveRequest>) => updateDoc<CompensatoryLeaveRequest>('Compensatory Leave Request', id, data);
export const deleteCompensatoryLeaveRequest = (id: string) => deleteDoc('Compensatory Leave Request', id);

// Leave Encashment
export const getLeaveEncashments = (params?: FrappeListParams) => getDocList<LeaveEncashment>('Leave Encashment', params);
export const getLeaveEncashment = (id: string) => getDoc<LeaveEncashment>('Leave Encashment', id);
export const createLeaveEncashment = (data: Partial<LeaveEncashment>) => createDoc<LeaveEncashment>('Leave Encashment', data);
export const updateLeaveEncashment = (id: string, data: Partial<LeaveEncashment>) => updateDoc<LeaveEncashment>('Leave Encashment', id, data);
export const deleteLeaveEncashment = (id: string) => deleteDoc('Leave Encashment', id);

// Holiday List
export const getHolidayLists = (params?: FrappeListParams) => getDocList<HolidayList>('Holiday List', params);
export const getHolidayList = (id: string) => getDoc<HolidayList>('Holiday List', id);
export const createHolidayList = (data: Partial<HolidayList>) => createDoc<HolidayList>('Holiday List', data);
export const updateHolidayList = (id: string, data: Partial<HolidayList>) => updateDoc<HolidayList>('Holiday List', id, data);
export const deleteHolidayList = (id: string) => deleteDoc('Holiday List', id);
