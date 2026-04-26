'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  LayoutDashboard, Users, Briefcase, UserCheck, Clock, DollarSign,
  Target, BookOpen, Heart, BarChart2, Settings, LogOut, Shield, Building2, ChevronLeft, Menu,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/employees', label: 'Employees', icon: Users, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/employees/logins', label: 'Manage Employee Logins', icon: Shield, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/admin/permissions', label: 'User Permissions', icon: Shield, roles: ['COMPANY_ADMIN'] },
  { href: '/dashboard/recruitment', label: 'Recruitment', icon: Briefcase, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/onboarding', label: 'Onboarding', icon: UserCheck, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/attendance', label: 'Attendance', icon: Clock, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/leave', label: 'Leave', icon: BookOpen, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/payroll', label: 'Payroll', icon: DollarSign, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/performance', label: 'Performance', icon: Target, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/training', label: 'Training', icon: BookOpen, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/expenses', label: 'Expenses', icon: Heart, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart2, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/organization', label: 'Organization', icon: Building2, roles: ['COMPANY_ADMIN', 'HR_MANAGER'] },
  { href: '/dashboard/profile', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
];

export function Sidebar() {
  const { user, tenant, logout } = useAuth();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const visible = navItems.filter(item => user && item.roles.includes(user.role));

  return (
    <aside className={cn(
      'h-screen sticky top-0 flex flex-col bg-gray-900 text-gray-100 transition-all duration-200',
      collapsed ? 'w-16' : 'w-60'
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-gray-700">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-sm">H</span>
            </div>
            <span className="font-semibold text-sm truncate">{tenant?.name || 'HRMS'}</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-gray-700 transition-colors ml-auto"
        >
          {collapsed ? <Menu size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-0.5 px-2">
        {visible.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100',
                collapsed && 'justify-center px-2'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={16} className="flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-700 p-3">
        <div className={cn('flex items-center gap-2 mb-2', collapsed && 'justify-center')}>
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center flex-shrink-0 text-white text-xs font-semibold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-100 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-gray-400 truncate">{user?.role?.replace(/_/g, ' ')}</p>
            </div>
          )}
        </div>
        <button
          onClick={() => logout()}
          className={cn(
            'flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-gray-100 text-xs transition-colors',
            collapsed && 'justify-center'
          )}
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={14} />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
