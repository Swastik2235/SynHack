import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { SocketProvider } from './contexts/SocketContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ComplaintFormPage from './pages/ComplaintFormPage';
import ComplaintDetailsPage from './pages/ComplaintDetailsPage';
import NotificationsPage from './pages/NotificationsPage';
import VoiceComplaintPage from './pages/VoiceComplaintPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import PerformanceMetricsPage from './pages/PerformanceMetricsPage';
import UserManagementPage from './pages/UserManagementPage';
import ProofReviewPage from './pages/ProofReviewPage';
import WorkerDashboardPage from './pages/WorkerDashboardPage';
import WorkerTaskDetailsPage from './pages/WorkerTaskDetailsPage';
import WorkerTaskHistoryPage from './pages/WorkerTaskHistoryPage';
import WorkerPerformancePage from './pages/WorkerPerformancePage';
import SubmitProofPage from './pages/SubmitProofPage';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import AdminLayout from './components/AdminLayout';
import WorkerLayout from './components/WorkerLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NotificationProvider>
          <SocketProvider>
            <Router>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                
                {/* Resident Routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="complaint/new" element={<ComplaintFormPage />} />
                  <Route path="complaint/:id" element={<ComplaintDetailsPage />} />
                  <Route path="voice-complaint" element={<VoiceComplaintPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="metrics" element={<PerformanceMetricsPage />} />
                  <Route path="users" element={<UserManagementPage />} />
                  <Route path="complaint/:id" element={<ComplaintDetailsPage />} />
                  <Route path="complaint/:id/review" element={<ProofReviewPage />} />
                </Route>

                {/* Worker Routes */}
                <Route
                  path="/worker"
                  element={
                    <ProtectedRoute requiredRole="worker">
                      <WorkerLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/worker/dashboard" replace />} />
                  <Route path="dashboard" element={<WorkerDashboardPage />} />
                  <Route path="tasks" element={<WorkerDashboardPage />} />
                  <Route path="task/:id" element={<WorkerTaskDetailsPage />} />
                  <Route path="task/:id/submit-proof" element={<SubmitProofPage />} />
                  <Route path="history" element={<WorkerTaskHistoryPage />} />
                  <Route path="performance" element={<WorkerPerformancePage />} />
                </Route>
              </Routes>
            </Router>
          </SocketProvider>
        </NotificationProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;