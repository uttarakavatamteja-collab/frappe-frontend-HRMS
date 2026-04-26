'use client';

import { useQuery } from '@tanstack/react-query';
import { getAppraisals, getAppraisalGoals } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { Target, TrendingUp } from 'lucide-react';

export default function PerformancePage() {
  const { data: appraisals, isLoading: appLoading } = useQuery({
    queryKey: ['frappe-appraisals'],
    queryFn: () => getAppraisals(),
  });

  const { data: goals, isLoading: goalsLoading } = useQuery({
    queryKey: ['frappe-goals'],
    queryFn: () => getAppraisalGoals(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Performance Management</h1>
        <p className="text-sm text-gray-500 mt-1">Review employee appraisals and track goals.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Appraisals</h2>
          </div>
          <DataTable
            isLoading={appLoading}
            data={appraisals || []}
            columns={[
              { accessorKey: 'name', header: 'ID' },
              { accessorKey: 'employee_name', header: 'Employee' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Goals</h2>
          </div>
          <DataTable
            isLoading={goalsLoading}
            data={goals || []}
            columns={[
              { accessorKey: 'name', header: 'ID' },
              { accessorKey: 'employee_name', header: 'Employee' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
