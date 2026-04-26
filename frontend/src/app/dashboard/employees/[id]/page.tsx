'use client';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { getEmployee } from '@/services/employee';
import { ArrowLeft, User, Mail, Phone, MapPin, Calendar, Briefcase, Building2, Droplets, Heart } from 'lucide-react';
import Link from 'next/link';
import { FRAPPE_BASE_URL } from '@/config/frappe';
import { format } from 'date-fns';

export default function EmployeeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.id as string;

  const { data: employee, isLoading, error } = useQuery({
    queryKey: ['employee-detail', employeeId],
    queryFn: () => getEmployee(employeeId),
    enabled: !!employeeId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="bg-red-50 p-6 rounded-xl border border-red-100 text-center">
        <p className="text-red-700 font-medium">Employee not found or an error occurred.</p>
        <Link href="/dashboard/employees" className="mt-4 inline-block text-indigo-600 hover:underline">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/employees" className="p-2 hover:bg-gray-100 rounded-lg transition">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{employee.employee_name}</h1>
          <p className="text-gray-500">{employee.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Basic Info & Profile Pic */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center">
            {employee.image ? (
              <img
                src={`${FRAPPE_BASE_URL}${employee.image}`}
                alt={employee.employee_name}
                className="w-32 h-32 rounded-full object-cover border-4 border-indigo-50 shadow-md"
              />
            ) : (
              <div className="w-32 h-32 rounded-full bg-indigo-50 flex items-center justify-center border-4 border-indigo-50">
                <User className="w-16 h-16 text-indigo-200" />
              </div>
            )}
            <h2 className="mt-4 text-xl font-bold text-gray-900">{employee.employee_name}</h2>
            <p className="text-indigo-600 font-medium text-sm">{employee.designation || 'No Designation'}</p>
            <span className={`mt-3 px-3 py-1 rounded-full text-xs font-bold ${
              employee.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {employee.status}
            </span>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-semibold text-gray-900 border-b pb-2">Contact Details</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600 truncate">{employee.company_email || 'No company email'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600">{employee.cell_phone || 'No phone number'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span className="text-gray-600 text-xs">{employee.address_line_1 || 'No address provided'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Detailed Info Tabs (Simplified for now) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Employment Information</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
              <InfoItem icon={<Building2 />} label="Department" value={employee.department} />
              <InfoItem icon={<Briefcase />} label="Designation" value={employee.designation} />
              <InfoItem icon={<Calendar />} label="Joining Date" value={employee.date_of_joining} date />
              <InfoItem icon={<Droplets />} label="Blood Group" value={employee.blood_group} />
              <InfoItem icon={<Heart />} label="Gender" value={employee.gender} />
              <InfoItem icon={<Calendar />} label="Date of Birth" value={employee.date_of_birth} date />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value, date }: { icon: React.ReactNode, label: string, value?: string, date?: boolean }) {
  return (
    <div className="flex gap-4 items-start">
      <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 shrink-0">
        {React.cloneElement(icon as React.ReactElement, { className: 'w-5 h-5' })}
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase font-semibold tracking-wider">{label}</p>
        <p className="text-sm font-medium text-gray-900 mt-0.5">
          {value ? (date ? format(new Date(value), 'PPP') : value) : 'Not specified'}
        </p>
      </div>
    </div>
  );
}
import React from 'react';
