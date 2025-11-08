import type { Complaint, CreateComplaint, ComplaintStatus, PaginationQuery } from '../../../shared/src';
import { apiService } from './api';

interface ComplaintFilters extends PaginationQuery {
  status?: ComplaintStatus;
  category?: string;
  priority?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

interface ComplaintListResponse {
  complaints: Complaint[];
  total: number;
  page: number;
  totalPages: number;
}

class ComplaintService {
  async createComplaint(complaint: CreateComplaint): Promise<Complaint> {
    return apiService.post<Complaint>('/complaints', complaint);
  }

  async getComplaints(filters?: ComplaintFilters): Promise<ComplaintListResponse> {
    return apiService.get<ComplaintListResponse>('/complaints', filters);
  }

  async getComplaintById(id: string): Promise<Complaint> {
    return apiService.get<Complaint>(`/complaints/${id}`);
  }

  async updateComplaintStatus(id: string, status: ComplaintStatus): Promise<Complaint> {
    return apiService.put<Complaint>(`/complaints/${id}/status`, { status });
  }

  async uploadAttachment(complaintId: string, file: File, onProgress?: (progress: number) => void): Promise<string> {
    const response = await apiService.uploadFile(`/complaints/${complaintId}/attachments`, file, onProgress);
    return response.url;
  }

  async deleteAttachment(complaintId: string, attachmentUrl: string): Promise<void> {
    return apiService.delete(`/complaints/${complaintId}/attachments?url=${encodeURIComponent(attachmentUrl)}`);
  }

  async getComplaintHistory(id: string): Promise<any[]> {
    return apiService.get<any[]>(`/complaints/${id}/history`);
  }

  async createVoiceComplaint(audioBlob: Blob, metadata: Partial<CreateComplaint>): Promise<Complaint> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'voice-complaint.wav');
    formData.append('metadata', JSON.stringify(metadata));

    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/complaints/voice`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to create voice complaint');
    }

    const result = await response.json();
    return result.data;
  }
}

export const complaintService = new ComplaintService();