import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../contexts/AuthContext';

export const AppLayout: React.FC = () => {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#34342F] dark:bg-[#171714] dark:text-[#EDECE4] flex flex-col font-sans antialiased selection:bg-[#5A5A40] selection:text-white dark:selection:bg-[#EDECE4] dark:selection:text-[#171714]">
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} isSidebarOpen={sidebarOpen} />
      
      <div className="flex flex-1 overflow-hidden">
        {user && (
          <Sidebar isOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} />
        )}
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
