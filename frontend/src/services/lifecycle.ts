import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface EmployeeOnboarding {
  name: string;
  employee_name: string;
  department?: string;
  designation?: string;
  status: string;
  boarding_status: string;
  [key: string]: any;
}

export interface EmployeeOnboardingTemplate {
  name: string;
  department?: string;
  designation?: string;
  [key: string]: any;
}

export interface ExitInterview {
  name: string;
  employee: string;
  employee_name?: string;
  status: string;
  interview_date?: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Employee Onboarding
export const getOnboardings = (params?: FrappeListParams) => getDocList<EmployeeOnboarding>('Employee Onboarding', params);
export const getOnboarding = (id: string) => getDoc<EmployeeOnboarding>('Employee Onboarding', id);
export const createOnboarding = (data: Partial<EmployeeOnboarding>) => createDoc<EmployeeOnboarding>('Employee Onboarding', data);
export const updateOnboarding = (id: string, data: Partial<EmployeeOnboarding>) => updateDoc<EmployeeOnboarding>('Employee Onboarding', id, data);
export const deleteOnboarding = (id: string) => deleteDoc('Employee Onboarding', id);

// Employee Onboarding Template
export const getOnboardingTemplates = (params?: FrappeListParams) => getDocList<EmployeeOnboardingTemplate>('Employee Onboarding Template', params);
export const getOnboardingTemplate = (id: string) => getDoc<EmployeeOnboardingTemplate>('Employee Onboarding Template', id);
export const createOnboardingTemplate = (data: Partial<EmployeeOnboardingTemplate>) => createDoc<EmployeeOnboardingTemplate>('Employee Onboarding Template', data);
export const updateOnboardingTemplate = (id: string, data: Partial<EmployeeOnboardingTemplate>) => updateDoc<EmployeeOnboardingTemplate>('Employee Onboarding Template', id, data);
export const deleteOnboardingTemplate = (id: string) => deleteDoc('Employee Onboarding Template', id);

// Exit Interview
export const getExitInterviews = (params?: FrappeListParams) => getDocList<ExitInterview>('Exit Interview', params);
export const getExitInterview = (id: string) => getDoc<ExitInterview>('Exit Interview', id);
export const createExitInterview = (data: Partial<ExitInterview>) => createDoc<ExitInterview>('Exit Interview', data);
export const updateExitInterview = (id: string, data: Partial<ExitInterview>) => updateDoc<ExitInterview>('Exit Interview', id, data);
export const deleteExitInterview = (id: string) => deleteDoc('Exit Interview', id);
