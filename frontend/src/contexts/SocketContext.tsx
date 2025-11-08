import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';
import type { Notification } from '../../../shared/src';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  subscribeToComplaint: (complaintId: string) => void;
  unsubscribeFromComplaint: (complaintId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

interface SocketProviderProps {
  children: React.ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const { addNotification, showNotification } = useNotifications();

  // Subscribe to a specific complaint for real-time updates
  const subscribeToComplaint = useCallback((complaintId: string) => {
    if (socket && isConnected) {
      socket.emit('complaint:subscribe', { complaintId });
    }
  }, [socket, isConnected]);

  // Unsubscribe from a complaint
  const unsubscribeFromComplaint = useCallback((complaintId: string) => {
    if (socket && isConnected) {
      socket.emit('complaint:unsubscribe', { complaintId });
    }
  }, [socket, isConnected]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const newSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:3001', {
        auth: {
          token: localStorage.getItem('accessToken'),
        },
        transports: ['websocket', 'polling'],
      });

      newSocket.on('connect', () => {
        setIsConnected(true);
        console.log('🔌 Connected to WebSocket server');
      });

      newSocket.on('disconnect', () => {
        setIsConnected(false);
        console.log('🔌 Disconnected from WebSocket server');
      });

      newSocket.on('connected', (data: any) => {
        console.log('✅ WebSocket connection confirmed:', data);
      });

      // Handle general notifications
      newSocket.on('notification', (notification: Notification) => {
        addNotification(notification);
        
        // Show browser notification for important alerts
        if (notification.type === 'emergency_alert' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(notification.title, {
            body: notification.message,
            icon: '/favicon.ico',
            tag: notification.id,
          });
        }
      });

      // Handle emergency alerts
      newSocket.on('emergency-alert', (alert: any) => {
        console.log('🚨 Emergency alert received:', alert);
        
        // Add to notifications
        addNotification({
          id: alert.id,
          type: 'emergency_alert',
          title: alert.title,
          message: alert.message,
          data: alert,
          isRead: false,
          createdAt: alert.timestamp,
        } as Notification);

        // Show browser notification with sound
        if ('Notification' in window && Notification.permission === 'granted') {
          const notification = new Notification(alert.title, {
            body: alert.message,
            icon: '/favicon.ico',
            tag: `emergency-${alert.id}`,
            requireInteraction: true,
          });

          // Play alert sound
          const audio = new Audio('/alert-sound.mp3');
          audio.play().catch(err => console.log('Could not play alert sound:', err));
        }

        // Show toast notification
        showNotification(alert.title, 'error');
      });

      // Handle complaint updates
      newSocket.on('complaint-update', (data: any) => {
        console.log('📝 Complaint updated:', data);
        
        // Trigger a custom event that components can listen to
        window.dispatchEvent(new CustomEvent('complaint-update', { detail: data }));
        
        // Show toast for status changes
        if (data.status) {
          showNotification(`Complaint status: ${data.status}`, 'info');
        }
      });

      // Handle complaint status changes
      newSocket.on('complaint-status-changed', (data: any) => {
        console.log('🔄 Complaint status changed:', data);
        
        // Trigger custom event
        window.dispatchEvent(new CustomEvent('complaint-status-changed', { detail: data }));
        
        // Show notification
        showNotification(`Status changed to ${data.newStatus}`, 'info');
      });

      // Handle task assignments (for workers)
      newSocket.on('task-assignment', (data: any) => {
        console.log('📋 Task assigned:', data);
        
        // Trigger custom event
        window.dispatchEvent(new CustomEvent('task-assignment', { detail: data }));
        
        // Show notification if it's for current user
        if (user.id === data.workerId) {
          showNotification('New task assigned to you!', 'info');
        }
      });

      // Handle proof submissions (for admins)
      newSocket.on('proof_submitted', (data: any) => {
        console.log('✅ Proof submitted:', data);
        
        // Trigger custom event
        window.dispatchEvent(new CustomEvent('proof-submitted', { detail: data }));
        
        // Show notification for admins
        if (user.role === 'admin') {
          showNotification('New proof of work submitted', 'info');
        }
      });

      // Handle system announcements
      newSocket.on('system-announcement', (announcement: any) => {
        console.log('📢 System announcement:', announcement);
        showNotification(announcement.message, 'info');
      });

      // Handle welcome message
      newSocket.on('welcome', (data: any) => {
        console.log('👋 Welcome message:', data);
      });

      // Handle subscription confirmations
      newSocket.on('complaint:subscribed', (data: any) => {
        console.log('✅ Subscribed to complaint:', data.complaintId);
      });

      newSocket.on('complaint:unsubscribed', (data: any) => {
        console.log('✅ Unsubscribed from complaint:', data.complaintId);
      });

      // Handle errors
      newSocket.on('error', (error: any) => {
        console.error('❌ WebSocket error:', error);
        showNotification('Connection error occurred', 'error');
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
        setSocket(null);
        setIsConnected(false);
      };
    }
  }, [isAuthenticated, user, addNotification, showNotification]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        console.log('Notification permission:', permission);
      });
    }
  }, []);

  const value: SocketContextType = {
    socket,
    isConnected,
    subscribeToComplaint,
    unsubscribeFromComplaint,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};