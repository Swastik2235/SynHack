import { useEffect, useCallback } from 'react';
import { useSocket } from '../contexts/SocketContext';

interface ComplaintUpdateData {
  complaintId: string;
  status?: string;
  message?: string;
  timestamp: Date;
  [key: string]: any;
}

interface ComplaintStatusChangeData {
  complaintId: string;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  timestamp: Date;
}

interface UseComplaintUpdatesOptions {
  complaintId?: string;
  onUpdate?: (data: ComplaintUpdateData) => void;
  onStatusChange?: (data: ComplaintStatusChangeData) => void;
  autoSubscribe?: boolean;
}

/**
 * Custom hook for handling real-time complaint updates
 */
export const useComplaintUpdates = (options: UseComplaintUpdatesOptions = {}) => {
  const { complaintId, onUpdate, onStatusChange, autoSubscribe = true } = options;
  const { socket, isConnected, subscribeToComplaint, unsubscribeFromComplaint } = useSocket();

  // Handle complaint updates
  const handleComplaintUpdate = useCallback((event: Event) => {
    const customEvent = event as CustomEvent<ComplaintUpdateData>;
    const data = customEvent.detail;

    // Only process if it's for the current complaint or no specific complaint
    if (!complaintId || data.complaintId === complaintId) {
      onUpdate?.(data);
    }
  }, [complaintId, onUpdate]);

  // Handle status changes
  const handleStatusChange = useCallback((event: Event) => {
    const customEvent = event as CustomEvent<ComplaintStatusChangeData>;
    const data = customEvent.detail;

    // Only process if it's for the current complaint or no specific complaint
    if (!complaintId || data.complaintId === complaintId) {
      onStatusChange?.(data);
    }
  }, [complaintId, onStatusChange]);

  // Subscribe to complaint updates
  useEffect(() => {
    if (complaintId && autoSubscribe && isConnected) {
      subscribeToComplaint(complaintId);

      return () => {
        unsubscribeFromComplaint(complaintId);
      };
    }
  }, [complaintId, autoSubscribe, isConnected, subscribeToComplaint, unsubscribeFromComplaint]);

  // Listen to custom events
  useEffect(() => {
    if (onUpdate) {
      window.addEventListener('complaint-update', handleComplaintUpdate);
    }

    if (onStatusChange) {
      window.addEventListener('complaint-status-changed', handleStatusChange);
    }

    return () => {
      if (onUpdate) {
        window.removeEventListener('complaint-update', handleComplaintUpdate);
      }
      if (onStatusChange) {
        window.removeEventListener('complaint-status-changed', handleStatusChange);
      }
    };
  }, [handleComplaintUpdate, handleStatusChange, onUpdate, onStatusChange]);

  return {
    socket,
    isConnected,
    subscribeToComplaint,
    unsubscribeFromComplaint,
  };
};
