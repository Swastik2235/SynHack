import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, 
  MapPin, 
  AlertCircle,
  CheckCircle,
  PlayCircle,
  Calendar
} from 'lucide-react';
import type { Complaint } from '../../../shared/src';

interface WorkerTaskCardProps {
  task: Complaint;
  onStatusUpdate?: (taskId: string, status: 'in_progress' | 'completed') => void;
}

const WorkerTaskCard: React.FC<WorkerTaskCardProps> = ({ task, onStatusUpdate }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-purple-100 text-purple-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'assigned':
        return <Clock className="w-4 h-4" />;
      case 'in_progress':
        return <PlayCircle className="w-4 h-4" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const canStartTask = task.status === 'assigned';
  const canCompleteTask = task.status === 'in_progress';

  return (
    <div className={`bg-white rounded-lg shadow-sm border-2 p-6 hover:shadow-md transition-shadow ${
      task.isEmergency ? 'border-red-300 bg-red-50' : 'border-gray-200'
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            {task.isEmergency && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-600 text-white">
                <AlertCircle className="w-3 h-3 mr-1" />
                EMERGENCY
              </span>
            )}
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getPriorityColor(task.priority)}`}>
              {task.priority.toUpperCase()}
            </span>
            <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
              {getStatusIcon(task.status)}
              <span>{task.status.replace('_', ' ').toUpperCase()}</span>
            </span>
          </div>
          
          <Link 
            to={`/worker/task/${task.id}`}
            className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors"
          >
            {task.title}
          </Link>
          
          <p className="text-gray-600 mt-2 line-clamp-2">{task.description}</p>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <MapPin className="w-4 h-4 mr-2" />
          <span>
            Block {task.location.block}, Floor {task.location.floor}
            {task.location.room && `, Room ${task.location.room}`}
          </span>
        </div>
        
        <div className="flex items-center text-sm text-gray-600">
          <Calendar className="w-4 h-4 mr-2" />
          <span>Assigned: {formatDate(task.createdAt)}</span>
        </div>

        <div className="flex items-center text-sm text-gray-600">
          <Clock className="w-4 h-4 mr-2" />
          <span>Category: {task.category}</span>
        </div>
      </div>

      <div className="flex items-center space-x-3 pt-4 border-t border-gray-200">
        {canStartTask && (
          <button
            onClick={() => onStatusUpdate?.(task.id, 'in_progress')}
            className="flex-1 btn-primary flex items-center justify-center space-x-2"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Start Task</span>
          </button>
        )}
        
        {canCompleteTask && (
          <Link
            to={`/worker/task/${task.id}/submit-proof`}
            className="flex-1 btn-primary flex items-center justify-center space-x-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Submit Proof</span>
          </Link>
        )}
        
        <Link
          to={`/worker/task/${task.id}`}
          className="flex-1 btn-secondary text-center"
        >
          View Details
        </Link>
      </div>
    </div>
  );
};

export default WorkerTaskCard;
