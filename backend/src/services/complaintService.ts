import { Op, WhereOptions, Order } from 'sequelize';
import Complaint, { ComplaintLocation, ProofOfWork } from '../models/Complaint.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import emergencyDetectionService from './emergencyDetectionService.js';
import escalationService from './escalationService.js';
import socketService from './socketService.js';
import notificationService from './notificationService.js';
import cacheService from './cacheService.js';

export interface ComplaintFilters {
  status?: string[];
  category?: string[];
  priority?: string[];
  isEmergency?: boolean;
  assignedTo?: string;
  userId?: string;
  location?: {
    block?: string;
    floor?: number;
  };
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface ComplaintSearchOptions {
  search?: string;
  filters?: ComplaintFilters;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}

export interface ComplaintCreateData {
  userId: string;
  title: string;
  description: string;
  category: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  location: ComplaintLocation;
  attachments?: string[];
  isEmergency?: boolean;
  voiceTranscript?: string;
}

export interface ComplaintUpdateData {
  title?: string;
  description?: string;
  category?: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  location?: ComplaintLocation;
  attachments?: string[];
}

export interface ComplaintStatusUpdateData {
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'resolved' | 'rejected';
  assignedTo?: string;
  proofOfWork?: ProofOfWork;
  resolvedAt?: Date;
}

export interface ComplaintAssignmentData {
  assignedTo: string;
  estimatedResolutionTime?: number;
}

class ComplaintService {
  /**
   * Create a new complaint
   */
  async createComplaint(data: ComplaintCreateData): Promise<Complaint> {
    const complaint = await Complaint.create({
      ...data,
      priority: data.priority || 'medium',
      status: 'pending',
      isEmergency: data.isEmergency || false,
      attachments: data.attachments || [],
    });

    // Process complaint for emergency detection
    const emergencyResult = await emergencyDetectionService.processComplaintForEmergency(complaint.id);

    // If emergency detected, trigger immediate escalation
    if (emergencyResult.isEmergency) {
      await escalationService.processImmediateEscalation(complaint.id);
    }

    // Log complaint creation
    await ActivityLog.logComplaintAction(
      complaint.id,
      data.userId,
      'complaint_created',
      null,
      {
        title: complaint.title,
        category: complaint.category,
        priority: complaint.priority,
        isEmergency: complaint.isEmergency,
        emergencyDetection: emergencyResult,
      }
    );

    return complaint;
  }

  /**
   * Get complaint by ID with user details
   */
  async getComplaintById(id: string, includeUser: boolean = true): Promise<Complaint | null> {
    // Try to get from cache first
    const cacheKey = `complaint:${id}:${includeUser}`;
    const cached = await cacheService.get<Complaint>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const include = includeUser ? [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email', 'studentId', 'hostelBlock', 'roomNumber'],
      },
      {
        model: User,
        as: 'assignedWorker',
        attributes: ['id', 'name', 'email', 'role'],
        required: false,
      }
    ] : [];

    const complaint = await Complaint.findByPk(id, { include });
    
    // Cache the result for 2 minutes
    if (complaint) {
      await cacheService.set(cacheKey, complaint, { ttl: 120 });
    }

    return complaint;
  }

  /**
   * Search and filter complaints with pagination
   */
  async searchComplaints(options: ComplaintSearchOptions = {}) {
    const {
      search,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      page = 1,
      limit = 20,
    } = options;

    // Build where clause
    const whereClause: WhereOptions = {};

    // Text search
    if (search) {
      (whereClause as any)[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    // Apply filters
    if (filters.status && filters.status.length > 0) {
      whereClause.status = { [Op.in]: filters.status };
    }

    if (filters.category && filters.category.length > 0) {
      whereClause.category = { [Op.in]: filters.category };
    }

    if (filters.priority && filters.priority.length > 0) {
      whereClause.priority = { [Op.in]: filters.priority };
    }

    if (filters.isEmergency !== undefined) {
      whereClause.isEmergency = filters.isEmergency;
    }

    if (filters.assignedTo) {
      whereClause.assignedTo = filters.assignedTo;
    }

    if (filters.userId) {
      whereClause.userId = filters.userId;
    }

    if (filters.location) {
      const locationConditions: any = {};
      if (filters.location.block) {
        locationConditions['location.block'] = filters.location.block;
      }
      if (filters.location.floor !== undefined) {
        locationConditions['location.floor'] = filters.location.floor;
      }
      if (Object.keys(locationConditions).length > 0) {
        (whereClause as any)[Op.and] = Object.entries(locationConditions).map(([key, value]) => ({
          [key]: value,
        }));
      }
    }

    if (filters.dateRange) {
      whereClause.createdAt = {
        [Op.between]: [filters.dateRange.start, filters.dateRange.end],
      };
    }

    // Build order clause
    const orderClause: Order = [];
    
    // Priority ordering for emergency complaints
    if (sortBy === 'priority') {
      orderClause.push(['isEmergency', 'DESC']);
      orderClause.push(['priority', sortOrder === 'ASC' ? 'ASC' : 'DESC']);
    } else {
      orderClause.push([sortBy, sortOrder]);
    }

    // Calculate offset
    const offset = (page - 1) * limit;

    // Execute query
    const { count, rows } = await Complaint.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'studentId', 'hostelBlock', 'roomNumber'],
        },
        {
          model: User,
          as: 'assignedWorker',
          attributes: ['id', 'name', 'email', 'role'],
          required: false,
        }
      ],
      order: orderClause,
      limit,
      offset,
    });

    return {
      complaints: rows,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit),
      hasNext: page < Math.ceil(count / limit),
      hasPrev: page > 1,
    };
  }

  /**
   * Update complaint details
   */
  async updateComplaint(
    id: string,
    data: ComplaintUpdateData,
    userId: string
  ): Promise<Complaint | null> {
    const complaint = await Complaint.findByPk(id);
    if (!complaint) {
      return null;
    }

    // Store previous values for logging
    const previousValues = {
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      location: complaint.location,
      attachments: complaint.attachments,
    };

    // Update complaint
    await complaint.update(data);

    // Invalidate cache
    await cacheService.delete(`complaint:${id}:true`);
    await cacheService.delete(`complaint:${id}:false`);
    await cacheService.deletePattern('complaint:stats:*');

    // Log the update
    await ActivityLog.logComplaintAction(
      id,
      userId,
      'complaint_updated',
      previousValues,
      data
    );

    return complaint;
  }

  /**
   * Update complaint status
   */
  async updateComplaintStatus(
    id: string,
    statusData: ComplaintStatusUpdateData,
    userId: string
  ): Promise<Complaint | null> {
    const complaint = await Complaint.findByPk(id);
    if (!complaint) {
      return null;
    }

    const previousStatus = complaint.status;
    const previousAssignedTo = complaint.assignedTo;

    // Update complaint status and related fields
    const updateData: any = {
      status: statusData.status,
    };

    if (statusData.assignedTo !== undefined) {
      updateData.assignedTo = statusData.assignedTo;
    }

    if (statusData.proofOfWork) {
      updateData.proofOfWork = statusData.proofOfWork;
    }

    if (statusData.resolvedAt) {
      updateData.resolvedAt = statusData.resolvedAt;
      updateData.actualResolutionTime = complaint.getResolutionTime();
    }

    await complaint.update(updateData);

    // Invalidate cache
    await cacheService.delete(`complaint:${id}:true`);
    await cacheService.delete(`complaint:${id}:false`);
    await cacheService.deletePattern('complaint:stats:*');

    // Log status change
    await ActivityLog.logComplaintAction(
      id,
      userId,
      'complaint_status_changed',
      { status: previousStatus, assignedTo: previousAssignedTo },
      { status: statusData.status, assignedTo: statusData.assignedTo }
    );

    // Send real-time status update
    socketService.sendComplaintStatusChange(id, {
      oldStatus: previousStatus,
      newStatus: statusData.status,
      userId: complaint.userId,
      assignedTo: complaint.assignedTo,
      changedBy: userId,
    });

    // Send notification to complaint owner
    await notificationService.sendComplaintStatusUpdate(
      id,
      statusData.status,
      complaint.userId,
      { changedBy: userId }
    );

    return complaint;
  }

  /**
   * Assign complaint to a worker
   */
  async assignComplaint(
    id: string,
    assignmentData: ComplaintAssignmentData,
    userId: string
  ): Promise<Complaint | null> {
    const complaint = await Complaint.findByPk(id);
    if (!complaint) {
      return null;
    }

    // Check if complaint can be assigned
    if (!complaint.canBeAssignedTo(assignmentData.assignedTo)) {
      throw new Error('Complaint cannot be assigned in its current state');
    }

    const previousAssignedTo = complaint.assignedTo;

    // Update assignment
    const updateData: any = {
      assignedTo: assignmentData.assignedTo,
      status: 'assigned',
    };
    
    if (assignmentData.estimatedResolutionTime !== undefined) {
      updateData.estimatedResolutionTime = assignmentData.estimatedResolutionTime;
    }
    
    await complaint.update(updateData);

    // Log assignment
    await ActivityLog.logComplaintAction(
      id,
      userId,
      'complaint_assigned',
      { assignedTo: previousAssignedTo },
      { 
        assignedTo: assignmentData.assignedTo,
        estimatedResolutionTime: assignmentData.estimatedResolutionTime,
      }
    );

    // Send real-time task assignment notification
    socketService.sendTaskAssignment(assignmentData.assignedTo, {
      complaintId: id,
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      isEmergency: complaint.isEmergency,
      location: complaint.location,
      estimatedResolutionTime: assignmentData.estimatedResolutionTime,
    });

    // Send notification to worker
    await notificationService.sendTaskAssignment(
      id,
      assignmentData.assignedTo,
      assignmentData.estimatedResolutionTime
    );

    // Send complaint update to owner
    socketService.sendComplaintUpdate(id, {
      status: 'assigned',
      assignedTo: assignmentData.assignedTo,
      userId: complaint.userId,
      message: 'Your complaint has been assigned to a worker',
    });

    return complaint;
  }

  /**
   * Submit proof of work for a complaint
   */
  async submitProofOfWork(
    id: string,
    proofData: ProofOfWork,
    userId: string
  ): Promise<Complaint | null> {
    const complaint = await Complaint.findByPk(id);
    if (!complaint) {
      return null;
    }

    // Update complaint with proof of work
    await complaint.update({
      proofOfWork: proofData,
      status: 'completed',
    });

    // Log proof submission
    await ActivityLog.logComplaintAction(
      id,
      userId,
      'proof_submitted',
      null,
      {
        proofDescription: proofData.description,
        imageCount: proofData.images.length,
      }
    );

    // Send real-time proof submission notification
    socketService.sendProofSubmission(id, {
      workerId: userId,
      userId: complaint.userId,
      imageCount: proofData.images.length,
      description: proofData.description,
    });

    // Send complaint update
    socketService.sendComplaintUpdate(id, {
      status: 'completed',
      userId: complaint.userId,
      assignedTo: complaint.assignedTo,
      message: 'Work has been completed and proof submitted',
    });

    return complaint;
  }

  /**
   * Get complaint history (activity logs)
   */
  async getComplaintHistory(id: string): Promise<ActivityLog[]> {
    return await ActivityLog.findAll({
      where: { complaintId: id },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role'],
        }
      ],
      order: [['timestamp', 'DESC']],
    });
  }

  /**
   * Get complaints statistics
   */
  async getComplaintStats(filters?: ComplaintFilters) {
    // Generate cache key based on filters
    const cacheKey = `complaint:stats:${JSON.stringify(filters || {})}`;
    
    // Try to get from cache
    return await cacheService.getOrSet(
      cacheKey,
      async () => {
        const whereClause: WhereOptions = {};

        // Apply filters if provided
        if (filters?.userId) {
          whereClause.userId = filters.userId;
        }
        if (filters?.assignedTo) {
          whereClause.assignedTo = filters.assignedTo;
        }
        if (filters?.dateRange) {
          whereClause.createdAt = {
            [Op.between]: [filters.dateRange.start, filters.dateRange.end],
          };
        }

        const [
          totalComplaints,
          pendingComplaints,
          assignedComplaints,
          inProgressComplaints,
          completedComplaints,
          resolvedComplaints,
          emergencyComplaints,
          overdueComplaints,
        ] = await Promise.all([
          Complaint.count({ where: whereClause }),
          Complaint.count({ where: { ...whereClause, status: 'pending' } }),
          Complaint.count({ where: { ...whereClause, status: 'assigned' } }),
          Complaint.count({ where: { ...whereClause, status: 'in_progress' } }),
          Complaint.count({ where: { ...whereClause, status: 'completed' } }),
          Complaint.count({ where: { ...whereClause, status: 'resolved' } }),
          Complaint.count({ where: { ...whereClause, isEmergency: true } }),
          Complaint.count({
            where: {
              ...whereClause,
              status: { [Op.notIn]: ['resolved', 'rejected'] },
              estimatedResolutionTime: { [Op.not]: null } as any,
            },
          }),
        ]);

        return {
          total: totalComplaints,
          byStatus: {
            pending: pendingComplaints,
            assigned: assignedComplaints,
            inProgress: inProgressComplaints,
            completed: completedComplaints,
            resolved: resolvedComplaints,
          },
          emergency: emergencyComplaints,
          overdue: overdueComplaints,
        };
      },
      { ttl: 300 } // Cache for 5 minutes
    );
  }

  /**
   * Delete a complaint (soft delete by updating status)
   */
  async deleteComplaint(id: string, userId: string): Promise<boolean> {
    const complaint = await Complaint.findByPk(id);
    if (!complaint) {
      return false;
    }

    // Only allow deletion of pending complaints
    if (complaint.status !== 'pending') {
      throw new Error('Only pending complaints can be deleted');
    }

    await complaint.update({ status: 'rejected' });

    // Log deletion
    await ActivityLog.logComplaintAction(
      id,
      userId,
      'complaint_deleted',
      { status: complaint.status },
      { status: 'rejected' }
    );

    return true;
  }
}

export default new ComplaintService();