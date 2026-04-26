'use client';

import { useQuery } from '@tanstack/react-query';
import { getTrainingPrograms, getTrainingEvents } from '@/services/hrms';
import { DataTable } from '@/components/ui/DataTable';
import { BookOpen, Calendar } from 'lucide-react';

export default function TrainingPage() {
  const { data: programs, isLoading: progLoading } = useQuery({
    queryKey: ['frappe-training-programs'],
    queryFn: () => getTrainingPrograms(),
  });

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ['frappe-training-events'],
    queryFn: () => getTrainingEvents(),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Training Programs</h1>
        <p className="text-sm text-gray-500 mt-1">Manage employee training and events.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Programs</h2>
          </div>
          <DataTable
            isLoading={progLoading}
            data={programs || []}
            columns={[
              { accessorKey: 'training_program', header: 'Program' },
              { accessorKey: 'description', header: 'Description' },
            ]}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-medium text-gray-900">Scheduled Events</h2>
          </div>
          <DataTable
            isLoading={eventsLoading}
            data={events || []}
            columns={[
              { accessorKey: 'event_name', header: 'Event' },
              { accessorKey: 'training_program', header: 'Program' },
              { accessorKey: 'status', header: 'Status' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
