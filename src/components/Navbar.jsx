import React, { useContext, useState, useEffect, useRef } from 'react';
import { Bell, Search, Sun, Moon, Zap, Sparkles, X, ArrowRight, Command } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ThemeContext } from '../App';
import { searchSemanticAI } from '../services/apiService';
import './Navbar.css';

const Navbar = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const [navSearch, setNavSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const searchInputRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setShowOverlay(true);
      }
      if (e.key === 'Escape') {
        setShowOverlay(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowOverlay(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = async (e) => {
    const val = e.target.value;
    setNavSearch(val);
    setShowOverlay(true);

    if (val.trim().length >= 2) {
      setIsSearching(true);
      try {
        const res = await searchSemanticAI(val);
        setSearchResults(res.results || []);
      } catch (err) {
        console.error('Semantic search error:', err);
      } finally {
        setIsSearching(false);
      }
    } else {
      setSearchResults([]);
    }
  };

  const handlePracticeQuestion = (company, role) => {
    setShowOverlay(false);
    navigate('/prep-hub', { state: { company, role } });
  };

  return (
    <header className="navbar glass">
      <div className="navbar-search" ref={searchRef}>
        <div className="search-bar-inner">
          <Search size={16} className="search-icon" />
          <input 
            ref={searchInputRef}
            type="text" 
            placeholder="Search companies, interview questions, or topics..." 
            className="search-input"
            value={navSearch}
            onChange={handleSearchChange}
            onFocus={() => setShowOverlay(true)}
          />
          <div className="search-key-badge font-mono">
            <Command size={10} /> K
          </div>
          {navSearch && (
            <button className="clear-search-btn" onClick={() => { setNavSearch(''); setSearchResults([]); }}>
              <X size={14} />
            </button>
          )}
        </div>

        {/* Global Precision Vector Search Dropdown Modal */}
        {showOverlay && (
          <div className="search-overlay glass-panel animate-fade-in">
            <div className="overlay-header flex justify-between items-center p-2.5 px-3 border-b border-border/60">
              <span className="text-[11px] text-muted font-mono flex items-center gap-1.5">
                <Zap size={12} className="text-accent" /> Instant Question Search
              </span>
              <span className="text-[11px] text-accent font-mono">
                {isSearching ? 'Searching questions...' : `${searchResults.length} results`}
              </span>
            </div>

            <div className="overlay-body max-h-[360px] overflow-y-auto p-2 space-y-2">
              {!navSearch.trim() ? (
                <div className="p-4 text-center text-xs text-muted font-mono">
                  Type a query like <span className="text-accent font-semibold">'Amazon rate limiter'</span> or <span className="text-accent font-semibold">'Google graphs'</span>.
                </div>
              ) : searchResults.length === 0 && !isSearching ? (
                <div className="p-4 text-center text-xs text-muted">No questions found for "{navSearch}".</div>
              ) : (
                searchResults.map((item) => (
                  <div key={item.id} className="search-result-item p-3 rounded-lg bg-surface/60 hover:bg-surface border border-border/50 transition space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-sm text-text-primary">{item.company} — {item.role}</h4>
                      </div>
                      <span className="similarity-badge text-[11px] font-mono px-2 py-0.5 rounded bg-accent/10 text-accent border border-accent/20 flex items-center gap-1">
                        ⚡ {item.similarity || '94%'} Match
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed bg-background/50 p-2 rounded border border-border/30">
                      "{item.snippet}"
                    </p>
                    <div className="flex justify-between items-center pt-1">
                      <div className="flex flex-wrap gap-1">
                        {item.tags && item.tags.map(t => (
                          <span key={t} className="text-[10px] font-mono px-1.5 py-0.5 bg-surface text-muted rounded">#{t}</span>
                        ))}
                      </div>
                      <button 
                        onClick={() => handlePracticeQuestion(item.company, item.role)}
                        className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
                      >
                        Practice in RAG Hub <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
      
      <div className="navbar-actions">
        <button className="icon-btn" onClick={toggleTheme} title="Toggle Dark/Light Mode">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="icon-btn" title="Notifications">
          <Bell size={18} />
          <span className="notification-dot"></span>
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/submit')}>
          Share Experience
        </button>
      </div>
    </header>
  );
};

export default Navbar;
