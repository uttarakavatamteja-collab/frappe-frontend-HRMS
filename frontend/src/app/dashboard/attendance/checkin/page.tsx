'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { createCheckin } from '@/services/attendance';
import { getDocList } from '@/services/api';
import { Clock, LogIn, LogOut, MapPin, Calendar, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface CheckinRecord {
  name: string;
  employee: string;
  employee_name: string;
  log_type: 'IN' | 'OUT';
  time: string;
  latitude?: number;
  longitude?: number;
}

export default function EmployeeCheckinPage() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState<string>('');
  const [todayCheckins, setTodayCheckins] = useState<CheckinRecord[]>([]);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Get current employee data
  const { data: employee, isLoading: employeeLoading } = useQuery({
    queryKey: ['employee', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      try {
        const employees = await getDocList<any>('Employee', {
          filters: [['user_id', '=', user.id]],
          limit_page_length: 1,
        });
        return employees?.[0] || null;
      } catch (err) {
        console.error('Error fetching employee:', err);
        return null;
      }
    },
    enabled: !!user?.id && isAuthenticated,
  });

  // Get today's checkins
  const { data: checkinsData, isLoading: checkinsLoading } = useQuery({
    queryKey: ['todayCheckins', employee?.name],
    queryFn: async () => {
      if (!employee?.name) return [];
      try {
        const today = format(new Date(), 'yyyy-MM-dd');
        const checkins = await getDocList<CheckinRecord>('Employee Checkin', {
          filters: [
            ['employee', '=', employee.name],
            ['DATE(time)', '=', today],
          ],
          fields: ['name', 'employee', 'employee_name', 'log_type', 'time'],
          order_by: 'time desc',
        });
        return checkins || [];
      } catch (err) {
        console.error('Error fetching checkins:', err);
        return [];
      }
    },
    enabled: !!employee?.name,
    refetchInterval: 30000,
  });

  // Mutation for checkin
  const checkinMutation = useMutation({
    mutationFn: async () => {
      if (!employee?.name) throw new Error('Employee not found');
      const now = new Date();
      return createCheckin({
        employee: employee.name,
        log_type: 'IN',
        time: now.toISOString(),
      });
    },
    onSuccess: () => {
      setSuccess('Checked in successfully!');
      setIsCheckedIn(true);
      setError('');
      queryClient.invalidateQueries({ queryKey: ['todayCheckins'] });
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (error: any) => {
      const msg = error?.message || 'Failed to check in';
      setError(msg);
      setSuccess('');
    },
  });

  // Mutation for checkout
  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!employee?.name) throw new Error('Employee not found');
      const now = new Date();
      return createCheckin({
        employee: employee.name,
        log_type: 'OUT',
        time: now.toISOString(),
      });
    },
    onSuccess: () => {
      setSuccess('Checked out successfully!');
      setIsCheckedIn(false);
      setError('');
      queryClient.invalidateQueries({ queryKey: ['todayCheckins'] });
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (error: any) => {
      const msg = error?.message || 'Failed to check out';
      setError(msg);
      setSuccess('');
    },
  });

  // Update current time
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(format(new Date(), 'hh:mm:ss a'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculate status
  useEffect(() => {
    if (checkinsData && checkinsData.length > 0) {
      const sorted = [...checkinsData].sort(
        (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()
      );
      const lastRecord = sorted[0];
      setIsCheckedIn(lastRecord.log_type === 'IN');
      setTodayCheckins(sorted);
    }
  }, [checkinsData]);

  // Render loading state
  if (authLoading || employeeLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-full mb-4">
            <Clock className="w-6 h-6 text-indigo-600 animate-spin" />
          </div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Render not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <p className="text-gray-600">Please log in to access attendance</p>
        </div>
      </div>
    );
  }

  // Render employee not found
  if (!employee) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-orange-500 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">Employee record not found</p>
          <p className="text-sm text-gray-500">Contact your HR administrator</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
        <p className="text-gray-600">Track your daily check-in and check-out</p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700">{success}</p>
        </div>
      )}

      {/* Status Card */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl shadow-lg p-8 text-white mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-indigo-200 text-sm font-medium mb-2">Employee</p>
            <p className="text-2xl font-bold">{employee.employee_name}</p>
            <p className="text-indigo-200 text-sm mt-1">{employee.name}</p>
          </div>

          <div>
            <p className="text-indigo-200 text-sm font-medium mb-2">Current Time</p>
            <p className="text-3xl font-bold font-mono">{currentTime}</p>
          </div>

          <div>
            <p className="text-indigo-200 text-sm font-medium mb-2">Status</p>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isCheckedIn ? 'bg-green-400' : 'bg-gray-300'}`} />
              <p className="text-2xl font-bold">{isCheckedIn ? 'Checked In' : 'Checked Out'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <button
          onClick={() => checkinMutation.mutate()}
          disabled={isCheckedIn || checkinMutation.isPending}
          className={`flex items-center justify-center gap-3 py-4 px-6 rounded-lg font-semibold text-lg transition-all ${
            isCheckedIn || checkinMutation.isPending
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-green-600 text-white hover:bg-green-700'
          }`}
        >
          <LogIn className="w-6 h-6" />
          {checkinMutation.isPending ? 'Checking In...' : 'Check In'}
        </button>

        <button
          onClick={() => checkoutMutation.mutate()}
          disabled={!isCheckedIn || checkoutMutation.isPending}
          className={`flex items-center justify-center gap-3 py-4 px-6 rounded-lg font-semibold text-lg transition-all ${
            !isCheckedIn || checkoutMutation.isPending
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-red-600 text-white hover:bg-red-700'
          }`}
        >
          <LogOut className="w-6 h-6" />
          {checkoutMutation.isPending ? 'Checking Out...' : 'Check Out'}
        </button>
      </div>

      {/* History */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            Today's Attendance
          </h2>
        </div>

        {checkinsLoading ? (
          <div className="p-8 text-center">
            <p className="text-gray-600">Loading...</p>
          </div>
        ) : todayCheckins.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">No records yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {todayCheckins.map((checkin) => (
              <div key={checkin.name} className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${checkin.log_type === 'IN' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {checkin.log_type === 'IN' ? (
                      <LogIn className="w-6 h-6 text-green-600" />
                    ) : (
                      <LogOut className="w-6 h-6 text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{checkin.log_type === 'IN' ? 'Checked In' : 'Checked Out'}</p>
                    <p className="text-sm text-gray-600">{format(new Date(checkin.time), 'hh:mm:ss a')}</p>
                  </div>
                </div>
                <p className="text-gray-900 font-medium">{format(new Date(checkin.time), 'hh:mm a')}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
