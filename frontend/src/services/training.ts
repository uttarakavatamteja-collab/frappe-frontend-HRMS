import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams, callMethod } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface TrainingProgram {
  name: string;
  training_program: string;
  description?: string;
  [key: string]: any;
}

export interface TrainingEvent {
  name: string;
  event_name: string;
  training_program: string;
  start_time: string;
  end_time: string;
  status: string;
  [key: string]: any;
}

export interface TrainingFeedback {
  name: string;
  training_event: string;
  employee: string;
  feedback: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Training Program
export const getTrainingPrograms = (params?: FrappeListParams) => getDocList<TrainingProgram>('Training Program', params);
export const getTrainingProgram = (id: string) => getDoc<TrainingProgram>('Training Program', id);
export const createTrainingProgram = (data: Partial<TrainingProgram>) => createDoc<TrainingProgram>('Training Program', data);
export const updateTrainingProgram = (id: string, data: Partial<TrainingProgram>) => updateDoc<TrainingProgram>('Training Program', id, data);
export const deleteTrainingProgram = (id: string) => deleteDoc('Training Program', id);

// Training Event
export const getTrainingEvents = (params?: FrappeListParams) => getDocList<TrainingEvent>('Training Event', params);
export const getTrainingEvent = (id: string) => getDoc<TrainingEvent>('Training Event', id);
export const createTrainingEvent = (data: Partial<TrainingEvent>) => createDoc<TrainingEvent>('Training Event', data);
export const updateTrainingEvent = (id: string, data: Partial<TrainingEvent>) => updateDoc<TrainingEvent>('Training Event', id, data);
export const deleteTrainingEvent = (id: string) => deleteDoc('Training Event', id);

// Enroll in Training Event (using RPC if configured, otherwise update doc logic)
export const enrollEmployeeInTraining = (employeeId: string, eventId: string) => 
  callMethod('hrms.hr.doctype.training_event.training_event.enroll_employee', { employee: employeeId, training_event: eventId });

// Training Feedback
export const getTrainingFeedbacks = (params?: FrappeListParams) => getDocList<TrainingFeedback>('Training Feedback', params);
export const getTrainingFeedback = (id: string) => getDoc<TrainingFeedback>('Training Feedback', id);
export const submitTrainingFeedback = (data: Partial<TrainingFeedback>) => createDoc<TrainingFeedback>('Training Feedback', data);
export const updateTrainingFeedback = (id: string, data: Partial<TrainingFeedback>) => updateDoc<TrainingFeedback>('Training Feedback', id, data);
export const deleteTrainingFeedback = (id: string) => deleteDoc('Training Feedback', id);
