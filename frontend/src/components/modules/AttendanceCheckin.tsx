'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { addCheckinLog, getCheckinHistory, getLatestCheckinStatus } from '@/services/attendance';
import { getEmployeeByUser } from '@/services/employee';
import { backendApi } from '@/services/backendApi';
import { Clock, LogIn, LogOut, AlertCircle, CheckCircle, History, ExternalLink, Users } from 'lucide-react';
import { format } from 'date-fns';

/**
 * AttendanceCheckinWidget
 * ───────────────────────
 * Handles Employee Check-in/out via Frappe HRMS API.
 * Requirements met:
 * 1. Current status display
 * 2. In/Out buttons
 * 3. Specific RPC endpoint usage
 * 4. Auto-fetch employee from user session
 * 5. History table (last 10)
 * 6. Error handling
 * 7. Logout integration
 */
export function AttendanceCheckinWidget() {
  const { user, isAuthenticated, logout } = useAuth();
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState<string>('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');

  // 1. Auto-fetch employee ID from logged-in user
  const { data: employee, isLoading: empLoading } = useQuery({
    queryKey: ['my-employee-record', user?.email || user?.id],
    queryFn: () => getEmployeeByUser(user?.email || user?.id || ''),
    enabled: !!(user?.email || user?.id) && isAuthenticated,
  });

  // Get accessible employees for attendance marking
  const { data: accessibleEmployees = [], isLoading: accessibleLoading } = useQuery({
    queryKey: ['accessible-employees'],
    queryFn: async () => {
      const response = await backendApi.get('/users/accessible-employees');
      return response.data.employees || [];
    },
    enabled: isAuthenticated,
  });

  // Set default selected employee
  useEffect(() => {
    if (employee && !selectedEmployeeId) {
      setSelectedEmployeeId(employee.name);
    }
  }, [employee, selectedEmployeeId]);

  const selectedEmployee = accessibleEmployees.find(emp => emp.employee.id === selectedEmployeeId)?.employee || employee;

  // 2. Display current status
  const { data: latestStatus, isLoading: statusLoading } = useQuery({
    queryKey: ['latestCheckinStatus', selectedEmployee?.name],
    queryFn: () => getLatestCheckinStatus(selectedEmployee?.name || ''),
    enabled: !!selectedEmployee?.name,
  });

  const isCheckedIn = latestStatus === 'IN';

  // 3. Simple history table (last 10)
  const { data: history = [], isLoading: historyLoading } = useQuery({
    queryKey: ['checkinHistory', selectedEmployee?.name],
    queryFn: () => getCheckinHistory(selectedEmployee?.name || ''),
    enabled: !!selectedEmployee?.name,
  });

  // 4. Use specific Frappe HRMS API for log creation
  const logMutation = useMutation({
    mutationFn: async (type: 'IN' | 'OUT') => {
      if (!selectedEmployee?.name) throw new Error('No employee selected.');

      // Use the new backend API endpoint that supports permission-based attendance marking
      const endpoint = type === 'IN' ? '/attendance/clock-in' : '/attendance/clock-out';
      const response = await backendApi.post(endpoint, {
        employeeId: selectedEmployee.id,
      });

      return response.data;
    },
    onSuccess: (_, type) => {
      setSuccess(`✓ Successfully checked ${type === 'IN' ? 'in' : 'out'} for ${selectedEmployee?.firstName} ${selectedEmployee?.lastName}!`);
      setError('');
      // Invalidate queries to refresh UI
      queryClient.invalidateQueries({ queryKey: ['latestCheckinStatus'] });
      queryClient.invalidateQueries({ queryKey: ['checkinHistory'] });
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err?.message || 'Failed to record attendance.';
      setError(msg);
      setTimeout(() => setError(''), 5000);
    },
  });

  // Update clock every second
  useEffect(() => {
    setCurrentTime(format(new Date(), 'hh:mm:ss a'));
    const timer = setInterval(() => setCurrentTime(format(new Date(), 'hh:mm:ss a')), 1000);
    return () => clearInterval(timer);
  }, []);

  if (empLoading || statusLoading || accessibleLoading) {
    return <div className="h-48 bg-white border border-gray-100 rounded-2xl animate-pulse flex items-center justify-center text-gray-400">Loading attendance...</div>;
  }

  if (!employee && accessibleEmployees.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-amber-800">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <div>
            <p className="font-semibold">Employee Link Missing</p>
            <p className="text-sm mt-1">Your user account ({user?.email}) is not linked to an Employee record in ERPNext. Please contact HR.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Employee Selector */}
        {accessibleEmployees.length > 1 && (
          <div className="px-6 py-3 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-gray-500" />
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="flex h-10 items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                {accessibleEmployees.map((access) => (
                  <option key={access.employee.id} value={access.employee.id}>
                    {access.employee.firstName} {access.employee.lastName} ({access.employee.email})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Header / Status Bar */}
        <div className={`px-6 py-4 flex items-center justify-between border-b ${isCheckedIn ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-100'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCheckedIn ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-500'}`}>
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Attendance Status</p>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold ${isCheckedIn ? 'text-green-700' : 'text-gray-600'}`}>
                  {isCheckedIn ? 'Checked In' : 'Checked Out'}
                </span>
                <span className="text-xs text-gray-400">•</span>
                <span className="text-xs text-gray-500 font-mono">{currentTime}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Action Buttons */}
            {!isCheckedIn ? (
              <button
                disabled={logMutation.isPending}
                onClick={() => logMutation.mutate('IN')}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-md active:scale-95"
              >
                <LogIn className="w-4 h-4" /> Check In
              </button>
            ) : (
              <button
                disabled={logMutation.isPending}
                onClick={() => logMutation.mutate('OUT')}
                className="bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-md active:scale-95"
              >
                <LogOut className="w-4 h-4" /> Check Out
              </button>
            )}
            
            {/* Optional Logout Button inside widget */}
            <button 
              onClick={() => logout()}
              className="text-gray-400 hover:text-red-600 transition-colors p-2"
              title="Logout session"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Alerts */}
        {(success || error) && (
          <div className="px-6 py-3">
            {success && (
              <div className="flex items-center gap-2.5 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-4 py-2.5">
                <CheckCircle className="w-4 h-4" /> {success}
              </div>
            )}
            {error && (
              <div className="flex items-center gap-2.5 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
                <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}
          </div>
        )}

        {/* History Table */}
        <div className="px-6 pb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <History className="w-4 h-4 text-gray-400" /> Recent Activity
            </h3>
            <span className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">Last 10 Logs</span>
          </div>
          
          <div className="overflow-hidden border border-gray-100 rounded-xl">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 font-semibold text-gray-600">Time</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Type</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Source</th>
                </tr>
              </thead>
              <tbody>
                {history.length > 0 ? (
                  history.map((log) => (
                    <tr key={log.name} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3 text-gray-900 font-medium">
                        {format(new Date(log.time), 'MMM d, hh:mm:ss a')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                          log.log_type === 'IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {log.log_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs tabular-nums">
                        {log.device_id || 'System'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-gray-400 text-sm">No activity found for your profile.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
