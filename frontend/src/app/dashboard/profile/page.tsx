'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getEmployees, getLeaveApplications, getSalarySlipByEmployee } from '@/services/hrms';
import { User, Mail, Phone, Calendar, MapPin, Building, Briefcase } from 'lucide-react';
import { DataTable } from '@/components/ui/DataTable';
import { AttendanceCheckinWidget } from '@/components/modules/AttendanceCheckin';

export default function ProfilePage() {
  const { user } = useAuth();
  
  // Try to find the user's matching Employee record
  // Assuming the Frappe user email matches an Employee company_email or personal_email
  const { data: employees, isLoading: empLoading } = useQuery({
    queryKey: ['my-employee-record', user?.email],
    queryFn: () => getEmployees({ filters: [['company_email', '=', user?.email]] }),
    enabled: !!user?.email,
  });

  const employee = employees?.[0]; // The active employee record for the logged in user

  const { data: myLeaves, isLoading: leavesLoading } = useQuery({
    queryKey: ['my-leaves', employee?.name],
    queryFn: () => getLeaveApplications({ filters: [['employee', '=', employee?.name]] }),
    enabled: !!employee?.name,
  });

  const { data: myPayslips, isLoading: payslipsLoading } = useQuery({
    queryKey: ['my-payslips', employee?.name],
    queryFn: () => getSalarySlipByEmployee(employee?.name || ''),
    enabled: !!employee?.name,
  });

  if (empLoading) return <div className="p-8 text-center animate-pulse">Loading profile data...</div>;

  if (!employee) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <h2 className="text-xl font-semibold text-gray-900">No Employee Record Found</h2>
        <p className="text-gray-500 mt-2">
          Your account ({user?.email}) is not linked to an active Employee record in the system.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Quick Attendance Widget */}
      <AttendanceCheckinWidget />

      {/* Profile Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-indigo-500 to-purple-600"></div>
        <div className="px-8 pb-8 relative">
          <div className="flex justify-between items-end -mt-12 mb-6">
            <div className="w-24 h-24 bg-white rounded-full p-1 shadow-md">
              <div className="w-full h-full rounded-full bg-indigo-100 flex items-center justify-center text-3xl font-bold text-indigo-600">
                {employee.employee_name.charAt(0)}
              </div>
            </div>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">
              Edit Details Request
            </button>
          </div>
          
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{employee.employee_name}</h1>
            <p className="text-indigo-600 font-medium">{employee.designation || 'Employee'}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            <div className="flex items-center gap-3 text-gray-600">
              <Mail className="w-5 h-5 text-gray-400" />
              <span>{employee.company_email || employee.personal_email || 'No email provided'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Phone className="w-5 h-5 text-gray-400" />
              <span>{employee.cell_phone || 'No phone provided'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Building className="w-5 h-5 text-gray-400" />
              <span>{employee.department || 'No department'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Briefcase className="w-5 h-5 text-gray-400" />
              <span>{employee.reports_to || 'Manager not set'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Calendar className="w-5 h-5 text-gray-400" />
              <span>Joined: {employee.date_of_joining || 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ESS My Leaves */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-2">My Leaves</h2>
          <DataTable 
            isLoading={leavesLoading} 
            data={myLeaves || []} 
            columns={[
              { accessorKey: 'leave_type', header: 'Type' },
              { accessorKey: 'from_date', header: 'From' },
              { accessorKey: 'status', header: 'Status' }
            ]} 
          />
        </div>

        {/* ESS My Payslips */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-100 pb-2">My Payslips</h2>
          <DataTable 
            isLoading={payslipsLoading} 
            data={myPayslips || []} 
            columns={[
              { accessorKey: 'name', header: 'Slip ID' },
              { accessorKey: 'start_date', header: 'Period' },
              { accessorKey: 'net_pay', header: 'Net Pay' },
              { accessorKey: 'status', header: 'Status' }
            ]} 
          />
        </div>
      </div>
    </div>
  );
}
