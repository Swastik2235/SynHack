import type { Notification, PaginationQuery } from '../../../shared/src';
import { apiService } from './api';

interface NotificationFilters extends PaginationQuery {
  type?: string;
  isRead?: boolean;
}

interface NotificationListResponse {
  notifications: Notification[];
  total: number;
  page: number;
  totalPages: number;
}

class NotificationService {
  async getNotifications(filters?: NotificationFilters): Promise<Notification[]> {
    const response = await apiService.get<NotificationListResponse>('/notifications', filters);
    return response.notifications;
  }

  async markAsRead(notificationId: string): Promise<void> {
    return apiService.put(`/notifications/${notificationId}/read`);
  }

  async markAllAsRead(): Promise<void> {
    return apiService.put('/notifications/read-all');
  }

  async deleteNotification(notificationId: string): Promise<void> {
    return apiService.delete(`/notifications/${notificationId}`);
  }

  async getUnreadCount(): Promise<number> {
    const response = await apiService.get<{ count: number }>('/notifications/unread-count');
    return response.count;
  }

  async updateNotificationPreferences(preferences: any): Promise<void> {
    return apiService.put('/notifications/preferences', preferences);
  }

  async getNotificationPreferences(): Promise<any> {
    return apiService.get('/notifications/preferences');
  }
}

export const notificationService = new NotificationService();