import React, { useState } from 'react';
import { Bell, Check, CheckCheck, Trash2, Filter, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { useNotifications } from '../contexts/NotificationContext';
import type { Notification } from '../../../shared/src';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } = useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.isRead)
    : notifications;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'complaint_update':
        return <Bell className="w-5 h-5 text-blue-500" />;
      case 'task_assigned':
        return <AlertCircle className="w-5 h-5 text-purple-500" />;
      case 'emergency_alert':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'system_announcement':
        return <Bell className="w-5 h-5 text-gray-500" />;
      default:
        return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatDate = (date: string | Date) => {
    const now = new Date();
    const notificationDate = new Date(date);
    const diffMs = now.getTime() - notificationDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return notificationDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: notificationDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const handleMarkAsRead = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    markAsRead(notificationId);
  };

  const handleRemove = (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    removeNotification(notificationId);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-600">
            {unreadCount > 0 
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'All caught up!'
            }
          </p>
        </div>

        {notifications.length > 0 && unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="btn-secondary flex items-center space-x-2"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All as Read</span>
          </button>
        )}
      </div>

      {/* Filters */}
      {notifications.length > 0 && (
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filter:</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setFilter('all')}
                className={clsx(
                  'px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                  filter === 'all'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                All ({notifications.length})
              </button>
              
              <button
                onClick={() => setFilter('unread')}
                className={clsx(
                  'px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                  filter === 'unread'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                Unread ({unreadCount})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={
              filter === 'unread'
                ? 'All your notifications have been read.'
                : "You'll receive notifications here when there are updates to your complaints."
            }
          />
        ) : (
          filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className={clsx(
                'bg-white rounded-lg shadow border transition-all',
                notification.isRead
                  ? 'border-gray-200'
                  : 'border-blue-200 bg-blue-50'
              )}
            >
              <div className="p-4">
                <div className="flex items-start space-x-4">
                  {/* Icon */}
                  <div className={clsx(
                    'p-2 rounded-lg flex-shrink-0',
                    notification.isRead ? 'bg-gray-100' : 'bg-white'
                  )}>
                    {getNotificationIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className={clsx(
                        'text-sm font-semibold',
                        notification.isRead ? 'text-gray-900' : 'text-gray-900'
                      )}>
                        {notification.title}
                      </h3>
                      
                      <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                        {formatDate(notification.createdAt)}
                      </span>
                    </div>
                    
                    <p className={clsx(
                      'text-sm',
                      notification.isRead ? 'text-gray-600' : 'text-gray-700'
                    )}>
                      {notification.message}
                    </p>

                    {/* Actions */}
                    <div className="flex items-center space-x-3 mt-3">
                      {!notification.isRead && (
                        <button
                          onClick={(e) => handleMarkAsRead(notification.id, e)}
                          className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Mark as read</span>
                        </button>
                      )}
                      
                      <button
                        onClick={(e) => handleRemove(notification.id, e)}
                        className="text-xs text-gray-500 hover:text-red-600 font-medium flex items-center space-x-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Unread Indicator */}
                  {!notification.isRead && (
                    <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
