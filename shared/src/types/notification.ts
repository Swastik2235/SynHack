import { z } from 'zod';

export const NotificationType = z.enum([
  'complaint_update',
  'task_assigned',
  'emergency_alert',
  'system_announcement'
]);
export type NotificationType = z.infer<typeof NotificationType>;

export const NotificationChannel = z.enum(['push', 'email', 'sms']);
export type NotificationChannel = z.infer<typeof NotificationChannel>;

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  type: NotificationType,
  title: z.string().min(1),
  message: z.string().min(1),
  data: z.any(),
  channels: z.array(NotificationChannel),
  isRead: z.boolean(),
  sentAt: z.date(),
  createdAt: z.date(),
});

export type Notification = z.infer<typeof NotificationSchema>;

export const CreateNotificationSchema = NotificationSchema.omit({
  id: true,
  isRead: true,
  sentAt: true,
  createdAt: true,
});

export type CreateNotification = z.infer<typeof CreateNotificationSchema>;