import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Filter, 
  Search, 
  AlertTriangle,
  FileText,
  Clock,
  CheckCircle,
  Users,
  TrendingUp,
  Calendar
} from 'lucide-react';
import type { Complaint, ComplaintStatus } from '../../../shared/src';
import { adminService } from '../services/adminService';
import { useSocket } from '../contexts/SocketContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const AdminDashboardPage: React.FC = () => {
  const { socket } = useSocket();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [emergencySound] = useState(() => {
    const audio = new Audio('/emergency-alert.mp3');
    audio.volume = 0.5;
    return audio;
  });

  const {
    data: complaintsData,
    isLoading: complaintsLoading,
    refetch: refetchComplaints,
  } = useQuery({
    queryKey: ['admin-complaints', statusFilter, categoryFilter, priorityFilter, searchTerm, emergencyOnly],
    queryFn: () => adminService.getAllComplaints({
      status: statusFilter === 'all' ? undefined : statusFilter,
      category: categoryFilter === 'all' ? undefined : categoryFilter,
      priority: priorityFilter === 'all' ? undefined : priorityFilter,
      search: searchTerm || undefined,
      isEmergency: emergencyOnly || undefined,
      page: 1,
      limit: 100,
    }),
    refetchInterval: 10000,
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => adminService.getComplaintStats(),
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (complaintsData) {
      setComplaints(complaintsData.complaints);
    }
  }, [complaintsData]);

  // Listen for real-time emergency alerts
  useEffect(() => {
    if (socket) {
      const handleEmergencyAlert = (complaint: Complaint) => {
        // Play sound
        emergencySound.play().catch(console.error);
        
        // Show browser notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('🚨 Emergency Complaint', {
            body: `${complaint.title} - ${complaint.location.block}`,
            icon: '/emergency-icon.png',
            requireInteraction: true,
          });
        }
        
        // Add to complaints list
        setComplaints(prev => [complaint, ...prev]);
        refetchComplaints();
      };

      const handleComplaintUpdate = (updatedComplaint: Complaint) => {
        setComplaints(prev => 
          prev.map(c => c.id === updatedComplaint.id ? updatedComplaint : c)
        );
      };

      socket.on('emergency_alert', handleEmergencyAlert);
      socket.on('complaint_updated', handleComplaintUpdate);
      socket.on('complaint_created', (complaint: Complaint) => {
        setComplaints(prev => [complaint, ...prev]);
      });

      return () => {
        socket.off('emergency_alert', handleEmergencyAlert);
        socket.off('complaint_updated', handleComplaintUpdate);
        socket.off('complaint_created');
      };
    }
  }, [socket, emergencySound, refetchComplaints]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'rejected', label: 'Rejected' },
  ];

  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    { value: 'electrical', label: 'Electrical' },
    { value: 'plumbing', label: 'Plumbing' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'cleaning', label: 'Cleaning' },
    { value: 'emergency', label: 'Emergency' },
  ];

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'critical', label: 'Critical' },
  ];

  const emergencyComplaints = complaints.filter(c => c.isEmergency && c.status !== 'resolved');

  if (complaintsLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">Manage and oversee all hostel complaints</p>
      </div>

      {/* Emergency Alerts */}
      {emergencyComplaints.length > 0 && (
        <div className="bg-red-50 border-2 border-red-500 rounded-lg p-4 animate-pulse">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-6 h-6 text-red-600 animate-bounce" />
            <div className="flex-1">
              <p className="text-sm font-bold text-red-900">
                🚨 {emergencyComplaints.length} EMERGENCY COMPLAINT{emergencyComplaints.length > 1 ? 'S' : ''} REQUIRE IMMEDIATE ATTENTION!
              </p>
              <p className="text-xs text-red-700 mt-1">
                {emergencyComplaints.map(c => `${c.title} (${c.location.block})`).join(', ')}
              </p>
            </div>
            <button
              onClick={() => setEmergencyOnly(true)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm"
            >
              View All
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Complaints</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.pending || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="w-6 h-6 text-purple-600" />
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
              <p className="text-sm font-medium text-gray-600">Resolved</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.resolved || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">By Category</h3>
            <TrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-2">
            {stats?.byCategory && Object.entries(stats.byCategory).map(([category, count]) => (
              <div key={category} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 capitalize">{category}</span>
                <span className="text-sm font-medium text-gray-900">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">By Priority</h3>
            <AlertTriangle className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-2">
            {stats?.byPriority && Object.entries(stats.byPriority).map(([priority, count]) => (
              <div key={priority} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 capitalize">{priority}</span>
                <span className="text-sm font-medium text-gray-900">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categoryOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {priorityOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Emergency Only</label>
            <label className="flex items-center space-x-2 cursor-pointer mt-2">
              <input
                type="checkbox"
                checked={emergencyOnly}
                onChange={(e) => setEmergencyOnly(e.target.checked)}
                className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
              />
              <span className="text-sm text-gray-700">Show emergency only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Complaints List */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Complaints ({complaints.length})
          </h2>
        </div>
        
        <div className="divide-y divide-gray-200">
          {complaints.length === 0 ? (
            <div className="p-12">
              <EmptyState
                icon={FileText}
                title="No complaints found"
                description="No complaints match your current filters."
              />
            </div>
          ) : (
            complaints.map((complaint) => (
              <AdminComplaintRow key={complaint.id} complaint={complaint} onUpdate={refetchComplaints} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// Separate component for complaint row
import AdminComplaintRow from '../components/AdminComplaintRow';

export default AdminDashboardPage;
