'use client';

import { useQuery } from '@tanstack/react-query';
import { getExpenseClaims, getEmployeeAdvances } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { Wallet, DollarSign } from 'lucide-react';

export default function ExpensesPage() {
  const { data: claims, isLoading: claimsLoading } = useQuery({
    queryKey: ['frappe-expense-claims'],
    queryFn: () => getExpenseClaims(),
  });

  const { data: advances, isLoading: advLoading } = useQuery({
    queryKey: ['frappe-employee-advances'],
    queryFn: () => getEmployeeAdvances(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Expenses & Cash Advances</h1>
        <p className="text-sm text-gray-500 mt-1">Review employee expense claims and advances.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Expense Claims</h2>
          </div>
          <DataTable
            isLoading={claimsLoading}
            data={claims || []}
            columns={[
              { accessorKey: 'name', header: 'Claim ID' },
              { accessorKey: 'employee_name', header: 'Employee' },
              { accessorKey: 'total_claimed_amount', header: 'Amount' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Advances</h2>
          </div>
          <DataTable
            isLoading={advLoading}
            data={advances || []}
            columns={[
              { accessorKey: 'name', header: 'Advance ID' },
              { accessorKey: 'employee', header: 'Employee' },
              { accessorKey: 'advance_amount', header: 'Amount' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
