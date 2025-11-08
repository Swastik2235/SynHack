import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { X, User, Loader } from 'lucide-react';
import type { Complaint, User as UserType } from '../../../shared/src';
import { adminService } from '../services/adminService';
import LoadingSpinner from './LoadingSpinner';

interface AssignWorkerModalProps {
  complaint: Complaint;
  onClose: () => void;
  onAssigned: () => void;
}

const AssignWorkerModal: React.FC<AssignWorkerModalProps> = ({ complaint, onClose, onAssigned }) => {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');

  const { data: workers, isLoading } = useQuery({
    queryKey: ['workers'],
    queryFn: () => adminService.getAllWorkers(),
  });

  const assignMutation = useMutation({
    mutationFn: (workerId: string) => adminService.assignComplaint(complaint.id, workerId),
    onSuccess: () => {
      onAssigned();
    },
    onError: (error) => {
      console.error('Failed to assign worker:', error);
      alert('Failed to assign worker. Please try again.');
    },
  });

  const handleAssign = () => {
    if (!selectedWorkerId) {
      alert('Please select a worker');
      return;
    }
    assignMutation.mutate(selectedWorkerId);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Assign Worker</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={assignMutation.isPending}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Complaint Details</h3>
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <p className="font-medium text-gray-900">{complaint.title}</p>
              <p className="text-gray-600 text-xs mt-1">
                {complaint.location.block} - Floor {complaint.location.floor}
              </p>
              <p className="text-gray-600 text-xs">
                Category: {complaint.category} | Priority: {complaint.priority}
              </p>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Worker
            </label>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner />
              </div>
            ) : workers && workers.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {workers.map((worker) => (
                  <label
                    key={worker.id}
                    className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="worker"
                      value={worker.id}
                      checked={selectedWorkerId === worker.id}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-900">{worker.name}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {worker.email} | {worker.phone}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <User className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No workers available</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              disabled={assignMutation.isPending}
            >
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={!selectedWorkerId || assignMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {assignMutation.isPending && <Loader className="w-4 h-4 animate-spin" />}
              <span>{assignMutation.isPending ? 'Assigning...' : 'Assign Worker'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignWorkerModal;
