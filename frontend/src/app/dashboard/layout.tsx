'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Users, Briefcase, UserPlus, Clock, DollarSign,
  Target, BookOpen, Heart, BarChart2, Shield, Building2, Menu, X,
  Bell, LogOut, Settings, ChevronDown, User, CalendarOff, Wallet
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/dashboard/analytics', icon: BarChart2, label: 'Analytics' },
    ],
  },
  {
    label: 'Organization',
    items: [
      { href: '/dashboard/organization', icon: Building2, label: 'Organization Masters' },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/dashboard/employees', icon: Users, label: 'Employees' },
      { href: '/dashboard/recruitment', icon: Briefcase, label: 'Recruitment' },
      { href: '/dashboard/onboarding', icon: UserPlus, label: 'Lifecycle (Onboarding)' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/dashboard/attendance', icon: Clock, label: 'Attendance & Shifts' },
      { href: '/dashboard/leave', icon: CalendarOff, label: 'Leave Management' },
      { href: '/dashboard/payroll', icon: DollarSign, label: 'Payroll & Taxes' },
      { href: '/dashboard/expenses', icon: Wallet, label: 'Expenses & Travel' },
    ],
  },
  {
    label: 'Growth',
    items: [
      { href: '/dashboard/performance', icon: Target, label: 'Performance' },
      { href: '/dashboard/training', icon: BookOpen, label: 'Training Programs' },
    ],
  },
];

const employeeNavGroups = [
  {
    label: 'My Work',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { href: '/dashboard/profile', icon: User, label: 'My ESS Profile' },
    ],
  },
  {
    label: 'Growth',
    items: [
      { href: '/dashboard/performance', icon: Target, label: 'My Appraisals' },
      { href: '/dashboard/training', icon: BookOpen, label: 'My Training' },
    ],
  },
];

const adminNavGroup = { label: 'Platform', items: [{ href: '/dashboard/admin', icon: Shield, label: 'Super Admin Panel' }] };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, tenant, logout, isLoading, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/auth/login');
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }
  if (!isAuthenticated) return null;

  const groups = user?.role === 'SUPER_ADMIN' 
    ? [...navGroups, adminNavGroup]
    : user?.role === 'EMPLOYEE'
    ? employeeNavGroups
    : navGroups;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">H</span>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">{tenant?.name || 'HRMS'}</p>
            <p className="text-xs text-gray-400 capitalize">{tenant?.subscriptionPlan?.toLowerCase()} plan</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-1">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
                    className={cn('flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors',
                      active ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')}>
                    <Icon className={cn('w-4 h-4 flex-shrink-0', active ? 'text-indigo-600' : 'text-gray-400')} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-gray-100 p-3">
        <div className="relative">
          <button onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2.5 w-full px-2 py-2 rounded-lg hover:bg-gray-100">
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
              <span className="text-indigo-700 font-medium text-xs">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.role?.replace(/_/g, ' ').toLowerCase()}</p>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-400" />
          </button>
          {userMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
              <button onClick={logout} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full">
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="hidden lg:flex flex-col w-60 bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-30">
        <SidebarContent />
      </aside>
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-gray-900/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}
      <div className="flex-1 lg:pl-60">
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100">
            <Menu className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1" />
          <button className="relative p-1.5 rounded-lg hover:bg-gray-100">
            <Bell className="w-5 h-5 text-gray-500" />
          </button>
        </header>
        <main className="p-4 md:p-6 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
