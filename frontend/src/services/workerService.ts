import type { Complaint, ComplaintStatus, PaginationQuery } from '../../../shared/src';
import { apiService } from './api';

interface WorkerTaskFilters extends PaginationQuery {
  status?: ComplaintStatus;
  priority?: string;
  startDate?: string;
  endDate?: string;
}

interface WorkerTaskListResponse {
  complaints: Complaint[];
  total: number;
  page: number;
  totalPages: number;
}

interface ProofOfWorkSubmission {
  images: string[];
  description: string;
}

interface WorkerStats {
  totalAssigned: number;
  inProgress: number;
  completed: number;
  averageCompletionTime: number;
  performanceRating: number;
}

class WorkerService {
  /**
   * Get tasks assigned to the current worker
   */
  async getAssignedTasks(filters?: WorkerTaskFilters): Promise<WorkerTaskListResponse> {
    return apiService.get<WorkerTaskListResponse>('/complaints', {
      ...filters,
      assignedToMe: true,
    });
  }

  /**
   * Update task status
   */
  async updateTaskStatus(complaintId: string, status: ComplaintStatus): Promise<Complaint> {
    return apiService.patch<Complaint>(`/complaints/${complaintId}/status`, { status });
  }

  /**
   * Upload proof of work images
   */
  async uploadProofImages(files: File[], onProgress?: (progress: number) => void): Promise<string[]> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const response = await fetch(
      `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/complaints/upload/proof`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
        },
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error('Failed to upload proof images');
    }

    const result = await response.json();
    return result.data.files.map((file: any) => file.url);
  }

  /**
   * Submit proof of work for a task
   */
  async submitProofOfWork(
    complaintId: string,
    proof: ProofOfWorkSubmission
  ): Promise<Complaint> {
    return apiService.post<Complaint>(`/complaints/${complaintId}/proof`, proof);
  }

  /**
   * Get worker performance statistics
   */
  async getWorkerStats(): Promise<WorkerStats> {
    return apiService.get<WorkerStats>('/complaints/stats');
  }

  /**
   * Get task history for the worker
   */
  async getTaskHistory(filters?: WorkerTaskFilters): Promise<WorkerTaskListResponse> {
    return apiService.get<WorkerTaskListResponse>('/complaints', {
      ...filters,
      assignedToMe: true,
      includeCompleted: true,
    });
  }
}

export const workerService = new WorkerService();
