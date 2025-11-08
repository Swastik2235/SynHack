import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, 
  Plus, 
  Mic, 
  Bell, 
  FileText,
  AlertTriangle,
  Shield
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../contexts/AuthContext';

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  
  const navItems = [
    {
      to: '/dashboard',
      icon: Home,
      label: 'Dashboard',
    },
    {
      to: '/complaint/new',
      icon: Plus,
      label: 'New Complaint',
    },
    {
      to: '/voice-complaint',
      icon: Mic,
      label: 'Voice Complaint',
      className: 'text-red-600 hover:text-red-700',
    },
    {
      to: '/notifications',
      icon: Bell,
      label: 'Notifications',
    },
  ];

  // Add admin link if user is admin
  if (user?.role === 'admin') {
    navItems.push({
      to: '/admin/dashboard',
      icon: Shield,
      label: 'Admin Panel',
      className: 'text-purple-600 hover:text-purple-700',
    });
  }

  return (
    <aside className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
      <nav className="p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                    : item.className || 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                )
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Emergency Section */}
        <div className="pt-6 mt-6 border-t border-gray-200">
          <div className="flex items-center space-x-2 px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span>Emergency</span>
          </div>
          <p className="px-3 py-2 text-xs text-gray-600">
            For urgent issues like fire, water leakage, or medical emergencies, use the voice complaint feature for immediate attention.
          </p>
        </div>

        {/* Help Section */}
        <div className="pt-6 mt-6 border-t border-gray-200">
          <div className="px-3 py-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Help & Support
            </h3>
            <div className="space-y-1 text-xs text-gray-600">
              <p>• File complaints with detailed descriptions</p>
              <p>• Upload photos as evidence</p>
              <p>• Track complaint status in real-time</p>
              <p>• Use voice complaints for emergencies</p>
            </div>
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;