import React from 'react';
import { Outlet } from 'react-router-dom';
import Rail from './Rail';
import Topbar from './Topbar';

const Layout = () => (
  <div className="min-h-screen bg-base-100 relative overflow-hidden bg-grid-tech">
    {/* Ambient glowing background orbs that persist across all internal pages */}
    <div className="fixed -top-40 -left-40 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[140px] pointer-events-none animate-blob z-0" />
    <div className="fixed -bottom-40 -right-40 w-[600px] h-[600px] bg-secondary/10 rounded-full blur-[140px] pointer-events-none animate-blob-slow z-0" />
    <div className="fixed top-1/3 right-1/4 w-[400px] h-[400px] bg-accent/6 rounded-full blur-[120px] pointer-events-none animate-pulse-glow z-0" />

    <Rail />
    <div className="md:ml-14 flex flex-col min-h-screen pb-16 md:pb-0 flex-1 min-w-0 relative z-10">
      <Topbar />
      <main className="flex-1 overflow-y-auto w-full">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  </div>
);

export default Layout;
