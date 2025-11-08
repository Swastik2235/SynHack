import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ClipboardList, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  TrendingUp,
  Filter
} from 'lucide-react';
import type { Complaint, ComplaintStatus } from '../../../shared/src';
import { workerService } from '../services/workerService';
import { useAuth } from '../contexts/AuthContext';
import { useTaskAssignments } from '../hooks/useTaskAssignments';
import { useNotifications } from '../contexts/NotificationContext';
import WorkerTaskCard from '../components/WorkerTaskCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const WorkerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showNotification } = useNotifications();
  const queryClient = useQueryClient();
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [tasks, setTasks] = useState<Complaint[]>([]);

  // Listen for real-time task assignments
  useTaskAssignments({
    onlyForCurrentUser: true,
    onTaskAssigned: (data) => {
      console.log('New task assigned:', data);
      showNotification('New task assigned to you!', 'info');
      // Refetch tasks to get the latest data
      queryClient.invalidateQueries({ queryKey: ['worker-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['worker-tasks-in-progress'] });
    },
  });

  const {
    data: tasksData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['worker-tasks', priorityFilter],
    queryFn: () => workerService.getAssignedTasks({
      priority: priorityFilter === 'all' ? undefined : priorityFilter,
      status: 'assigned' as ComplaintStatus,
      page: 1,
      limit: 50,
    }),
    refetchInterval: 30000,
  });

  const {
    data: inProgressData,
  } = useQuery({
    queryKey: ['worker-tasks-in-progress'],
    queryFn: () => workerService.getAssignedTasks({
      status: 'in_progress' as ComplaintStatus,
      page: 1,
      limit: 50,
    }),
    refetchInterval: 30000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: ComplaintStatus }) =>
      workerService.updateTaskStatus(taskId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worker-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['worker-tasks-in-progress'] });
      showNotification('Task status updated successfully', 'success');
    },
    onError: () => {
      showNotification('Failed to update task status', 'error');
    },
  });

  useEffect(() => {
    if (tasksData) {
      setTasks(tasksData.complaints);
    }
  }, [tasksData]);

  // Listen for real-time updates
  useEffect(() => {
    if (socket) {
      const handleTaskAssigned = (newTask: Complaint) => {
        if (newTask.assignedTo === user?.id) {
          setTasks(prev => [newTask, ...prev]);
          showNotification(`New task assigned: ${newTask.title}`, 'info');
        }
      };

      const handleTaskUpdate = (updatedTask: Complaint) => {
        if (updatedTask.assignedTo === user?.id) {
          setTasks(prev =>
            prev.map(task => (task.id === updatedTask.id ? updatedTask : task))
          );
        }
      };

      socket.on('complaint_assigned', handleTaskAssigned);
      socket.on('complaint_updated', handleTaskUpdate);

      return () => {
        socket.off('complaint_assigned', handleTaskAssigned);
        socket.off('complaint_updated', handleTaskUpdate);
      };
    }
  }, [socket, user?.id, showNotification]);

  const handleStatusUpdate = (taskId: string, status: 'in_progress' | 'completed') => {
    updateStatusMutation.mutate({ taskId, status });
  };

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ];

  const getTaskCounts = () => {
    const allTasks = [...tasks, ...(inProgressData?.complaints || [])];
    return {
      total: allTasks.length,
      assigned: tasks.length,
      inProgress: inProgressData?.complaints.length || 0,
      emergency: allTasks.filter(t => t.isEmergency).length,
    };
  };

  const taskCounts = getTaskCounts();

  // Sort tasks: emergency first, then by priority, then by date
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.isEmergency && !b.isEmergency) return -1;
    if (!a.isEmergency && b.isEmergency) return 1;
    
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder];
    const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder];
    
    if (aPriority !== bPriority) return aPriority - bPriority;
    
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load tasks</h3>
        <p className="text-gray-600 mb-4">There was an error loading your assigned tasks.</p>
        <button onClick={() => refetch()} className="btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Worker Dashboard</h1>
        <p className="text-gray-600">
          Welcome back, {user?.name}! Manage your assigned tasks here.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <ClipboardList className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Tasks</p>
              <p className="text-2xl font-bold text-gray-900">{taskCounts.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Assigned</p>
              <p className="text-2xl font-bold text-gray-900">{taskCounts.assigned}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-gray-900">{taskCounts.inProgress}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Emergency</p>
              <p className="text-2xl font-bold text-gray-900">{taskCounts.emergency}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Alert */}
      {taskCounts.emergency > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <div>
              <p className="text-sm font-medium text-red-800">
                You have {taskCounts.emergency} emergency task{taskCounts.emergency > 1 ? 's' : ''} that require immediate attention!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center space-x-4">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {priorityOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tasks List */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Assigned Tasks</h2>
        <div className="space-y-4">
          {sortedTasks.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="No assigned tasks"
              description="You don't have any assigned tasks at the moment. New tasks will appear here when assigned."
            />
          ) : (
            sortedTasks.map((task) => (
              <WorkerTaskCard
                key={task.id}
                task={task}
                onStatusUpdate={handleStatusUpdate}
              />
            ))
          )}
        </div>
      </div>

      {/* In Progress Tasks */}
      {inProgressData && inProgressData.complaints.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">In Progress</h2>
          <div className="space-y-4">
            {inProgressData.complaints.map((task) => (
              <WorkerTaskCard
                key={task.id}
                task={task}
                onStatusUpdate={handleStatusUpdate}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerDashboardPage;
