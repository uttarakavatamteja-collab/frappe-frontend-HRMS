'use client';

import { useQuery } from '@tanstack/react-query';
import { getDepartments, getDesignations } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { Building2, Users } from 'lucide-react';

export default function OrganizationPage() {
  const { data: departments, isLoading: deptsLoading } = useQuery({
    queryKey: ['frappe-departments'],
    queryFn: () => getDepartments(),
  });

  const { data: designations, isLoading: desigLoading } = useQuery({
    queryKey: ['frappe-designations'],
    queryFn: () => getDesignations(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Organization Masters</h1>
        <p className="text-sm text-gray-500 mt-1">Manage departments, branches, and designations.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Departments Table */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Departments</h2>
          </div>
          <DataTable
            isLoading={deptsLoading}
            data={departments || []}
            columns={[
              { accessorKey: 'name', header: 'ID (Name)' },
              { accessorKey: 'department_name', header: 'Department Name' },
              { 
                accessorKey: 'is_group', 
                header: 'Is Group',
                cell: ({ row }) => row.original.is_group ? 'Yes' : 'No'
              },
            ]}
          />
        </div>

        {/* Designations Table */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Designations</h2>
          </div>
          <DataTable
            isLoading={desigLoading}
            data={designations || []}
            columns={[
              { accessorKey: 'name', header: 'Designation Title' },
              { accessorKey: 'description', header: 'Description' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
