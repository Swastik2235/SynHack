import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  Image as ImageIcon,
  Calendar,
  User,
  MapPin,
  AlertTriangle
} from 'lucide-react';
import { complaintService } from '../services/complaintService';
import { adminService } from '../services/adminService';
import LoadingSpinner from '../components/LoadingSpinner';

const ProofReviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [selectedImages, setSelectedImages] = useState<number>(0);

  const { data: complaint, isLoading } = useQuery({
    queryKey: ['complaint', id],
    queryFn: () => complaintService.getComplaintById(id!),
    enabled: !!id,
  });

  const approveMutation = useMutation({
    mutationFn: () => adminService.reviewProofOfWork(id!, { approved: true, feedback }),
    onSuccess: () => {
      alert('Proof of work approved successfully!');
      navigate('/admin/dashboard');
    },
    onError: () => {
      alert('Failed to approve proof of work. Please try again.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => adminService.reviewProofOfWork(id!, { approved: false, feedback }),
    onSuccess: () => {
      alert('Proof of work rejected. Worker has been notified.');
      navigate('/admin/dashboard');
    },
    onError: () => {
      alert('Failed to reject proof of work. Please try again.');
    },
  });

  const handleApprove = () => {
    if (window.confirm('Are you sure you want to approve this work?')) {
      approveMutation.mutate();
    }
  };

  const handleReject = () => {
    if (!feedback.trim()) {
      alert('Please provide feedback explaining why the work is being rejected.');
      return;
    }
    if (window.confirm('Are you sure you want to reject this work? The worker will be notified.')) {
      rejectMutation.mutate();
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!complaint || !complaint.proofOfWork) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-yellow-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No Proof of Work Found</h3>
        <p className="text-gray-600 mb-4">This complaint does not have proof of work submitted yet.</p>
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="btn-primary"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const proofImages = complaint.proofOfWork.images;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Review Proof of Work</h1>
          <p className="text-gray-600">Verify the completed work and provide feedback</p>
        </div>
      </div>

      {/* Complaint Details */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Complaint Details</h2>
        
        <div className="space-y-3">
          <div>
            <span className="text-sm font-medium text-gray-700">Title:</span>
            <p className="text-gray-900">{complaint.title}</p>
          </div>
          
          <div>
            <span className="text-sm font-medium text-gray-700">Description:</span>
            <p className="text-gray-900">{complaint.description}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm font-medium text-gray-700">Category:</span>
              <p className="text-gray-900 capitalize">{complaint.category}</p>
            </div>
            
            <div>
              <span className="text-sm font-medium text-gray-700">Priority:</span>
              <p className="text-gray-900 capitalize">{complaint.priority}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-1 text-gray-600">
            <MapPin className="w-4 h-4" />
            <span className="text-sm">
              Block {complaint.location.block}, Floor {complaint.location.floor}
              {complaint.location.room && `, Room ${complaint.location.room}`}
            </span>
          </div>
          
          <div className="flex items-center space-x-1 text-gray-600">
            <Calendar className="w-4 h-4" />
            <span className="text-sm">Filed on {formatDate(complaint.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Proof of Work */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Submitted Proof</h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>Submitted on {formatDate(complaint.proofOfWork.submittedAt)}</span>
          </div>
        </div>

        {/* Worker Description */}
        <div className="mb-6">
          <span className="text-sm font-medium text-gray-700">Worker's Description:</span>
          <p className="text-gray-900 mt-1 p-3 bg-gray-50 rounded-lg">
            {complaint.proofOfWork.description}
          </p>
        </div>

        {/* Images */}
        <div>
          <span className="text-sm font-medium text-gray-700 mb-3 block">
            Proof Images ({proofImages.length})
          </span>
          
          {proofImages.length > 0 ? (
            <div className="space-y-4">
              {/* Main Image Display */}
              <div className="relative bg-gray-100 rounded-lg overflow-hidden" style={{ height: '400px' }}>
                <img
                  src={proofImages[selectedImages]}
                  alt={`Proof ${selectedImages + 1}`}
                  className="w-full h-full object-contain"
                />
              </div>
              
              {/* Thumbnail Gallery */}
              {proofImages.length > 1 && (
                <div className="grid grid-cols-6 gap-2">
                  {proofImages.map((image, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImages(idx)}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                        selectedImages === idx
                          ? 'border-blue-500 ring-2 ring-blue-200'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <img
                        src={image}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <ImageIcon className="w-12 h-12 mx-auto text-gray-300 mb-2" />
              <p className="text-gray-500">No images submitted</p>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Admin Feedback</h2>
        
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Provide feedback about the completed work (required for rejection)..."
          rows={4}
          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        
        <p className="text-xs text-gray-500 mt-2">
          This feedback will be sent to the worker and resident.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end space-x-4 pb-8">
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          disabled={approveMutation.isPending || rejectMutation.isPending}
        >
          Cancel
        </button>
        
        <button
          onClick={handleReject}
          disabled={approveMutation.isPending || rejectMutation.isPending}
          className="px-6 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          <XCircle className="w-4 h-4" />
          <span>{rejectMutation.isPending ? 'Rejecting...' : 'Reject Work'}</span>
        </button>
        
        <button
          onClick={handleApprove}
          disabled={approveMutation.isPending || rejectMutation.isPending}
          className="px-6 py-2.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          <CheckCircle className="w-4 h-4" />
          <span>{approveMutation.isPending ? 'Approving...' : 'Approve Work'}</span>
        </button>
      </div>
    </div>
  );
};

export default ProofReviewPage;
