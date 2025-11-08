import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ClipboardList, 
  History, 
  Bell,
  BarChart3
} from 'lucide-react';

const WorkerSidebar: React.FC = () => {
  const navItems = [
    {
      to: '/worker/dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
    },
    {
      to: '/worker/tasks',
      icon: ClipboardList,
      label: 'My Tasks',
    },
    {
      to: '/worker/history',
      icon: History,
      label: 'Task History',
    },
    {
      to: '/worker/performance',
      icon: BarChart3,
      label: 'Performance',
    },
    {
      to: '/notifications',
      icon: Bell,
      label: 'Notifications',
    },
  ];

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 overflow-y-auto">
      <nav className="p-4 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default WorkerSidebar;
