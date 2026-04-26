'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Settings, Users, Shield, LogIn } from 'lucide-react';

export default function AdminPage() {
  const { user } = useAuth();

  // Check if user is admin
  const isAdmin = ['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(user?.role || '');

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-4">You do not have permission to access the admin dashboard.</p>
          <Link href="/dashboard" className="text-indigo-600 hover:underline">
            Go back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const adminOptions = [
    {
      title: 'User Permissions',
      description: 'Manage user access to employee data and actions',
      href: '/dashboard/admin/permissions',
      icon: Shield,
      color: 'bg-blue-500',
    },
    {
      title: 'Employee Logins',
      description: 'Manage employee login credentials and access',
      href: '/dashboard/admin/logins',
      icon: LogIn,
      color: 'bg-green-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Administration</h1>
        <p className="text-gray-600 mt-1">Manage system settings and user access</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {adminOptions.map((option) => {
          const Icon = option.icon;
          return (
            <Link key={option.href} href={option.href}>
              <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`${option.color} p-3 rounded-lg text-white`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">{option.title}</h2>
                </div>
                <p className="text-gray-600 text-sm">{option.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}