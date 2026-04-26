import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams, callMethod } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface StaffingPlan {
  name: string;
  company: string;
  from_date: string;
  to_date: string;
  [key: string]: any;
}

export interface JobRequisition {
  name: string;
  designation: string;
  department: string;
  status: string;
  [key: string]: any;
}

export interface JobOpening {
  name: string;
  job_title: string;
  designation: string;
  status: string;
  [key: string]: any;
}

export interface JobApplicant {
  name: string;
  applicant_name: string;
  email_id: string;
  job_title: string;
  status: string;
  [key: string]: any;
}

export interface Interview {
  name: string;
  interview_round: string;
  job_applicant: string;
  scheduled_on: string;
  status: string;
  [key: string]: any;
}

export interface InterviewFeedback {
  name: string;
  interview: string;
  job_applicant: string;
  feedback: string;
  result: string;
  [key: string]: any;
}

export interface JobOffer {
  name: string;
  job_applicant: string;
  offer_date: string;
  designation: string;
  status: string;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Staffing Plan
export const getStaffingPlans = (params?: FrappeListParams) => getDocList<StaffingPlan>('Staffing Plan', params);
export const getStaffingPlan = (id: string) => getDoc<StaffingPlan>('Staffing Plan', id);
export const createStaffingPlan = (data: Partial<StaffingPlan>) => createDoc<StaffingPlan>('Staffing Plan', data);
export const updateStaffingPlan = (id: string, data: Partial<StaffingPlan>) => updateDoc<StaffingPlan>('Staffing Plan', id, data);
export const deleteStaffingPlan = (id: string) => deleteDoc('Staffing Plan', id);

// Job Requisition
export const getJobRequisitions = (params?: FrappeListParams) => getDocList<JobRequisition>('Job Requisition', params);
export const getJobRequisition = (id: string) => getDoc<JobRequisition>('Job Requisition', id);
export const createJobRequisition = (data: Partial<JobRequisition>) => createDoc<JobRequisition>('Job Requisition', data);
export const updateJobRequisition = (id: string, data: Partial<JobRequisition>) => updateDoc<JobRequisition>('Job Requisition', id, data);
export const deleteJobRequisition = (id: string) => deleteDoc('Job Requisition', id);

// Job Opening
export const getJobOpenings = (params?: FrappeListParams) => getDocList<JobOpening>('Job Opening', params);
export const getJobOpening = (id: string) => getDoc<JobOpening>('Job Opening', id);
export const createJobOpening = (data: Partial<JobOpening>) => createDoc<JobOpening>('Job Opening', data);
export const updateJobOpening = (id: string, data: Partial<JobOpening>) => updateDoc<JobOpening>('Job Opening', id, data);
export const deleteJobOpening = (id: string) => deleteDoc('Job Opening', id);

// Job Applicant
export const getJobApplicants = (params?: FrappeListParams) => getDocList<JobApplicant>('Job Applicant', params);
export const getJobApplicant = (id: string) => getDoc<JobApplicant>('Job Applicant', id);
export const createJobApplicant = (data: Partial<JobApplicant>) => createDoc<JobApplicant>('Job Applicant', data);
export const updateJobApplicant = (id: string, data: Partial<JobApplicant>) => updateDoc<JobApplicant>('Job Applicant', id, data);
export const deleteJobApplicant = (id: string) => deleteDoc('Job Applicant', id);
export const updateApplicantStatus = (id: string, status: string) => updateDoc<JobApplicant>('Job Applicant', id, { status });

// Interview
export const getInterviews = (params?: FrappeListParams) => getDocList<Interview>('Interview', params);
export const getInterview = (id: string) => getDoc<Interview>('Interview', id);
export const scheduleInterview = (data: Partial<Interview>) => createDoc<Interview>('Interview', data);
export const updateInterview = (id: string, data: Partial<Interview>) => updateDoc<Interview>('Interview', id, data);
export const deleteInterview = (id: string) => deleteDoc('Interview', id);

// Interview Feedback
export const getInterviewFeedbacks = (params?: FrappeListParams) => getDocList<InterviewFeedback>('Interview Feedback', params);
export const getInterviewFeedback = (id: string) => getDoc<InterviewFeedback>('Interview Feedback', id);
export const submitInterviewFeedback = (data: Partial<InterviewFeedback>) => createDoc<InterviewFeedback>('Interview Feedback', data);
export const updateInterviewFeedback = (id: string, data: Partial<InterviewFeedback>) => updateDoc<InterviewFeedback>('Interview Feedback', id, data);
export const deleteInterviewFeedback = (id: string) => deleteDoc('Interview Feedback', id);

// Job Offer
export const getJobOffers = (params?: FrappeListParams) => getDocList<JobOffer>('Job Offer', params);
export const getJobOffer = (id: string) => getDoc<JobOffer>('Job Offer', id);
export const createJobOffer = (data: Partial<JobOffer>) => createDoc<JobOffer>('Job Offer', data);
export const updateJobOffer = (id: string, data: Partial<JobOffer>) => updateDoc<JobOffer>('Job Offer', id, data);
export const deleteJobOffer = (id: string) => deleteDoc('Job Offer', id);
export const sendJobOffer = (id: string) => callMethod('hrms.templates.emails.send_job_offer', { offer_id: id });
