'use client';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { getDocList } from '@/services/api';
import { Clock, Users, TrendingUp, LogIn } from 'lucide-react';
import { format } from 'date-fns';
import { AttendanceCheckinWidget } from '@/components/modules/AttendanceCheckin';

interface EmployeeCheckin {
  name: string;
  employee: string;
  employee_name: string;
  log_type: 'IN' | 'OUT';
  time: string;
}

interface AttendanceStats {
  totalEmployees: number;
  checkedInToday: number;
  checkedOutToday: number;
}

export default function AttendancePage() {
  const { user } = useAuth();

  // Get today's attendance stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['attendanceStats'],
    queryFn: async () => {
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        
        // Get all employees
        const employees = await getDocList<any>('Employee', {
          filters: [['status', '=', 'Active']],
          fields: ['name'],
          limit_page_length: 500,
        });

        // Get today's checkins
        const checkins = await getDocList<EmployeeCheckin>('Employee Checkin', {
          filters: [['DATE(time)', '=', today]],
          fields: ['employee', 'log_type'],
          limit_page_length: 1000,
        });

        const checkedInEmployees = new Set(
          checkins
            ?.filter((c: EmployeeCheckin) => c.log_type === 'IN')
            .map((c: EmployeeCheckin) => c.employee) || []
        );

        const checkedOutEmployees = new Set(
          checkins
            ?.filter((c: EmployeeCheckin) => c.log_type === 'OUT')
            .map((c: EmployeeCheckin) => c.employee) || []
        );

        return {
          totalEmployees: employees?.length || 0,
          checkedInToday: checkedInEmployees.size,
          checkedOutToday: checkedOutEmployees.size,
        };
      } catch (err) {
        console.error('Error fetching stats:', err);
        return {
          totalEmployees: 0,
          checkedInToday: 0,
          checkedOutToday: 0,
        };
      }
    },
    refetchInterval: 30000,
  });

  // Get recent checkins
  const { data: recentCheckins, isLoading: checkinsLoading } = useQuery({
    queryKey: ['recentCheckins'],
    queryFn: async () => {
      try {
        const checkins = await getDocList<EmployeeCheckin>('Employee Checkin', {
          fields: ['name', 'employee', 'employee_name', 'log_type', 'time'],
          order_by: 'time desc',
          limit_page_length: 20,
        });
        return checkins || [];
      } catch (err) {
        console.error('Error fetching checkins:', err);
        return [];
      }
    },
    refetchInterval: 30000,
  });

  const StatCard = ({
    icon: Icon,
    label,
    value,
    color,
  }: {
    icon: any;
    label: string;
    value: number;
    color: string;
  }) => (
    <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Attendance Management</h1>
        <p className="text-gray-600 mt-1">Track employee attendance and check-ins</p>
      </div>

      {/* Quick Attendance Widget */}
      <div className="mb-8">
        <AttendanceCheckinWidget />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="Total Active Employees"
          value={stats?.totalEmployees || 0}
          color="bg-blue-100"
        />
        <StatCard
          icon={LogIn}
          label="Checked In Today"
          value={stats?.checkedInToday || 0}
          color="bg-green-100"
        />
        <StatCard
          icon={Clock}
          label="Checked Out Today"
          value={stats?.checkedOutToday || 0}
          color="bg-orange-100"
        />
      </div>

      {/* Recent Checkins */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            Recent Check-ins
          </h2>
        </div>

        {checkinsLoading ? (
          <div className="p-8 text-center">
            <Clock className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-2" />
            <p className="text-gray-600">Loading records...</p>
          </div>
        ) : recentCheckins && recentCheckins.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Employee</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Time</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {recentCheckins.map((checkin) => (
                  <tr key={checkin.name} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{checkin.employee_name}</p>
                      <p className="text-sm text-gray-600">{checkin.employee}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                          checkin.log_type === 'IN'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {checkin.log_type === 'IN' ? 'Check In' : 'Check Out'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-900">
                      {format(new Date(checkin.time), 'hh:mm:ss a')}
                    </td>
                    <td className="px-6 py-4 text-gray-900">
                      {format(new Date(checkin.time), 'MMM dd, yyyy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center">
            <p className="text-gray-500">No attendance records found</p>
          </div>
        )}
      </div>
    </div>
  );
}
