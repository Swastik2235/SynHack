import { useEffect, useCallback, useState } from 'react';
import { useSocket } from '../contexts/SocketContext';

interface EmergencyAlert {
  id: string;
  title: string;
  message: string;
  priority: 'high' | 'critical';
  location?: {
    block: string;
    floor: number;
    room?: string;
    area?: string;
  };
  emergencyType?: string;
  timestamp: Date;
}

interface UseEmergencyAlertsOptions {
  onAlert?: (alert: EmergencyAlert) => void;
  playSound?: boolean;
  showBrowserNotification?: boolean;
}

/**
 * Custom hook for handling real-time emergency alerts
 */
export const useEmergencyAlerts = (options: UseEmergencyAlertsOptions = {}) => {
  const { onAlert, playSound = true, showBrowserNotification = true } = options;
  const { socket, isConnected } = useSocket();
  const [recentAlerts, setRecentAlerts] = useState<EmergencyAlert[]>([]);

  // Handle emergency alert
  const handleEmergencyAlert = useCallback((alert: EmergencyAlert) => {
    console.log('🚨 Emergency alert received:', alert);

    // Add to recent alerts
    setRecentAlerts(prev => [alert, ...prev.slice(0, 9)]); // Keep last 10 alerts

    // Call custom handler
    onAlert?.(alert);

    // Play sound if enabled
    if (playSound) {
      const audio = new Audio('/alert-sound.mp3');
      audio.play().catch(err => console.log('Could not play alert sound:', err));
    }

    // Show browser notification if enabled
    if (showBrowserNotification && 'Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification(alert.title, {
        body: alert.message,
        icon: '/favicon.ico',
        tag: `emergency-${alert.id}`,
        requireInteraction: alert.priority === 'critical',
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  }, [onAlert, playSound, showBrowserNotification]);

  // Listen to emergency alerts from socket
  useEffect(() => {
    if (socket && isConnected) {
      socket.on('emergency-alert', handleEmergencyAlert);

      return () => {
        socket.off('emergency-alert', handleEmergencyAlert);
      };
    }
  }, [socket, isConnected, handleEmergencyAlert]);

  // Clear recent alerts
  const clearRecentAlerts = useCallback(() => {
    setRecentAlerts([]);
  }, []);

  return {
    socket,
    isConnected,
    recentAlerts,
    clearRecentAlerts,
  };
};
