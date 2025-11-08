import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  Clock,
  CheckCircle,
  Star,
  Award,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';
import { workerService } from '../services/workerService';
import LoadingSpinner from '../components/LoadingSpinner';

const WorkerPerformancePage: React.FC = () => {
  const { data: stats, isLoading, error, refetch } = useQuery({
    queryKey: ['worker-stats'],
    queryFn: () => workerService.getWorkerStats(),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load performance data</h3>
        <p className="text-gray-600 mb-4">There was an error loading your performance statistics.</p>
        <button onClick={() => refetch()} className="btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  const completionRate = stats?.totalAssigned
    ? Math.round((stats.completed / stats.totalAssigned) * 100)
    : 0;

  const formatTime = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Performance Dashboard</h1>
        <p className="text-gray-600">Track your work performance and statistics</p>
      </div>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Assigned</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalAssigned || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.inProgress || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.completed || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Star className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Rating</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.performanceRating ? stats.performanceRating.toFixed(1) : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Completion Rate */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Award className="w-5 h-5 mr-2 text-blue-600" />
            Completion Rate
          </h2>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                <span className="text-sm font-bold text-gray-900">{completionRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
              <div>
                <p className="text-sm text-gray-600">Tasks Completed</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.completed || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Assigned</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.totalAssigned || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Average Completion Time */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-purple-600" />
            Average Completion Time
          </h2>
          <div className="space-y-4">
            <div className="text-center py-6">
              <p className="text-4xl font-bold text-gray-900">
                {stats?.averageCompletionTime
                  ? formatTime(stats.averageCompletionTime)
                  : 'N/A'}
              </p>
              <p className="text-sm text-gray-600 mt-2">Per Task</p>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Performance Status</span>
                <span className={`text-sm font-medium ${
                  stats?.averageCompletionTime && stats.averageCompletionTime < 120
                    ? 'text-green-600'
                    : stats?.averageCompletionTime && stats.averageCompletionTime < 240
                    ? 'text-yellow-600'
                    : 'text-red-600'
                }`}>
                  {stats?.averageCompletionTime && stats.averageCompletionTime < 120
                    ? 'Excellent'
                    : stats?.averageCompletionTime && stats.averageCompletionTime < 240
                    ? 'Good'
                    : 'Needs Improvement'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Insights</h2>
        <div className="space-y-4">
          {completionRate >= 80 && (
            <div className="flex items-start space-x-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-green-900">Excellent Completion Rate</p>
                <p className="text-sm text-green-700">
                  You're maintaining a high completion rate of {completionRate}%. Keep up the great work!
                </p>
              </div>
            </div>
          )}

          {stats?.averageCompletionTime && stats.averageCompletionTime < 120 && (
            <div className="flex items-start space-x-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <Clock className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">Fast Response Time</p>
                <p className="text-sm text-blue-700">
                  Your average completion time is excellent. You're resolving tasks efficiently!
                </p>
              </div>
            </div>
          )}

          {stats?.performanceRating && stats.performanceRating >= 4.5 && (
            <div className="flex items-start space-x-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <Star className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900">High Performance Rating</p>
                <p className="text-sm text-yellow-700">
                  Your work quality is outstanding with a rating of {stats.performanceRating.toFixed(1)}/5.0!
                </p>
              </div>
            </div>
          )}

          {stats?.inProgress && stats.inProgress > 5 && (
            <div className="flex items-start space-x-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-orange-900">High Workload</p>
                <p className="text-sm text-orange-700">
                  You have {stats.inProgress} tasks in progress. Consider completing some before taking on new ones.
                </p>
              </div>
            </div>
          )}

          {(!stats || stats.totalAssigned === 0) && (
            <div className="flex items-start space-x-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <BarChart3 className="w-5 h-5 text-gray-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-gray-900">No Data Available</p>
                <p className="text-sm text-gray-700">
                  Complete some tasks to see your performance statistics and insights.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkerPerformancePage;
