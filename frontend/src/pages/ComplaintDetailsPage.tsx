import React, { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  User, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Paperclip,
  Download,
  Mic,
  RefreshCw
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Complaint } from '../../../shared/src';
import { complaintService } from '../services/complaintService';
import { useComplaintUpdates } from '../hooks/useComplaintUpdates';
import LoadingSpinner from '../components/LoadingSpinner';

const ComplaintDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const successMessage = location.state?.message;

  const {
    data: complaintData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['complaint', id],
    queryFn: () => complaintService.getComplaintById(id!),
    enabled: !!id,
  });

  useEffect(() => {
    if (complaintData) {
      setComplaint(complaintData);
    }
  }, [complaintData]);

  // Listen for real-time updates using custom hook
  useComplaintUpdates({
    complaintId: id,
    autoSubscribe: true,
    onUpdate: (data) => {
      console.log('Complaint update received:', data);
      // Refetch to get latest data
      refetch();
    },
    onStatusChange: (data) => {
      console.log('Status changed:', data);
      // Update local state immediately for better UX
      if (complaint) {
        setComplaint({ ...complaint, status: data.newStatus as any });
      }
      // Then refetch for complete data
      refetch();
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'assigned':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'resolved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'text-green-600 bg-green-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'high':
        return 'text-orange-600 bg-orange-50';
      case 'critical':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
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

  if (error || !complaint) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load complaint</h3>
        <p className="text-gray-600 mb-4">There was an error loading the complaint details.</p>
        <div className="flex items-center justify-center space-x-4">
          <button onClick={() => refetch()} className="btn-primary">
            Try Again
          </button>
          <Link to="/dashboard" className="btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Link
        to="/dashboard"
        className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Link>

      {/* Success Message */}
      {successMessage && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-3">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <p className="text-sm text-green-800">{successMessage}</p>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{complaint.title}</h1>
              
              {complaint.isEmergency && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-200">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  Emergency
                </span>
              )}
              
              {complaint.voiceTranscript && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 border border-purple-200">
                  <Mic className="w-4 h-4 mr-1" />
                  Voice Complaint
                </span>
              )}
            </div>
            
            <p className="text-sm text-gray-600">Complaint ID: {complaint.id}</p>
          </div>

          <button
            onClick={() => refetch()}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>

        {/* Status and Priority */}
        <div className="flex items-center space-x-4">
          <span
            className={clsx(
              'inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border',
              getStatusColor(complaint.status)
            )}
          >
            <span className="capitalize">{complaint.status.replace('_', ' ')}</span>
          </span>
          
          <span className={clsx('inline-flex items-center px-3 py-1 rounded-lg text-sm font-medium capitalize', getPriorityColor(complaint.priority))}>
            {complaint.priority} Priority
          </span>
          
          <span className="inline-flex items-center px-3 py-1 rounded-lg text-sm font-medium bg-gray-100 text-gray-800">
            {complaint.category.charAt(0).toUpperCase() + complaint.category.slice(1)}
          </span>
        </div>
      </div>

      {/* Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Description */}
        <div className="bg-white rounded-lg shadow p-6 md:col-span-2">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Description</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{complaint.description}</p>
        </div>

        {/* Voice Transcript */}
        {complaint.voiceTranscript && (
          <div className="bg-purple-50 rounded-lg border border-purple-200 p-6 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Mic className="w-5 h-5 text-purple-600" />
              <h2 className="text-lg font-semibold text-purple-900">Voice Transcript</h2>
            </div>
            <p className="text-purple-800 whitespace-pre-wrap">{complaint.voiceTranscript}</p>
          </div>
        )}

        {/* Location */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <MapPin className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Location</h2>
          </div>
          <div className="space-y-2 text-sm text-gray-700">
            <p><span className="font-medium">Block:</span> {complaint.location.block}</p>
            <p><span className="font-medium">Floor:</span> {complaint.location.floor}</p>
            {complaint.location.room && (
              <p><span className="font-medium">Room:</span> {complaint.location.room}</p>
            )}
            {complaint.location.area && (
              <p><span className="font-medium">Area:</span> {complaint.location.area}</p>
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center space-x-2 mb-4">
            <Calendar className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Timeline</h2>
          </div>
          <div className="space-y-3 text-sm text-gray-700">
            <div className="flex items-start space-x-2">
              <Clock className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <p className="font-medium">Created</p>
                <p className="text-gray-600">{formatDate(complaint.createdAt)}</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-2">
              <Clock className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <p className="font-medium">Last Updated</p>
                <p className="text-gray-600">{formatDate(complaint.updatedAt)}</p>
              </div>
            </div>
            
            {complaint.resolvedAt && (
              <div className="flex items-start space-x-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">Resolved</p>
                  <p className="text-gray-600">{formatDate(complaint.resolvedAt)}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Attachments */}
        {complaint.attachments.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Paperclip className="w-5 h-5 text-gray-600" />
              <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {complaint.attachments.map((attachment, index) => (
                <div key={index} className="relative group">
                  <img
                    src={attachment}
                    alt={`Attachment ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg border border-gray-200"
                  />
                  <a
                    href={attachment}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-lg flex items-center justify-center transition-all"
                  >
                    <Download className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Proof of Work */}
        {complaint.proofOfWork && (
          <div className="bg-green-50 rounded-lg border border-green-200 p-6 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <h2 className="text-lg font-semibold text-green-900">Proof of Work</h2>
            </div>
            <p className="text-sm text-green-800 mb-4">{complaint.proofOfWork.description}</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {complaint.proofOfWork.images.map((image, index) => (
                <div key={index} className="relative group">
                  <img
                    src={image}
                    alt={`Proof ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg border border-green-300"
                  />
                  <a
                    href={image}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded-lg flex items-center justify-center transition-all"
                  >
                    <Download className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </div>
              ))}
            </div>
            <p className="text-xs text-green-700 mt-4">
              Submitted on {formatDate(complaint.proofOfWork.submittedAt)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintDetailsPage;