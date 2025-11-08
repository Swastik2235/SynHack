import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  BarChart3,
  AlertTriangle,
  Settings
} from 'lucide-react';
import { clsx } from 'clsx';

const AdminSidebar: React.FC = () => {
  const navItems = [
    {
      to: '/admin/dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
    },
    {
      to: '/admin/metrics',
      icon: BarChart3,
      label: 'Performance Metrics',
    },
    {
      to: '/admin/users',
      icon: Users,
      label: 'User Management',
    },
  ];

  return (
    <aside className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
      <nav className="p-4 space-y-2">
        <div className="px-3 py-2 mb-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Admin Panel
          </h2>
        </div>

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
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                )
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {/* Emergency Alert Info */}
        <div className="pt-6 mt-6 border-t border-gray-200">
          <div className="flex items-center space-x-2 px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span>Emergency Alerts</span>
          </div>
          <p className="px-3 py-2 text-xs text-gray-600">
            Emergency complaints trigger visual and audio alerts. Browser notifications are enabled for immediate attention.
          </p>
        </div>

        {/* Admin Info */}
        <div className="pt-6 mt-6 border-t border-gray-200">
          <div className="px-3 py-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              Admin Features
            </h3>
            <div className="space-y-1 text-xs text-gray-600">
              <p>• Assign complaints to workers</p>
              <p>• Review proof of work</p>
              <p>• Monitor performance metrics</p>
              <p>• Manage system users</p>
            </div>
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
