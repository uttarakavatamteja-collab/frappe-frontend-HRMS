'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getEmployees, getDepartments, fetchAllEmployees } from '@/services/hrms';
import Link from 'next/link';
import { Search, Plus, Download } from 'lucide-react';
import { FRAPPE_BASE_URL, FRAPPE_API } from '@/config/frappe';
import frappeClient from '@/services/api';

const STATUS_COLORS: Record<string, string> = {
  Active: 'bg-green-100 text-green-700',
  Probation: 'bg-yellow-100 text-yellow-700',
  'On Leave': 'bg-blue-100 text-blue-700',
  Left: 'bg-red-100 text-red-700',
  Inactive: 'bg-gray-100 text-gray-700',
  Suspended: 'bg-orange-100 text-orange-700',
};

export default function EmployeesPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const canManage = ['COMPANY_ADMIN', 'HR_MANAGER', 'SUPER_ADMIN'].includes(user?.role || '');

  // Fetch departments for the filter
  const { data: depts } = useQuery({
    queryKey: ['frappe-departments-list'],
    queryFn: () => getDepartments(),
  });

  // Construct filters based on search and department
  const filters: any[] = [];
  if (deptFilter) {
    filters.push(['department', '=', deptFilter]);
  }
  if (search) {
    filters.push(['employee_name', 'like', `%${search}%`]); // Simplified search for now, ERPNext API limits complex "OR" in simple filters
  }

  // Fetch employees
  const { data: employees, isLoading, error } = useQuery({
    queryKey: ['frappe-employees-list', search, deptFilter, page],
    queryFn: () => fetchAllEmployees(filters),
  });

  // Total count (for pagination)
  const { data: totalCount } = useQuery({
    queryKey: ['frappe-employees-count', search, deptFilter],
    queryFn: async () => {
        // ERPNext doesn't have a direct "count" API natively easily accessible without RPC,
        // so we'll fetch just names to get a count, or assume large if not fully implemented.
        // For actual production, a custom whitelisted method for count is better.
        const res = await frappeClient.get(`${FRAPPE_API.RESOURCE}/Employee`, {
            params: { filters: JSON.stringify(filters), limit_page_length: 0, fields: '["name"]' }
        });
        return res.data.data.length || 0;
    },
  });

  const totalPages = Math.ceil((totalCount || 0) / pageSize) || 1;

  const handleExport = async () => {
      // In a real scenario, you'd trigger a Frappe report export or download CSV
      alert("Export functionality to be implemented with Frappe Data Export tool.");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-500">{totalCount ?? 0} total records</p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <button onClick={handleExport} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700">
              <Download className="w-4 h-4" /> Export
            </button>
            <Link href="/dashboard/employees/new" className="flex items-center gap-1.5 px-3 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              <Plus className="w-4 h-4" /> Add employee
            </Link>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <select value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setPage(1); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
          <option value="">All departments</option>
          {depts?.filter(d => d.is_group === 0).map((d: any) => <option key={d.name} value={d.name}>{d.department_name || d.name}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto" /></div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Employee</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase hidden md:table-cell">Designation</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase hidden lg:table-cell">Department</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {employees?.map((emp: any) => (
                  <tr key={emp.name} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {emp.image ? (
                             <img src={`${FRAPPE_BASE_URL}${emp.image}`} alt={emp.employee_name} className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-gray-200" />
                        ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-indigo-700 font-medium text-xs">
                                {emp.employee_name ? emp.employee_name.substring(0, 2).toUpperCase() : 'UI'}
                            </span>
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{emp.employee_name}</p>
                          <p className="text-xs text-gray-400">{emp.name} {emp.company_email ? `· ${emp.company_email}` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{emp.designation || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{emp.department || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[emp.status] || 'bg-gray-100 text-gray-600'}`}>
                        {emp.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/dashboard/employees/${emp.name}`} className="text-xs text-indigo-600 font-medium hover:underline">View</Link>
                    </td>
                  </tr>
                ))}
                {!employees?.length && (
                    <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No employees found.</td>
                    </tr>
                )}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                <p className="text-xs text-gray-500">Page {page} of {totalPages}</p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40">Previous</button>
                  <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
