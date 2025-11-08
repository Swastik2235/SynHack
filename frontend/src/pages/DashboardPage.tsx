import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Plus, 
  Filter, 
  Search, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  FileText,
  Mic
} from 'lucide-react';
import type { Complaint, ComplaintStatus } from '../../../shared/src';
import { complaintService } from '../services/complaintService';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import ComplaintCard from '../components/ComplaintCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  const {
    data: complaintsData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['complaints', statusFilter, searchTerm],
    queryFn: () => complaintService.getComplaints({
      status: statusFilter === 'all' ? undefined : statusFilter,
      search: searchTerm || undefined,
      page: 1,
      limit: 50,
    }),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  useEffect(() => {
    if (complaintsData) {
      setComplaints(complaintsData.complaints);
    }
  }, [complaintsData]);

  // Listen for real-time updates
  useEffect(() => {
    if (socket) {
      const handleComplaintUpdate = (updatedComplaint: Complaint) => {
        setComplaints(prev => 
          prev.map(complaint => 
            complaint.id === updatedComplaint.id ? updatedComplaint : complaint
          )
        );
      };

      const handleNewComplaint = (newComplaint: Complaint) => {
        if (newComplaint.userId === user?.id) {
          setComplaints(prev => [newComplaint, ...prev]);
        }
      };

      socket.on('complaint_updated', handleComplaintUpdate);
      socket.on('complaint_created', handleNewComplaint);

      return () => {
        socket.off('complaint_updated', handleComplaintUpdate);
        socket.off('complaint_created', handleNewComplaint);
      };
    }
  }, [socket, user?.id]);

  const statusOptions = [
    { value: 'all', label: 'All Complaints' },
    { value: 'pending', label: 'Pending' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'rejected', label: 'Rejected' },
  ];

  const getStatusCounts = () => {
    const counts = {
      total: complaints.length,
      pending: complaints.filter(c => c.status === 'pending').length,
      in_progress: complaints.filter(c => ['assigned', 'in_progress'].includes(c.status)).length,
      resolved: complaints.filter(c => c.status === 'resolved').length,
      emergency: complaints.filter(c => c.isEmergency).length,
    };
    return counts;
  };

  const statusCounts = getStatusCounts();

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
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load complaints</h3>
        <p className="text-gray-600 mb-4">There was an error loading your complaints.</p>
        <button
          onClick={() => refetch()}
          className="btn-primary"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">
            Welcome back, {user?.name}! Manage your hostel complaints here.
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Link
            to="/voice-complaint"
            className="btn-secondary flex items-center space-x-2 bg-red-600 hover:bg-red-700"
          >
            <Mic className="w-4 h-4" />
            <span>Emergency Voice</span>
          </Link>
          
          <Link
            to="/complaint/new"
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Complaint</span>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Complaints</p>
              <p className="text-2xl font-bold text-gray-900">{statusCounts.total}</p>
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
              <p className="text-2xl font-bold text-gray-900">{statusCounts.pending}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-gray-900">{statusCounts.in_progress}</p>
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
              <p className="text-2xl font-bold text-gray-900">{statusCounts.resolved}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Alert */}
      {statusCounts.emergency > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <div>
              <p className="text-sm font-medium text-red-800">
                You have {statusCounts.emergency} emergency complaint{statusCounts.emergency > 1 ? 's' : ''} that require immediate attention.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 sm:space-x-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'all')}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search complaints..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
            />
          </div>
        </div>
      </div>

      {/* Complaints List */}
      <div className="space-y-4">
        {complaints.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No complaints found"
            description={
              statusFilter === 'all' && !searchTerm
                ? "You haven't filed any complaints yet. Click 'New Complaint' to get started."
                : "No complaints match your current filters. Try adjusting your search criteria."
            }
            action={
              statusFilter === 'all' && !searchTerm ? (
                <Link to="/complaint/new" className="btn-primary">
                  File Your First Complaint
                </Link>
              ) : undefined
            }
          />
        ) : (
          complaints.map((complaint) => (
            <ComplaintCard key={complaint.id} complaint={complaint} />
          ))
        )}
      </div>
    </div>
  );
};

export default DashboardPage;