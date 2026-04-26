'use client';

import { useQuery } from '@tanstack/react-query';
import { getHiringAnalytics, getAttendanceTrends } from '@/services/hrms';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AnalyticsPage() {
  const { data: hiring, isLoading: hireLoading } = useQuery({
    queryKey: ['frappe-analytics-hiring'],
    queryFn: () => getHiringAnalytics({}),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Advanced Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Deep dive into HR metrics powered by ERPNext Reports.</p>
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Hiring Analytics</h2>
        {hireLoading ? (
           <div className="animate-pulse h-64 bg-gray-100 rounded-lg w-full"></div>
        ) : (
           <div className="h-64 flex items-center justify-center border border-gray-100 bg-gray-50 rounded-lg text-gray-500 text-sm">
             [ERPNext Report Visualization Stub]
           </div>
        )}
      </div>
    </div>
  );
}
