import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  MapPin, 
  Calendar, 
  AlertTriangle, 
  User, 
  CheckCircle,
  Clock,
  Mic,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Complaint } from '../../../shared/src';
import AssignWorkerModal from './AssignWorkerModal';

interface AdminComplaintRowProps {
  complaint: Complaint;
  onUpdate: () => void;
}

const AdminComplaintRow: React.FC<AdminComplaintRowProps> = ({ complaint, onUpdate }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <>
      <div className={clsx(
        'p-4 hover:bg-gray-50 transition-colors',
        complaint.isEmergency && 'bg-red-50 border-l-4 border-red-500'
      )}>
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-3 mb-2">
              {complaint.isEmergency && (
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 animate-pulse" />
              )}
              
              <Link
                to={`/admin/complaint/${complaint.id}`}
                className="text-base font-semibold text-gray-900 hover:text-blue-600 truncate"
              >
                {complaint.title}
              </Link>
              
              {complaint.voiceTranscript && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                  <Mic className="w-3 h-3 mr-1" />
                  Voice
                </span>
              )}
              
              <span className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                getStatusColor(complaint.status)
              )}>
                {complaint.status.replace('_', ' ').toUpperCase()}
              </span>
              
              <span className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                getPriorityColor(complaint.priority)
              )}>
                {complaint.priority.toUpperCase()}
              </span>
            </div>
            
            <p className="text-sm text-gray-600 mb-3 line-clamp-1">
              {complaint.description}
            </p>
            
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <div className="flex items-center space-x-1">
                <MapPin className="w-3 h-3" />
                <span>Block {complaint.location.block}, Floor {complaint.location.floor}</span>
              </div>
              
              <div className="flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>{formatDate(complaint.createdAt)}</span>
              </div>
              
              <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">
                {complaint.category}
              </span>
              
              {complaint.assignedTo && (
                <div className="flex items-center space-x-1">
                  <User className="w-3 h-3" />
                  <span>Assigned</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-2 ml-4">
            {complaint.status === 'pending' && (
              <button
                onClick={() => setShowAssignModal(true)}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
              >
                Assign Worker
              </button>
            )}
            
            {complaint.status === 'completed' && (
              <Link
                to={`/admin/complaint/${complaint.id}/review`}
                className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
              >
                Review Proof
              </Link>
            )}
            
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
            >
              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          </div>
        </div>
        
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Full Description:</span>
                <p className="text-gray-600 mt-1">{complaint.description}</p>
              </div>
              
              <div>
                <span className="font-medium text-gray-700">Location Details:</span>
                <p className="text-gray-600 mt-1">
                  Block: {complaint.location.block}<br />
                  Floor: {complaint.location.floor}<br />
                  {complaint.location.room && `Room: ${complaint.location.room}`}
                  {complaint.location.area && `Area: ${complaint.location.area}`}
                </p>
              </div>
              
              {complaint.attachments.length > 0 && (
                <div>
                  <span className="font-medium text-gray-700">Attachments:</span>
                  <div className="mt-1 space-y-1">
                    {complaint.attachments.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline block text-xs"
                      >
                        Attachment {idx + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}
              
              {complaint.voiceTranscript && (
                <div>
                  <span className="font-medium text-gray-700">Voice Transcript:</span>
                  <p className="text-gray-600 mt-1 italic">{complaint.voiceTranscript}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {showAssignModal && (
        <AssignWorkerModal
          complaint={complaint}
          onClose={() => setShowAssignModal(false)}
          onAssigned={() => {
            setShowAssignModal(false);
            onUpdate();
          }}
        />
      )}
    </>
  );
};

export default AdminComplaintRow;
