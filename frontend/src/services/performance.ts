import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface AppraisalTemplate {
  name: string;
  appraisal_template_name?: string;
  description?: string;
  [key: string]: any;
}

export interface Appraisal {
  name: string;
  employee: string;
  employee_name?: string;
  appraisal_template: string;
  company: string;
  status: string;
  start_date: string;
  end_date: string;
  [key: string]: any;
}

export interface AppraisalGoal {
  name: string;
  employee: string;
  goal_description: string;
  target_value: number;
  status: string;
  [key: string]: any;
}

export interface PerformanceFeedback {
  name: string;
  employee: string;
  reviewer: string;
  feedback: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Appraisal Template
export const getAppraisalTemplates = (params?: FrappeListParams) => getDocList<AppraisalTemplate>('Appraisal Template', params);
export const getAppraisalTemplate = (id: string) => getDoc<AppraisalTemplate>('Appraisal Template', id);
export const createAppraisalTemplate = (data: Partial<AppraisalTemplate>) => createDoc<AppraisalTemplate>('Appraisal Template', data);
export const updateAppraisalTemplate = (id: string, data: Partial<AppraisalTemplate>) => updateDoc<AppraisalTemplate>('Appraisal Template', id, data);
export const deleteAppraisalTemplate = (id: string) => deleteDoc('Appraisal Template', id);

// Appraisal
export const getAppraisals = (params?: FrappeListParams) => getDocList<Appraisal>('Appraisal', params);
export const getAppraisal = (id: string) => getDoc<Appraisal>('Appraisal', id);
export const createAppraisal = (data: Partial<Appraisal>) => createDoc<Appraisal>('Appraisal', data);
export const updateAppraisal = (id: string, data: Partial<Appraisal>) => updateDoc<Appraisal>('Appraisal', id, data);
export const submitAppraisal = (id: string) => updateDoc<Appraisal>('Appraisal', id, { status: 'Submitted' });
export const deleteAppraisal = (id: string) => deleteDoc('Appraisal', id);

// Appraisal Goal
export const getAppraisalGoals = (params?: FrappeListParams) => getDocList<AppraisalGoal>('Appraisal Goal', params);
export const getAppraisalGoal = (id: string) => getDoc<AppraisalGoal>('Appraisal Goal', id);
export const createAppraisalGoal = (data: Partial<AppraisalGoal>) => createDoc<AppraisalGoal>('Appraisal Goal', data);
export const updateAppraisalGoal = (id: string, data: Partial<AppraisalGoal>) => updateDoc<AppraisalGoal>('Appraisal Goal', id, data);
export const deleteAppraisalGoal = (id: string) => deleteDoc('Appraisal Goal', id);

// Performance Feedback
export const getPerformanceFeedbacks = (params?: FrappeListParams) => getDocList<PerformanceFeedback>('Employee Performance Feedback', params);
export const getPerformanceFeedback = (id: string) => getDoc<PerformanceFeedback>('Employee Performance Feedback', id);
export const createPerformanceFeedback = (data: Partial<PerformanceFeedback>) => createDoc<PerformanceFeedback>('Employee Performance Feedback', data);
export const updatePerformanceFeedback = (id: string, data: Partial<PerformanceFeedback>) => updateDoc<PerformanceFeedback>('Employee Performance Feedback', id, data);
export const deletePerformanceFeedback = (id: string) => deleteDoc('Employee Performance Feedback', id);
