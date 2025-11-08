import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import redisClient from '../config/redis.js';

export interface SocketUser {
  id: string;
  socketId: string;
  userId: string;
  role: string;
  connectedAt: Date;
}

class SocketService {
  private io: SocketIOServer | null = null;
  private connectedUsers: Map<string, SocketUser> = new Map();
  private userSockets: Map<string, Set<string>> = new Map(); // userId -> Set of socketIds

  /**
   * Initialize Socket.IO server
   */
  initialize(server: HTTPServer): void {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    });

    this.setupMiddleware();
    this.setupEventHandlers();

    console.log('✅ Socket.IO server initialized');
  }

  /**
   * Setup authentication middleware
   */
  private setupMiddleware(): void {
    if (!this.io) return;

    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        const user = await User.findByPk(decoded.userId);

        if (!user || !user.isActive) {
          return next(new Error('Invalid or inactive user'));
        }

        socket.data.user = {
          id: user.id,
          role: user.role,
          name: user.name,
          email: user.email,
        };

        next();
      } catch (error) {
        next(new Error('Authentication failed'));
      }
    });
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket) => {
      this.handleConnection(socket);
      this.handleDisconnection(socket);
      this.handleNotificationEvents(socket);
      this.handleRoomEvents(socket);
    });
  }

  /**
   * Handle new socket connection
   */
  private handleConnection(socket: any): void {
    const user = socket.data.user;
    const socketUser: SocketUser = {
      id: socket.id,
      socketId: socket.id,
      userId: user.id,
      role: user.role,
      connectedAt: new Date(),
    };

    // Store connection
    this.connectedUsers.set(socket.id, socketUser);
    
    // Add to user sockets map
    if (!this.userSockets.has(user.id)) {
      this.userSockets.set(user.id, new Set());
    }
    this.userSockets.get(user.id)!.add(socket.id);

    // Join role-based rooms
    socket.join(`role:${user.role}`);
    
    // Join user-specific room
    socket.join(`user:${user.id}`);

    // Store connection in Redis for scaling
    this.storeConnectionInRedis(socketUser);

    console.log(`🔌 User ${user.name} (${user.role}) connected: ${socket.id}`);

    // Send connection confirmation
    socket.emit('connected', {
      message: 'Successfully connected to notification service',
      userId: user.id,
      role: user.role,
      timestamp: new Date(),
    });

    // Send any pending notifications
    this.sendPendingNotifications(user.id);
  }

  /**
   * Handle socket disconnection
   */
  private handleDisconnection(socket: any): void {
    socket.on('disconnect', () => {
      const socketUser = this.connectedUsers.get(socket.id);
      
      if (socketUser) {
        // Remove from user sockets map
        const userSockets = this.userSockets.get(socketUser.userId);
        if (userSockets) {
          userSockets.delete(socket.id);
          if (userSockets.size === 0) {
            this.userSockets.delete(socketUser.userId);
          }
        }

        // Remove connection
        this.connectedUsers.delete(socket.id);
        
        // Remove from Redis
        this.removeConnectionFromRedis(socketUser);

        console.log(`🔌 User ${socketUser.userId} disconnected: ${socket.id}`);
      }
    });
  }

  /**
   * Handle notification-related events
   */
  private handleNotificationEvents(socket: any): void {
    // Mark notification as read
    socket.on('notification:read', async (data: { notificationId: string }) => {
      try {
        const user = socket.data.user;
        // This would integrate with notification service
        socket.emit('notification:read:success', {
          notificationId: data.notificationId,
          timestamp: new Date(),
        });
      } catch (error) {
        socket.emit('notification:read:error', {
          error: 'Failed to mark notification as read',
          timestamp: new Date(),
        });
      }
    });

    // Get unread count
    socket.on('notification:unread-count', async () => {
      try {
        const user = socket.data.user;
        // This would integrate with notification service
        const count = 0; // Placeholder
        socket.emit('notification:unread-count:response', {
          count,
          timestamp: new Date(),
        });
      } catch (error) {
        socket.emit('notification:unread-count:error', {
          error: 'Failed to get unread count',
          timestamp: new Date(),
        });
      }
    });
  }

  /**
   * Handle room-related events
   */
  private handleRoomEvents(socket: any): void {
    // Join complaint-specific room for updates
    socket.on('complaint:subscribe', (data: { complaintId: string }) => {
      socket.join(`complaint:${data.complaintId}`);
      socket.emit('complaint:subscribed', {
        complaintId: data.complaintId,
        timestamp: new Date(),
      });
    });

    // Leave complaint-specific room
    socket.on('complaint:unsubscribe', (data: { complaintId: string }) => {
      socket.leave(`complaint:${data.complaintId}`);
      socket.emit('complaint:unsubscribed', {
        complaintId: data.complaintId,
        timestamp: new Date(),
      });
    });
  }

  /**
   * Send notification to specific user
   */
  sendToUser(userId: string, notification: any): void {
    if (!this.io) return;

    const userSockets = this.userSockets.get(userId);
    if (userSockets && userSockets.size > 0) {
      userSockets.forEach(socketId => {
        this.io!.to(socketId).emit('notification', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data,
          priority: notification.priority,
          timestamp: notification.createdAt,
        });
      });
    }
  }

  /**
   * Send notification to users by role
   */
  sendToRole(role: string, notification: any): void {
    if (!this.io) return;

    this.io.to(`role:${role}`).emit('notification', {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      data: notification.data,
      priority: notification.priority,
      timestamp: notification.createdAt,
    });
  }

  /**
   * Send emergency alert to all connected users
   */
  sendEmergencyAlert(alert: any): void {
    if (!this.io) return;

    this.io.emit('emergency-alert', {
      id: alert.id,
      title: alert.title,
      message: alert.message,
      priority: alert.priority,
      location: alert.data?.location,
      emergencyType: alert.data?.emergencyType,
      timestamp: alert.createdAt,
    });
  }

  /**
   * Send complaint update to subscribers and relevant users
   */
  sendComplaintUpdate(complaintId: string, update: any): void {
    if (!this.io) return;

    // Send to complaint subscribers
    this.io.to(`complaint:${complaintId}`).emit('complaint-update', {
      complaintId,
      status: update.status,
      message: update.message,
      timestamp: new Date(),
      ...update,
    });

    // Also send to complaint owner and assigned worker if specified
    if (update.userId) {
      this.sendToUser(update.userId, {
        type: 'complaint_update',
        complaintId,
        ...update,
      });
    }

    if (update.assignedTo) {
      this.sendToUser(update.assignedTo, {
        type: 'complaint_update',
        complaintId,
        ...update,
      });
    }
  }

  /**
   * Send task assignment notification in real-time
   */
  sendTaskAssignment(workerId: string, taskData: any): void {
    if (!this.io) return;

    this.sendToUser(workerId, {
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `You have been assigned a new ${taskData.priority} priority task`,
      data: taskData,
      timestamp: new Date(),
    });

    // Also emit to worker role room for dashboard updates
    this.io.to(`role:worker`).emit('task-assignment', {
      workerId,
      taskData,
      timestamp: new Date(),
    });
  }

  /**
   * Send complaint status change in real-time
   */
  sendComplaintStatusChange(complaintId: string, statusData: any): void {
    if (!this.io) return;

    // Emit to complaint room
    this.io.to(`complaint:${complaintId}`).emit('complaint-status-changed', {
      complaintId,
      oldStatus: statusData.oldStatus,
      newStatus: statusData.newStatus,
      changedBy: statusData.changedBy,
      timestamp: new Date(),
    });

    // Notify complaint owner
    if (statusData.userId) {
      this.sendToUser(statusData.userId, {
        type: 'complaint_status_changed',
        complaintId,
        status: statusData.newStatus,
        message: `Your complaint status changed to ${statusData.newStatus}`,
        timestamp: new Date(),
      });
    }

    // Notify assigned worker
    if (statusData.assignedTo) {
      this.sendToUser(statusData.assignedTo, {
        type: 'complaint_status_changed',
        complaintId,
        status: statusData.newStatus,
        message: `Task status changed to ${statusData.newStatus}`,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Broadcast proof of work submission
   */
  sendProofSubmission(complaintId: string, proofData: any): void {
    if (!this.io) return;

    // Notify admins about proof submission
    this.sendToRole('admin', {
      type: 'proof_submitted',
      title: 'Proof of Work Submitted',
      message: `Worker has submitted proof for complaint ${complaintId}`,
      data: {
        complaintId,
        workerId: proofData.workerId,
        imageCount: proofData.imageCount,
      },
      timestamp: new Date(),
    });

    // Notify complaint owner
    if (proofData.userId) {
      this.sendToUser(proofData.userId, {
        type: 'proof_submitted',
        title: 'Work Completed',
        message: 'Worker has completed your complaint and submitted proof',
        data: { complaintId },
        timestamp: new Date(),
      });
    }
  }

  /**
   * Broadcast system announcement
   */
  broadcastAnnouncement(announcement: any): void {
    if (!this.io) return;

    this.io.emit('system-announcement', {
      title: announcement.title,
      message: announcement.message,
      type: announcement.type,
      timestamp: new Date(),
    });
  }

  /**
   * Get connected users count
   */
  getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Get connected users by role
   */
  getConnectedUsersByRole(role: string): SocketUser[] {
    return Array.from(this.connectedUsers.values()).filter(user => user.role === role);
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId);
  }

  /**
   * Store connection in Redis for scaling
   * TEMPORARILY DISABLED FOR DEMO - See REDIS_WORKAROUND.md
   */
  private async storeConnectionInRedis(socketUser: SocketUser): Promise<void> {
    try {
      // Redis storage disabled for demo mode
      // In production, this enables horizontal scaling
      console.log(`📝 Connection tracked in-memory: ${socketUser.socketId}`);
      
      // const key = `socket:${socketUser.socketId}`;
      // await redisClient.hSet(key, {
      //   userId: socketUser.userId,
      //   role: socketUser.role,
      //   connectedAt: socketUser.connectedAt.toISOString(),
      // });
      // await redisClient.expire(key, 3600);
      // const userKey = `user_sockets:${socketUser.userId}`;
      // await redisClient.sAdd(userKey, socketUser.socketId);
      // await redisClient.expire(userKey, 3600);
    } catch (error) {
      console.error('Failed to store socket connection in Redis:', error);
    }
  }

  /**
   * Remove connection from Redis
   * TEMPORARILY DISABLED FOR DEMO - See REDIS_WORKAROUND.md
   */
  private async removeConnectionFromRedis(socketUser: SocketUser): Promise<void> {
    try {
      // Redis removal disabled for demo mode
      console.log(`📝 Connection removed from memory: ${socketUser.socketId}`);
      
      // const key = `socket:${socketUser.socketId}`;
      // await redisClient.del(key);
      // const userKey = `user_sockets:${socketUser.userId}`;
      // await redisClient.sRem(userKey, socketUser.socketId);
    } catch (error) {
      console.error('Failed to remove socket connection from Redis:', error);
    }
  }

  /**
   * Send pending notifications to newly connected user
   */
  private async sendPendingNotifications(userId: string): Promise<void> {
    try {
      // This would integrate with notification service to get unread notifications
      // For now, just emit a welcome message
      const userSockets = this.userSockets.get(userId);
      if (userSockets && userSockets.size > 0) {
        userSockets.forEach(socketId => {
          this.io!.to(socketId).emit('welcome', {
            message: 'Welcome to VNIT Hostel Grievance System',
            timestamp: new Date(),
          });
        });
      }
    } catch (error) {
      console.error('Failed to send pending notifications:', error);
    }
  }
}

export default new SocketService();