import React, { useState, useEffect, useRef } from 'react';
import { Search, Bell, Command, X, Zap, ArrowRight, Award, LogOut, User as UserIcon, ShieldCheck, School, Trophy, Bookmark, ShieldAlert } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { searchSemanticAI } from '../services/apiService';
import { useAuth } from '../context/AuthContext';

const pageTitles = {
  '/dashboard':      { label: 'Dashboard',        sub: 'Global Intelligence Overview' },
  '/college-portal': { label: 'Campus Portal',    sub: 'Segregated On & Off Campus Drives' },
  '/leaderboard':    { label: 'Leaderboard',      sub: 'Top Contributors & Campus Ranks' },
  '/admin':          { label: 'Super Admin',      sub: 'Parent Authority & College TPO Governance' },
  '/prep-hub':       { label: 'AI Prep Hub',      sub: 'Platform RAG Practice' },
  '/analytics':      { label: 'Analytics',        sub: 'Global Trends' },
  '/verify':         { label: 'Community Verify', sub: 'Peer Validation' },
  '/submit':         { label: 'Share Experience', sub: 'Contribute to Index' },
  '/profile':        { label: 'Student Profile',  sub: 'Reputation & Saved Logs' },
};

const Topbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuth();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const userMenuRef = useRef(null);

  const page = pageTitles[location.pathname] || { label: 'PlacementIQ', sub: '' };

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); inputRef.current?.focus(); setIsOpen(true); }
      if (e.key === 'Escape') { setIsOpen(false); setUserDropdown(false); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setIsOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = async (val) => {
    setQuery(val); setIsOpen(true);
    if (val.trim().length < 2) { setResults([]); return; }
    setLoading(true);
    try { const d = await searchSemanticAI(val); setResults(d.results || []); }
    catch { setResults([]); }
    finally { setLoading(false); }
  };

  const handleLogout = () => {
    setUserDropdown(false);
    logout();
    navigate('/login');
  };

  const repPoints = user?.pointsForCommunityVerification || 285;

  return (
    <div className="navbar bg-base-100 border-b border-base-300 sticky top-0 z-40 px-4 md:px-8 min-h-[54px] gap-3">
      {/* Page context */}
      <div className="navbar-start gap-2 min-w-0 shrink">
        <span className="font-heading font-bold text-base text-base-content truncate">{page.label}</span>
        {page.sub && <span className="text-base-content/30 hidden sm:block">/</span>}
        {page.sub && <span className="font-body text-sm text-base-content/50 hidden sm:block truncate">{page.sub}</span>}
      </div>

      {/* Search */}
      <div className="navbar-center flex-1 max-w-md relative" ref={wrapRef}>
        <div className={`flex items-center gap-2 w-full bg-base-200 border rounded-lg px-3.5 h-10 transition-all ${isOpen ? 'border-primary shadow-glow' : 'border-base-300'}`}>
          <Search size={15} className="text-base-content/35 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-sm font-body text-base-content placeholder:text-base-content/40 min-w-0"
            placeholder="Search experiences, companies… ⌘K"
            value={query}
            onChange={e => handleSearch(e.target.value)}
            onFocus={() => setIsOpen(true)}
          />
          {query
            ? <button onClick={() => { setQuery(''); setResults([]); }} className="text-base-content/40 hover:text-base-content"><X size={14} /></button>
            : <kbd className="kbd kbd-sm hidden sm:inline-flex gap-0.5 text-xs"><Command size={10} />K</kbd>
          }
        </div>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-base-100 border border-base-300 rounded-xl shadow-xl z-50 overflow-hidden max-h-80 flex flex-col">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-base-300">
              <Zap size={11} className="text-primary" />
              <span className="font-heading text-[9px] uppercase tracking-widest text-base-content/40 font-bold">Instant Search</span>
              <span className="ml-auto font-mono-piq text-[10px] text-base-content/30">{loading ? '…' : `${results.length} results`}</span>
            </div>
            {!query.trim()
              ? <p className="p-4 text-xs text-base-content/40 text-center font-body">Type a topic — <em className="text-primary not-italic">Amazon SDE</em>, <em className="text-primary not-italic">graph DP</em></p>
              : results.length === 0 && !loading
                ? <p className="p-4 text-xs text-base-content/40 text-center">No results for "{query}"</p>
                : <div className="overflow-y-auto flex-1">
                    {results.map(r => (
                      <div key={r.id} className="flex items-start gap-3 px-3 py-2.5 border-b border-base-200 hover:bg-base-200 cursor-pointer transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-heading font-semibold text-base-content">{r.company} <span className="font-body font-normal text-base-content/50">— {r.role}</span></p>
                          <p className="text-[11px] font-body text-base-content/40 line-clamp-1 mt-0.5">{r.snippet}</p>
                        </div>
                        <button className="btn btn-xs btn-primary btn-outline shrink-0" onClick={() => { setIsOpen(false); navigate('/prep-hub', { state: { company: r.company, role: r.role } }); }}>
                          Practice <ArrowRight size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
            }
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="navbar-end gap-2.5 shrink-0">
        {/* College Portal shortcut pill */}
        {isAuthenticated && (
          <button
            onClick={() => navigate('/college-portal')}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary/10 border border-secondary/20 hover:border-secondary/40 transition-colors text-xs font-heading font-semibold text-secondary cursor-pointer"
            title="View Your Campus Placement Portal"
          >
            <School size={13} />
            <span className="truncate max-w-[130px]">{user?.college ? user.college.split(' ')[0] : 'Campus'} Portal</span>
          </button>
        )}

        {/* Verification Points pill */}
        {isAuthenticated && (
          <button
            onClick={() => navigate('/profile')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 hover:border-primary/40 transition-colors text-xs font-mono-piq text-primary cursor-pointer"
            title="View Your Community Verification Points"
          >
            <Award size={14} />
            <span className="font-bold">{repPoints}</span>
            <span className="text-[10px] text-base-content/50 uppercase font-heading">PTS</span>
          </button>
        )}

        <div className="indicator">
          <span className="indicator-item badge badge-error badge-xs" />
          <button className="btn btn-ghost btn-sm btn-circle" aria-label="Notifications"><Bell size={16} /></button>
        </div>

        <button className="btn btn-primary btn-sm rounded-full px-4 font-body text-xs shadow-glow" onClick={() => navigate('/submit')}>
          Share
        </button>

        {/* User Account Menu */}
        {isAuthenticated ? (
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserDropdown(!userDropdown)}
              className="flex items-center gap-1.5 p-1 rounded-full hover:ring-2 hover:ring-primary/40 transition-all cursor-pointer"
              aria-label="User Menu"
            >
              <img
                src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={user?.name || 'User'}
                className="w-8 h-8 rounded-full object-cover border border-base-300"
              />
            </button>

            {userDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-base-100 border border-base-300 rounded-2xl shadow-xl z-50 p-2 animate-fade-in divide-y divide-base-300">
                <div className="p-3 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-heading font-bold text-sm text-base-content truncate">{user?.name}</p>
                    <ShieldCheck size={14} className="text-primary shrink-0" />
                  </div>
                  <p className="font-body text-xs text-base-content/50 truncate">{user?.email}</p>
                  <p className="font-mono-piq text-[11px] text-primary pt-0.5">
                    {repPoints} Points · {user?.correctExperiencesPercentage || 94.5}% Accuracy
                  </p>
                </div>

                <div className="py-1">
                  {user?.role === 'SUPER_ADMIN' && (
                    <button
                      onClick={() => { setUserDropdown(false); navigate('/admin'); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body font-semibold text-error bg-error/10 hover:bg-error/20 rounded-xl transition-colors text-left mb-1"
                    >
                      <ShieldAlert size={14} className="text-error" />
                      <span>Master Admin Console</span>
                    </button>
                  )}
                  <button
                    onClick={() => { setUserDropdown(false); navigate('/college-portal'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body text-base-content hover:bg-base-200 rounded-xl transition-colors text-left"
                  >
                    <School size={14} className="text-secondary" />
                    <span>Campus Placement Portal</span>
                  </button>
                  <button
                    onClick={() => { setUserDropdown(false); navigate('/leaderboard'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body text-base-content hover:bg-base-200 rounded-xl transition-colors text-left"
                  >
                    <Trophy size={14} className="text-amber-500" />
                    <span>Contributor Leaderboard</span>
                  </button>
                  <button
                    onClick={() => { setUserDropdown(false); navigate('/profile'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body text-base-content hover:bg-base-200 rounded-xl transition-colors text-left"
                  >
                    <UserIcon size={14} className="text-primary" />
                    <span>Profile & Saved Logs</span>
                  </button>
                  <button
                    onClick={() => { setUserDropdown(false); navigate('/verify'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body text-base-content hover:bg-base-200 rounded-xl transition-colors text-left"
                  >
                    <Award size={14} className="text-accent" />
                    <span>Peer Review Queue</span>
                  </button>
                </div>

                <div className="pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-body text-error hover:bg-error/10 rounded-xl transition-colors text-left"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => navigate('/login')}
            className="btn btn-outline btn-sm rounded-full text-xs font-body px-3.5"
          >
            Sign In
          </button>
        )}
      </div>
    </div>
  );
};

export default Topbar;
