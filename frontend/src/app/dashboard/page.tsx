'use client';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { getEmployees, getLeaveApplications, getDepartments } from '@/services/hrms';
import { getDocList } from '@/services/api';
import { Users, Briefcase, CalendarClock, UserCheck, Building2, Settings, FileText, TrendingUp, BarChart3, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { format } from 'date-fns';
import Link from 'next/link';
import { AttendanceCheckinWidget } from '@/components/modules/AttendanceCheckin';

function StatCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: string | number; icon: any; color: string; sub?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-500">{label}</p>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6'];

// Shortcuts section with navigation links
const SHORTCUTS = [
  { label: 'Employee', href: '/dashboard/employees', badge: '1 Active', badgeColor: 'bg-green-100 text-green-700' },
  { label: 'Leave Application', href: '/dashboard/leave', badge: '0', badgeColor: 'bg-gray-100 text-gray-700' },
  { label: 'HR Dashboard', href: '/dashboard', icon: TrendingUp },
  { label: 'Recruitment Dashboard', href: '/dashboard/recruitment' },
  { label: 'Employee Lifecycle Dashboard', href: '/dashboard/employees', icon: Users },
  { label: 'Attendance Dashboard', href: '/dashboard/attendance', icon: UserCheck },
  { label: 'Expense Claims Dashboard', href: '/dashboard/expenses', icon: FileText },
];

// Reports & Masters sections
const REPORTS_SECTIONS = [
  {
    title: 'Setup',
    items: [
      { label: 'Company', href: '/dashboard/organization' },
      { label: 'Branch', href: '/dashboard/organization' },
      { label: 'Department', href: '/dashboard/organization' },
      { label: 'Designation', href: '/dashboard/organization' },
    ]
  },
  {
    title: 'Employee',
    items: [
      { label: 'Employee', href: '/dashboard/employees' },
      { label: 'Employee Group', href: '/dashboard/organization' },
      { label: 'Employee Grade', href: '/dashboard/organization' },
    ]
  },
  {
    title: 'Leaves',
    items: [
      { label: 'Leave Application', href: '/dashboard/leave' },
      { label: 'Compensatory Leave Request', href: '/dashboard/leave' },
    ]
  },
  {
    title: 'Attendance',
    items: [
      { label: 'Attendance', href: '/dashboard/attendance' },
      { label: 'Attendance Request', href: '/dashboard/attendance' },
      { label: 'Employee Checkin', href: '/dashboard/attendance' },
    ]
  },
  {
    title: 'Expense Claim',
    items: [
      { label: 'Expense Claim', href: '/dashboard/expenses' },
      { label: 'Employee Advance', href: '/dashboard/expenses' },
      { label: 'Travel Request', href: '/dashboard/expenses' },
    ]
  },
  {
    title: 'Settings',
    items: [
      { label: 'HR Settings', href: '/dashboard/organization' },
      { label: 'Daily Work Summary Group', href: '/dashboard/organization' },
      { label: 'Team Updates', href: '/dashboard/organization' },
    ]
  },
];

export default function DashboardPage() {
  const { user, tenant } = useAuth();

  // Fetch employees from Frappe
  const { data: employees = [], isLoading: empLoading } = useQuery({
    queryKey: ['frappe-employees'],
    queryFn: () => getEmployees({ limit_page_length: 0 }),
  });

  // Fetch leave applications from Frappe
  const { data: leaves = [] } = useQuery({
    queryKey: ['frappe-leaves'],
    queryFn: () => getLeaveApplications({ limit_page_length: 0 }),
  });

  // Fetch departments from Frappe
  const { data: departments = [] } = useQuery({
    queryKey: ['frappe-departments'],
    queryFn: () => getDepartments(),
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // Compute stats from live Frappe data
  const activeEmployees = employees.filter((e: any) => e.status === 'Active');
  const pendingLeaves = leaves.filter((l: any) => l.status === 'Open');
  const nonGroupDepts = departments.filter((d: any) => d.is_group !== 1 && d.name !== 'All Departments');

  // Department distribution chart data
  const deptChartData = nonGroupDepts.map((d: any) => {
    const count = employees.filter((e: any) => e.department?.startsWith(d.name.split(' - ')[0])).length;
    return { department: d.name.split(' - ')[0], count };
  }).filter((d: any) => d.count > 0).sort((a: any, b: any) => b.count - a.count);

  // Status distribution for pie chart
  const statusGroups = employees.reduce((acc: any, e: any) => {
    acc[e.status] = (acc[e.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const statusChartData = Object.entries(statusGroups).map(([name, value]) => ({ name, value }));

  if (empLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded-lg w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-gray-200 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">
          {greeting}, {user?.firstName} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {format(new Date(), 'EEEE, MMMM d, yyyy')} · {tenant?.name}
        </p>
      </div>

      {/* Attendance Checkin Widget */}
      <AttendanceCheckinWidget />

      {/* Your Shortcuts Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Your Shortcuts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {SHORTCUTS.map((shortcut) => (
            <Link
              key={shortcut.href}
              href={shortcut.href}
              className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-indigo-300 transition-all group"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 transition-colors">
                  {shortcut.label}
                </span>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
              </div>
              {shortcut.badge && (
                <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${shortcut.badgeColor}`}>
                  {shortcut.badge}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>

      {/* Stat Cards — Live from Frappe */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Employees" value={employees.length}
          icon={Users} color="bg-indigo-50 text-indigo-600"
          sub={`${activeEmployees.length} active`} />
        <StatCard label="Active" value={activeEmployees.length}
          icon={UserCheck} color="bg-green-50 text-green-600"
          sub={`of ${employees.length} total`} />
        <StatCard label="Pending Leaves" value={pendingLeaves.length}
          icon={CalendarClock} color="bg-amber-50 text-amber-600"
          sub="Awaiting approval" />
        <StatCard label="Departments" value={nonGroupDepts.length}
          icon={Building2} color="bg-purple-50 text-purple-600"
          sub={`${departments.length} total`} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Department Distribution */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-medium text-gray-900 mb-4">Employees by Department</h3>
          {deptChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="department" width={120} tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-gray-400 py-8 text-center">No department data yet</p>
          )}
        </div>

        {/* Employee Status Distribution */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-medium text-gray-900 mb-4">Employee Status</h3>
          {statusChartData.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                    paddingAngle={3} dataKey="value">
                    {statusChartData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {statusChartData.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-gray-600">{item.name}</span>
                    <span className="font-medium text-gray-900 ml-auto">{String(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400 py-8 text-center">No employee data yet</p>
          )}
        </div>
      </div>

      {/* Reports & Masters Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Reports & Masters</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {REPORTS_SECTIONS.map((section) => (
            <div key={section.title} className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">{section.title}</h3>
              <div className="space-y-2">
                {section.items.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center justify-between py-2 text-sm text-indigo-600 hover:text-indigo-700 hover:underline group"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Leave Applications */}
      {leaves.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-sm font-medium text-gray-900 mb-4">Recent Leave Applications</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 font-medium text-gray-500">Employee</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">Type</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">From</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">To</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {leaves.slice(0, 5).map(l => (
                  <tr key={l.name} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 px-3 text-gray-900">{l.employee_name}</td>
                    <td className="py-2 px-3 text-gray-600">{l.leave_type}</td>
                    <td className="py-2 px-3 text-gray-600">{l.from_date}</td>
                    <td className="py-2 px-3 text-gray-600">{l.to_date}</td>
                    <td className="py-2 px-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium
                        ${l.status === 'Approved' ? 'bg-green-100 text-green-700' :
                          l.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'}`}>
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
