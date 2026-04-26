'use client';

import { useQuery } from '@tanstack/react-query';
import { getJobRequisitions, getJobApplicants } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { Users, FileText } from 'lucide-react';

export default function RecruitmentPage() {
  const { data: requisitions, isLoading: reqLoading } = useQuery({
    queryKey: ['frappe-requisitions'],
    queryFn: () => getJobRequisitions(),
  });

  const { data: applicants, isLoading: appLoading } = useQuery({
    queryKey: ['frappe-applicants'],
    queryFn: () => getJobApplicants(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Recruitment Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Manage job openings and candidates.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Job Requisitions</h2>
          </div>
          <DataTable
            isLoading={reqLoading}
            data={requisitions || []}
            columns={[
              { accessorKey: 'name', header: 'Job Requisition ID' },
              { accessorKey: 'designation', header: 'Designation' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Applicants</h2>
          </div>
          <DataTable
            isLoading={appLoading}
            data={applicants || []}
            columns={[
              { accessorKey: 'applicant_name', header: 'Name' },
              { accessorKey: 'job_title', header: 'Applied For' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
