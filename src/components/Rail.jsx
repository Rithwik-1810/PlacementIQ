import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BrainCircuit, TrendingUp, ShieldCheck,
  FilePlus, Sun, Moon, User, School, Trophy, ShieldAlert
} from 'lucide-react';
import { ThemeContext } from '../App';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { path: '/dashboard',      icon: LayoutDashboard, label: 'Global Dashboard' },
  { path: '/college-portal', icon: School,          label: 'Campus Placement Portal' },
  { path: '/leaderboard',   icon: Trophy,          label: 'Contributor Leaderboard' },
  { path: '/prep-hub',       icon: BrainCircuit,    label: 'AI Prep Hub' },
  { path: '/analytics',      icon: TrendingUp,      label: 'Analytics' },
  { path: '/verify',         icon: ShieldCheck,     label: 'Verify' },
  { path: '/submit',         icon: FilePlus,        label: 'Share' },
  { path: '/profile',        icon: User,            label: 'Profile & Saved' },
];

const Rail = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const userInitial = user?.name ? user.name[0].toUpperCase() : 'R';
  const tooltipText = isAuthenticated
    ? `${user?.name || 'User'} (${user?.pointsForCommunityVerification || 285} pts)`
    : 'Sign In';

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-14 flex-col items-center py-3 bg-base-100 border-r border-base-300 z-50 gap-1">
        {/* Logo */}
        <button
          onClick={() => navigate('/')}
          className="mb-4 w-9 h-9 rounded-xl flex items-center justify-center hover:scale-105 transition-transform"
          aria-label="Home"
        >
          <svg width="28" height="28" viewBox="0 0 22 22" fill="none">
            <rect width="22" height="22" rx="5" fill="hsl(var(--p))" />
            <path d="M6 16 L11 6 L16 16" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M8.5 12.5 H13.5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Nav */}
        <nav className="flex flex-col items-center gap-1 flex-1">
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `tooltip tooltip-right w-10 h-10 rounded-xl flex items-center justify-center transition-all
                 ${isActive
                   ? 'bg-primary text-primary-content shadow-glow'
                   : 'text-base-content/50 hover:text-base-content hover:bg-base-200'
                 }`
              }
              data-tip={label}
              aria-label={label}
            >
              <Icon size={19} strokeWidth={1.8} />
            </NavLink>
          ))}

          {user?.role === 'SUPER_ADMIN' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `tooltip tooltip-right w-10 h-10 rounded-xl flex items-center justify-center transition-all mt-1
                 ${isActive
                   ? 'bg-error text-white shadow-glow'
                   : 'text-error/70 hover:text-error hover:bg-error/10'
                 }`
              }
              data-tip="Master Super Admin (Parent to all TPOs)"
              aria-label="Super Admin Portal"
            >
              <ShieldAlert size={19} strokeWidth={2} />
            </NavLink>
          )}
        </nav>

        {/* Footer */}
        <div className="flex flex-col items-center gap-2 mt-auto">
          <button
            onClick={toggleTheme}
            className="tooltip tooltip-right w-10 h-10 rounded-xl flex items-center justify-center text-base-content/50 hover:text-base-content hover:bg-base-200 transition-all"
            data-tip={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          
          <button
            onClick={() => navigate(isAuthenticated ? '/profile' : '/login')}
            className="tooltip tooltip-right avatar cursor-pointer transition-all hover:scale-105"
            data-tip={tooltipText}
            aria-label="User Profile"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-base-300 ring-2 ring-primary/30"
              />
            ) : (
              <div className="bg-primary text-primary-content rounded-full w-8 h-8 flex items-center justify-center ring-2 ring-primary/40">
                <span className="text-xs font-heading font-bold">{userInitial}</span>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-base-100 border-t border-base-300 z-50 flex items-center justify-around px-2 py-1">
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 p-2 rounded-xl flex-1 transition-all
               ${isActive ? 'text-primary' : 'text-base-content/40 hover:text-base-content'}`
            }
          >
            <Icon size={19} strokeWidth={1.8} />
            <span className="text-[9px] font-heading font-semibold">{label}</span>
          </NavLink>
        ))}
      </div>
    </>
  );
};

export default Rail;
