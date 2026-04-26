'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, Clock, MessageSquare, AlertCircle } from 'lucide-react';

interface ApprovalWorkflowProps {
  docType: string;
  docName: string;
  currentStatus: string;
  onApprove: (id: string, comments?: string) => Promise<any>;
  onReject: (id: string, comments?: string) => Promise<any>;
  queryKeysToInvalidate?: any[][];
}

export function ApprovalWorkflow({
  docType,
  docName,
  currentStatus,
  onApprove,
  onReject,
  queryKeysToInvalidate = [],
}: ApprovalWorkflowProps) {
  const [comments, setComments] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const queryClient = useQueryClient();

  // Assuming currentStatus maps to generic ERPNext standards
  const isPending = ['Open', 'Pending', 'Draft'].includes(currentStatus);
  const isApproved = ['Approved', 'Completed'].includes(currentStatus);
  const isRejected = ['Rejected', 'Cancelled'].includes(currentStatus);

  const invalidateQueries = () => {
    queryKeysToInvalidate.forEach(keys => {
      queryClient.invalidateQueries({ queryKey: keys });
    });
  };

  const approveMutation = useMutation({
    mutationFn: () => onApprove(docName, comments),
    onSuccess: () => {
      invalidateQueries();
      setComments('');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => onReject(docName, comments),
    onSuccess: () => {
      invalidateQueries();
      setComments('');
      setIsRejecting(false);
    },
  });

  if (!isPending) {
    return (
      <div className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2
        ${isApproved ? 'bg-green-50 border-green-200 text-green-700' : 
          isRejected ? 'bg-red-50 border-red-200 text-red-700' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center
          ${isApproved ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
          {isApproved ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
        </div>
        <p className="font-medium text-sm">
          This {docType} is <span className="font-bold">{currentStatus}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Pending Approval
          </h3>
          <p className="text-xs text-gray-500 mt-1">Review this {docType} request before taking action.</p>
        </div>
      </div>

      <div className="space-y-3">
        <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5" />
          Approver Comments (Optional)
        </label>
        <textarea
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Leave a note or reason for rejection..."
          rows={3}
          className="w-full text-sm border border-gray-300 rounded-lg p-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
        />

        {isRejecting && !comments && (
          <p className="text-xs text-amber-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            Comments are usually required when rejecting a request.
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={() => approveMutation.mutate()}
          disabled={approveMutation.isPending || rejectMutation.isPending}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium text-sm py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {approveMutation.isPending ? (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
          Approve Request
        </button>
        
        <button
          onClick={() => {
            if (!isRejecting) setIsRejecting(true);
            else rejectMutation.mutate();
          }}
          disabled={approveMutation.isPending || rejectMutation.isPending}
          className={`flex-1 font-medium text-sm py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50
            ${isRejecting 
              ? 'bg-red-600 hover:bg-red-700 text-white' 
              : 'bg-white border border-red-200 text-red-600 hover:bg-red-50'}`}
        >
          {rejectMutation.isPending ? (
            <span className={`w-4 h-4 border-2 border-t-transparent rounded-full animate-spin
              ${isRejecting ? 'border-white' : 'border-red-600'}`} />
          ) : (
            <X className="w-4 h-4" />
          )}
          {isRejecting ? 'Confirm Rejection' : 'Reject Request'}
        </button>
      </div>

      {isRejecting && (
           <div className="flex justify-center">
               <button onClick={() => setIsRejecting(false)} className="text-xs text-gray-500 hover:text-gray-900 underline underline-offset-2">Cancel Rejection</button>
           </div>
      )}
    </div>
  );
}
