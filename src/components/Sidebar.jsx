import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileQuestion, ShieldCheck, Sparkles, TrendingUp, Settings } from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
  const navItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/' },
    { name: 'AI Preparation Hub', icon: <Sparkles size={18} />, path: '/prep-hub' },
    { name: 'Trends & Analytics', icon: <TrendingUp size={18} />, path: '/analytics' },
    { name: 'Community Verification', icon: <ShieldCheck size={18} />, path: '/verify' },
    { name: 'Share Experience', icon: <FileQuestion size={18} />, path: '/submit' },
  ];

  return (
    <aside className="sidebar glass">
      <div className="sidebar-header">
        <div className="logo-container">
          <div className="logo-icon font-mono">
            <span>⚡</span>
          </div>
          <div className="logo-text">
            <span className="logo-title">Placement</span>
            <span className="logo-tag font-mono">IQ</span>
          </div>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        <div className="nav-section">
          <p className="nav-section-title">Navigation</p>
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button className="nav-item">
          <Settings size={18} />
          <span>Settings</span>
        </button>
        <div className="user-profile">
          <div className="avatar font-mono">JD</div>
          <div className="user-info">
            <p className="user-name">John Doe</p>
            <p className="user-role font-mono">Candidate • 2026</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
