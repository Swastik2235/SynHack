import type { Complaint, User, ComplaintStatus } from '../../../shared/src';
import { apiService } from './api';

interface AdminComplaintFilters {
  status?: ComplaintStatus;
  category?: string;
  priority?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  assignedTo?: string;
  isEmergency?: boolean;
  page?: number;
  limit?: number;
}

interface ComplaintListResponse {
  complaints: Complaint[];
  total: number;
  page: number;
  totalPages: number;
}

interface WorkerPerformance {
  workerId: string;
  workerName: string;
  totalAssigned: number;
  completed: number;
  pending: number;
  averageCompletionTime: number;
  rating: number;
}

interface ComplaintStats {
  total: number;
  pending: number;
  assigned: number;
  inProgress: number;
  completed: number;
  resolved: number;
  rejected: number;
  emergency: number;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  averageResolutionTime: number;
}

interface ProofReview {
  approved: boolean;
  feedback?: string;
}

class AdminService {
  async getAllComplaints(filters?: AdminComplaintFilters): Promise<ComplaintListResponse> {
    return apiService.get<ComplaintListResponse>('/admin/complaints', filters);
  }

  async assignComplaint(complaintId: string, workerId: string): Promise<Complaint> {
    return apiService.put<Complaint>(`/admin/complaints/${complaintId}/assign`, { workerId });
  }

  async reviewProofOfWork(complaintId: string, review: ProofReview): Promise<Complaint> {
    return apiService.put<Complaint>(`/admin/complaints/${complaintId}/proof/review`, review);
  }

  async getComplaintStats(startDate?: string, endDate?: string): Promise<ComplaintStats> {
    return apiService.get<ComplaintStats>('/admin/stats/complaints', { startDate, endDate });
  }

  async getWorkerPerformance(): Promise<WorkerPerformance[]> {
    return apiService.get<WorkerPerformance[]>('/admin/stats/workers');
  }

  async getAllWorkers(): Promise<User[]> {
    return apiService.get<User[]>('/admin/users?role=worker');
  }

  async getAllUsers(role?: string): Promise<User[]> {
    return apiService.get<User[]>('/admin/users', { role });
  }

  async createUser(userData: Partial<User>): Promise<User> {
    return apiService.post<User>('/admin/users', userData);
  }

  async updateUser(userId: string, userData: Partial<User>): Promise<User> {
    return apiService.put<User>(`/admin/users/${userId}`, userData);
  }

  async deleteUser(userId: string): Promise<void> {
    return apiService.delete(`/admin/users/${userId}`);
  }

  async toggleUserStatus(userId: string, isActive: boolean): Promise<User> {
    return apiService.put<User>(`/admin/users/${userId}/status`, { isActive });
  }
}

export const adminService = new AdminService();
