'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { createEmployee } from '@/services/employee';
import { getDepartments, getDesignations } from '@/services/organization';
import { getDocList } from '@/services/api';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';

type TabType = 'overview' | 'joining' | 'address' | 'attendance' | 'salary' | 'personal' | 'profile' | 'exit';

// Validation Schema
const employeeSchema = z.object({
  // Overview
  naming_series: z.string().optional(),
  first_name: z.string().min(1, 'First name is required'),
  middle_name: z.string().optional(),
  last_name: z.string().optional(),
  salutation: z.string().optional(),
  employee_name: z.string().min(1, 'Employee name is required'),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  blood_group: z.string().optional(),

  // Joining
  date_of_joining: z.string().optional(),
  company: z.string().min(1, 'Company is required'),
  department: z.string().optional(),
  designation: z.string().optional(),
  branch: z.string().optional(),
  reports_to: z.string().optional(),
  grade: z.string().optional(),
  employment_type: z.string().optional(),
  status: z.string().default('Active'),

  // Address & Contacts
  personal_email: z.string().email('Invalid personal email').optional().or(z.literal('')),
  company_email: z.string().email('Invalid company email').optional().or(z.literal('')),
  cell_phone: z.string().optional(),
  mobile_no: z.string().optional(),
  address: z.string().optional(),
  permanent_address: z.string().optional(),

  // Attendance & Leaves - placeholder
  attendance_tool_tip: z.string().optional(),

  // Salary
  salary_mode: z.string().optional(),

  // Personal Details
  marital_status: z.string().optional(),
  nationality: z.string().optional(),
  religion: z.string().optional(),
  mother_name: z.string().optional(),
  passport_number: z.string().optional(),
  pan_number: z.string().optional(),

  // Profile
  user_id: z.string().optional(),

  // Employee Exit
  resigned_on: z.string().optional(),
  relieving_date: z.string().optional(),
  reason_for_leaving: z.string().optional(),
  ctc: z.string().optional(),
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

const TABS: Array<{ id: TabType; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'joining', label: 'Joining' },
  { id: 'address', label: 'Address & Contacts' },
  { id: 'attendance', label: 'Attendance & Leaves' },
  { id: 'salary', label: 'Salary' },
  { id: 'personal', label: 'Personal Details' },
  { id: 'profile', label: 'Profile' },
  { id: 'exit', label: 'Employee Exit' },
];

export default function NewEmployeePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Fetch dropdown data
  const { data: departments } = useQuery({
    queryKey: ['departments-list'],
    queryFn: () => getDepartments(),
  });

  const { data: designations } = useQuery({
    queryKey: ['designations-list'],
    queryFn: () => getDesignations(),
  });

  const { data: companies } = useQuery({
    queryKey: ['companies-list'],
    queryFn: () => getDocList('Company', { limit_page_length: 0 }),
  });

  const { data: branches } = useQuery({
    queryKey: ['branches-list'],
    queryFn: () => getDocList('Branch', { limit_page_length: 0 }),
  });

  const { data: grades } = useQuery({
    queryKey: ['grades-list'],
    queryFn: () => getDocList('Employee Grade', { limit_page_length: 0 }),
  });

  const { data: employmentTypes } = useQuery({
    queryKey: ['employment-types-list'],
    queryFn: () => getDocList('Employment Type', { limit_page_length: 0 }),
  });

  const { data: employees } = useQuery({
    queryKey: ['employees-reports-to'],
    queryFn: () => getDocList('Employee', { limit_page_length: 0, fields: ['name', 'employee_name'] }),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      status: 'Active',
      company: tenant?.name || '',
      salutation: 'Mr',
      naming_series: 'HR-EMP-',
    },
  });

  // Watch names to auto-calculate full name
  const firstName = watch('first_name');
  const middleName = watch('middle_name');
  const lastName = watch('last_name');

  useEffect(() => {
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');
    if (fullName) {
      setValue('employee_name', fullName);
    }
  }, [firstName, middleName, lastName, setValue]);

  const onSubmit = async (data: EmployeeFormData) => {
    try {
      setIsSubmitting(true);
      setErrorMessage('');

      // Map naming_series correctly for Frappe API
      const payload = {
        employee_name: data.employee_name,
        company: data.company,
        first_name: data.first_name,
        naming_series: data.naming_series || 'HR-EMP-',
        middle_name: data.middle_name,
        last_name: data.last_name,
        salutation: data.salutation,
        department: data.department,
        designation: data.designation,
        branch: data.branch,
        grade: data.grade,
        employment_type: data.employment_type,
        status: data.status,
        gender: data.gender,
        date_of_birth: data.date_of_birth,
        date_of_joining: data.date_of_joining,
        personal_email: data.personal_email,
        company_email: data.company_email,
        cell_phone: data.cell_phone,
        mobile_no: data.mobile_no,
        reports_to: data.reports_to,
        address_line_1: data.address, // Frappe field is usually address_line_1
        blood_group: data.blood_group,
        marital_status: data.marital_status,
        nationality: data.nationality,
        religion: data.religion,
        mother_name: data.mother_name,
        passport_number: data.passport_number,
        pan_number: data.pan_number,
        salary_mode: data.salary_mode,
        user_id: data.user_id,
        resigned_on: data.resigned_on,
        relieving_date: data.relieving_date,
        reason_for_leaving: data.reason_for_leaving,
        ctc: data.ctc,
      };

      // Remove undefined/empty strings before sending to Frappe
      const cleanPayload = Object.fromEntries(
        Object.entries(payload).filter(([_, v]) => v !== undefined && v !== '')
      );

      await createEmployee(cleanPayload as any);

      // Invalidate queries to refresh the list automatically
      queryClient.invalidateQueries({ queryKey: ['frappe-employees-list'] });
      queryClient.invalidateQueries({ queryKey: ['frappe-employees-count'] });

      reset();
      router.push('/dashboard/employees?success=Employee created successfully');
    } catch (error: any) {
      setErrorMessage(error?.serverMessage || error?.message || 'Failed to create employee.');
      console.error('Error creating employee:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/employees" className="p-2 hover:bg-gray-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Employee</h1>
            <p className="text-sm text-gray-500">Create a new employee record in the system</p>
          </div>
        </div>
      </div>

      {/* Form Container */}
      <div className="bg-white rounded-xl border border-gray-200">
        {/* Error Message */}
        {errorMessage && (
          <div className="p-4 bg-red-50 border-b border-red-200">
            <p className="text-sm text-red-700">{errorMessage}</p>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="border-b border-gray-200 px-6 overflow-x-auto">
          <div className="flex gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Overview</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Naming Series */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Series</label>
                  <input
                    type="text"
                    {...register('naming_series')}
                    placeholder="Employee ID series (e.g., HR-EMP-)"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* First Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('first_name')}
                    placeholder="Enter first name"
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors.first_name ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.first_name && <p className="text-red-500 text-sm mt-1">{errors.first_name.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Middle Name</label>
                  <input
                    type="text"
                    {...register('middle_name')}
                    placeholder="Enter middle name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    {...register('last_name')}
                    placeholder="Enter last name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Salutation</label>
                  <select
                    {...register('salutation')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select salutation</option>
                    <option value="Mr">Mr</option>
                    <option value="Mrs">Mrs</option>
                    <option value="Ms">Ms</option>
                    <option value="Dr">Dr</option>
                    <option value="Prof">Prof</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employee Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('employee_name')}
                    placeholder="Enter employee name or ID"
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors.employee_name ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.employee_name && <p className="text-red-500 text-sm mt-1">{errors.employee_name.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                  <select
                    {...register('gender')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                  <input
                    type="date"
                    {...register('date_of_birth')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Blood Group</label>
                  <select
                    {...register('blood_group')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select blood group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Joining Tab */}
          {activeTab === 'joining' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Joining Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Joining</label>
                  <input
                    type="date"
                    {...register('date_of_joining')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register('company')}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors.company ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select a company</option>
                    {companies?.map((company: any) => (
                      <option key={company.name} value={company.name}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                  {errors.company && <p className="text-red-500 text-sm mt-1">{errors.company.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Department</label>
                  <select
                    {...register('department')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select a department</option>
                    {departments?.map((dept: any) => (
                      <option key={dept.name} value={dept.name}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Designation</label>
                  <select
                    {...register('designation')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select a designation</option>
                    {designations?.map((desig: any) => (
                      <option key={desig.name} value={desig.name}>
                        {desig.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Branch</label>
                  <select
                    {...register('branch')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select a branch</option>
                    {branches?.map((branch: any) => (
                      <option key={branch.name} value={branch.name}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reports To</label>
                  <select
                    {...register('reports_to')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select manager</option>
                    {employees?.map((emp: any) => (
                      <option key={emp.name} value={emp.name}>
                        {emp.employee_name} ({emp.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Grade</label>
                  <select
                    {...register('grade')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select a grade</option>
                    {grades?.map((grade: any) => (
                      <option key={grade.name} value={grade.name}>
                        {grade.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employment Type</label>
                  <select
                    {...register('employment_type')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select employment type</option>
                    {employmentTypes?.map((type: any) => (
                      <option key={type.name} value={type.name}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    {...register('status')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Probation">Probation</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Left">Left</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Address & Contacts Tab */}
          {activeTab === 'address' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Address & Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Personal Email</label>
                  <input
                    type="email"
                    {...register('personal_email')}
                    placeholder="Enter personal email"
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors.personal_email ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.personal_email && <p className="text-red-500 text-sm mt-1">{errors.personal_email.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Company Email</label>
                  <input
                    type="email"
                    {...register('company_email')}
                    placeholder="Enter company email"
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors.company_email ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.company_email && <p className="text-red-500 text-sm mt-1">{errors.company_email.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cell Phone</label>
                  <input
                    type="tel"
                    {...register('cell_phone')}
                    placeholder="Enter cell phone number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mobile No</label>
                  <input
                    type="tel"
                    {...register('mobile_no')}
                    placeholder="Enter mobile number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Address</label>
                  <textarea
                    {...register('address')}
                    placeholder="Enter current address"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Permanent Address</label>
                  <textarea
                    {...register('permanent_address')}
                    placeholder="Enter permanent address"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Attendance & Leaves Tab */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Attendance & Leaves Settings</h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Attendance Settings</label>
                  <textarea
                    {...register('attendance_tool_tip')}
                    placeholder="Add any special attendance instructions or notes"
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">Note: Leave assignments and attendance rules can be configured after employee creation.</p>
                </div>
              </div>
            </div>
          )}

          {/* Salary Tab */}
          {activeTab === 'salary' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Salary Information</h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Salary Mode</label>
                  <select
                    {...register('salary_mode')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select salary mode</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Bi-weekly">Bi-weekly</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-2">Note: Detailed salary structure and components can be configured after employee creation.</p>
                </div>
              </div>
            </div>
          )}

          {/* Personal Details Tab */}
          {activeTab === 'personal' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Personal Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status</label>
                  <select
                    {...register('marital_status')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select marital status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Widowed">Widowed</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Separated">Separated</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nationality</label>
                  <input
                    type="text"
                    {...register('nationality')}
                    placeholder="Enter nationality"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Religion</label>
                  <input
                    type="text"
                    {...register('religion')}
                    placeholder="Enter religion"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mother's Name</label>
                  <input
                    type="text"
                    {...register('mother_name')}
                    placeholder="Enter mother's name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Passport Number</label>
                  <input
                    type="text"
                    {...register('passport_number')}
                    placeholder="Enter passport number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">PAN Number</label>
                  <input
                    type="text"
                    {...register('pan_number')}
                    placeholder="Enter PAN number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Profile Settings</h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Link User Account</label>
                  <input
                    type="text"
                    {...register('user_id')}
                    placeholder="Enter user ID or email to link existing user account"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">Link this employee to an existing user account to grant system access.</p>
                </div>
              </div>
            </div>
          )}

          {/* Employee Exit Tab */}
          {activeTab === 'exit' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Employee Exit Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Resignation Date</label>
                  <input
                    type="date"
                    {...register('resigned_on')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">Date when employee submitted resignation</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Relieving Date</label>
                  <input
                    type="date"
                    {...register('relieving_date')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">Date when employee officially exits</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Leaving</label>
                  <textarea
                    {...register('reason_for_leaving')}
                    placeholder="Enter reason for leaving"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">CTC (Cost to Company)</label>
                  <input
                    type="text"
                    {...register('ctc')}
                    placeholder="Enter CTC amount"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-500 mt-2">Used for exit settlement calculations</p>
                </div>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-center gap-3 pt-6 border-t border-gray-200">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 transition"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Creating...' : 'Create Employee'}
            </button>
            <Link
              href="/dashboard/employees"
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
