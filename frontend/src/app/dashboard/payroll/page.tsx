'use client';

import { useQuery } from '@tanstack/react-query';
import { getPayrollEntries, getSalarySlips } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { Banknote, FileText } from 'lucide-react';

export default function PayrollPage() {
  const { data: runs, isLoading: runsLoading } = useQuery({
    queryKey: ['frappe-payroll-runs'],
    queryFn: () => getPayrollEntries(),
  });

  const { data: slips, isLoading: slipsLoading } = useQuery({
    queryKey: ['frappe-salary-slips'],
    queryFn: () => getSalarySlips(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Payroll Processing</h1>
        <p className="text-sm text-gray-500 mt-1">Review payroll runs and individual salary slips.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Banknote className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Payroll Entries</h2>
          </div>
          <DataTable
            isLoading={runsLoading}
            data={runs || []}
            columns={[
              { accessorKey: 'name', header: 'Entry ID' },
              { accessorKey: 'start_date', header: 'Start Date' },
              { accessorKey: 'end_date', header: 'End Date' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Recent Salary Slips</h2>
          </div>
          <DataTable
            isLoading={slipsLoading}
            data={slips || []}
            columns={[
              { accessorKey: 'name', header: 'Slip ID' },
              { accessorKey: 'employee_name', header: 'Employee' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
