import React, { useEffect, useState } from 'react';
import { X, Bell, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { clsx } from 'clsx';
import { useSocket } from '../contexts/SocketContext';
import type { Notification } from '../../../shared/src';

interface ToastNotification extends Notification {
  show: boolean;
}

const NotificationToast: React.FC = () => {
  const { socket } = useSocket();
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  useEffect(() => {
    if (socket) {
      const handleNotification = (notification: Notification) => {
        // Add toast notification
        const toastNotification: ToastNotification = {
          ...notification,
          show: true,
        };
        
        setToasts(prev => [...prev, toastNotification]);

        // Auto-dismiss after 5 seconds
        setTimeout(() => {
          dismissToast(notification.id);
        }, 5000);
      };

      socket.on('notification', handleNotification);

      return () => {
        socket.off('notification', handleNotification);
      };
    }
  }, [socket]);

  const dismissToast = (id: string) => {
    setToasts(prev => prev.map(toast => 
      toast.id === id ? { ...toast, show: false } : toast
    ));

    // Remove from DOM after animation
    setTimeout(() => {
      setToasts(prev => prev.filter(toast => toast.id !== id));
    }, 300);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'emergency_alert':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'complaint_update':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'task_assigned':
        return <Info className="w-5 h-5 text-blue-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const getBackgroundColor = (type: string) => {
    switch (type) {
      case 'emergency_alert':
        return 'bg-red-50 border-red-200';
      case 'complaint_update':
        return 'bg-green-50 border-green-200';
      case 'task_assigned':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-white border-gray-200';
    }
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(
            'rounded-lg shadow-lg border p-4 transition-all duration-300',
            getBackgroundColor(toast.type),
            toast.show
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 translate-x-full'
          )}
        >
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              {getIcon(toast.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 mb-1">
                {toast.title}
              </p>
              <p className="text-sm text-gray-700">
                {toast.message}
              </p>
            </div>

            <button
              onClick={() => dismissToast(toast.id)}
              className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default NotificationToast;
