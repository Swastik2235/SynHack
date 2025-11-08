import React from 'react';
import { Outlet } from 'react-router-dom';
import WorkerSidebar from './WorkerSidebar';
import Header from './Header';

const WorkerLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex">
        <WorkerSidebar />
        <main className="flex-1 p-6 ml-64">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default WorkerLayout;
