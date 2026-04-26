'use client';

import { useQuery } from '@tanstack/react-query';
import { getOnboardings, getOnboardingTemplates } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { UserPlus, FileText } from 'lucide-react';

export default function OnboardingPage() {
  const { data: onboardings, isLoading: obsLoading } = useQuery({
    queryKey: ['frappe-onboardings'],
    queryFn: () => getOnboardings(),
  });

  const { data: templates, isLoading: tplLoading } = useQuery({
    queryKey: ['frappe-onboarding-templates'],
    queryFn: () => getOnboardingTemplates(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Employee Onboarding</h1>
        <p className="text-sm text-gray-500 mt-1">Manage onboarding processes and templates.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Active Onboardings</h2>
          </div>
          <DataTable
            isLoading={obsLoading}
            data={onboardings || []}
            columns={[
              { accessorKey: 'employee_name', header: 'Name' },
              { accessorKey: 'designation', header: 'Role' },
              { accessorKey: 'boarding_status', header: 'Status' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Templates</h2>
          </div>
          <DataTable
            isLoading={tplLoading}
            data={templates || []}
            columns={[
              { accessorKey: 'name', header: 'Template Name' },
              { accessorKey: 'department', header: 'Department' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
