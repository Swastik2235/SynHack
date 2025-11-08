import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  User, 
  Calendar,
  Paperclip,
  Mic
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Complaint } from '../../../shared/src';

interface ComplaintCardProps {
  complaint: Complaint;
}

const ComplaintCard: React.FC<ComplaintCardProps> = ({ complaint }) => {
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
        return 'text-green-600';
      case 'medium':
        return 'text-yellow-600';
      case 'high':
        return 'text-orange-600';
      case 'critical':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'assigned':
      case 'in_progress':
        return <User className="w-4 h-4" />;
      case 'completed':
      case 'resolved':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  return (
    <Link
      to={`/complaint/${complaint.id}`}
      className="block bg-white rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200 hover:border-gray-300"
    >
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
                {complaint.title}
              </h3>
              
              {complaint.isEmergency && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Emergency
                </span>
              )}
              
              {complaint.voiceTranscript && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
                  <Mic className="w-3 h-3 mr-1" />
                  Voice
                </span>
              )}
            </div>
            
            <p className="text-gray-600 text-sm line-clamp-2 mb-3">
              {complaint.description}
            </p>
          </div>

          <div className="flex flex-col items-end space-y-2 ml-4">
            <span
              className={clsx(
                'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border',
                getStatusColor(complaint.status)
              )}
            >
              {getStatusIcon(complaint.status)}
              <span className="ml-1 capitalize">{complaint.status.replace('_', ' ')}</span>
            </span>
            
            <span className={clsx('text-xs font-medium capitalize', getPriorityColor(complaint.priority))}>
              {complaint.priority} Priority
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <MapPin className="w-4 h-4" />
              <span>
                Block {complaint.location.block}, Floor {complaint.location.floor}
                {complaint.location.room && `, Room ${complaint.location.room}`}
              </span>
            </div>
            
            <div className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(complaint.createdAt)}</span>
            </div>
            
            {complaint.attachments.length > 0 && (
              <div className="flex items-center space-x-1">
                <Paperclip className="w-4 h-4" />
                <span>{complaint.attachments.length} attachment{complaint.attachments.length > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>

          <div className="text-xs text-gray-500">
            ID: {complaint.id.slice(-8)}
          </div>
        </div>

        {/* Category Badge */}
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800">
            {complaint.category.charAt(0).toUpperCase() + complaint.category.slice(1)}
          </span>
          
          {complaint.resolvedAt && (
            <span className="text-xs text-green-600 font-medium">
              Resolved on {formatDate(complaint.resolvedAt)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ComplaintCard;