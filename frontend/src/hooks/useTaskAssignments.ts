import { useEffect, useCallback } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';

interface TaskAssignmentData {
  workerId: string;
  taskData: {
    complaintId: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    isEmergency: boolean;
    location: any;
    estimatedResolutionTime?: number;
  };
  timestamp: Date;
}

interface UseTaskAssignmentsOptions {
  onTaskAssigned?: (data: TaskAssignmentData) => void;
  onlyForCurrentUser?: boolean;
}

/**
 * Custom hook for handling real-time task assignments
 */
export const useTaskAssignments = (options: UseTaskAssignmentsOptions = {}) => {
  const { onTaskAssigned, onlyForCurrentUser = true } = options;
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();

  // Handle task assignment events
  const handleTaskAssignment = useCallback((event: Event) => {
    const customEvent = event as CustomEvent<TaskAssignmentData>;
    const data = customEvent.detail;

    // Only process if it's for the current user or we want all assignments
    if (!onlyForCurrentUser || (user && data.workerId === user.id)) {
      onTaskAssigned?.(data);
    }
  }, [user, onlyForCurrentUser, onTaskAssigned]);

  // Listen to task assignment events
  useEffect(() => {
    if (onTaskAssigned) {
      window.addEventListener('task-assignment', handleTaskAssignment);

      return () => {
        window.removeEventListener('task-assignment', handleTaskAssignment);
      };
    }
  }, [handleTaskAssignment, onTaskAssigned]);

  return {
    socket,
    isConnected,
  };
};
