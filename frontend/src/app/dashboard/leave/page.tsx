'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLeaveApplications, approveLeaveApplication, rejectLeaveApplication } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { ApprovalWorkflow } from '@/components/ui/ApprovalWorkflow';
import { Modal } from '@/components/ui/Modal';
import { CalendarOff } from 'lucide-react';

export default function LeaveManagementPage() {
  const [selectedLeave, setSelectedLeave] = useState<any>(null);

  const { data: leaves, isLoading } = useQuery({
    queryKey: ['frappe-leaves'],
    queryFn: () => getLeaveApplications(),
  });

  const columns = [
    { accessorKey: 'name', header: 'ID' },
    { accessorKey: 'employee_name', header: 'Employee' },
    { accessorKey: 'leave_type', header: 'Leave Type' },
    { accessorKey: 'from_date', header: 'From Date' },
    { accessorKey: 'to_date', header: 'To Date' },
    { 
      accessorKey: 'status', 
      header: 'Status',
      cell: ({ row }: any) => {
        const status = row.original.status;
        const color = status === 'Approved' ? 'bg-green-100 text-green-700' : 
                      status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700';
        return <span className={`px-2 py-1 rounded-full text-xs font-medium ${color}`}>{status}</span>;
      }
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <button 
          onClick={() => setSelectedLeave(row.original)}
          className="text-indigo-600 hover:text-indigo-800 font-medium text-sm"
        >
          Manage
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <CalendarOff className="w-6 h-6 text-indigo-600" />
            Leave Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">Review, approve, and manage leave applications.</p>
        </div>
      </div>

      <DataTable isLoading={isLoading} data={leaves || []} columns={columns} />

      <Modal 
        isOpen={!!selectedLeave} 
        onClose={() => setSelectedLeave(null)}
        title={`Leave Request: ${selectedLeave?.name}`}
      >
        {selectedLeave && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 mb-1">Employee</p>
                <p className="font-medium">{selectedLeave.employee_name} ({selectedLeave.employee})</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Leave Type</p>
                <p className="font-medium">{selectedLeave.leave_type}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Duration</p>
                <p className="font-medium">{selectedLeave.from_date} to {selectedLeave.to_date}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Posting Date</p>
                <p className="font-medium">{selectedLeave.posting_date}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500 mb-1">Description / Reason</p>
                <p className="bg-gray-50 p-3 rounded-lg border border-gray-100">{selectedLeave.description || 'No reason provided.'}</p>
              </div>
            </div>

            <ApprovalWorkflow
              docType="Leave Application"
              docName={selectedLeave.name}
              currentStatus={selectedLeave.status}
              onApprove={() => approveLeaveApplication(selectedLeave.name)}
              onReject={() => rejectLeaveApplication(selectedLeave.name)}
              queryKeysToInvalidate={[['frappe-leaves']]}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
