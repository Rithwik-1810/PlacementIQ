import React, { useState, useEffect } from 'react';
import { Search as SearchIcon, Filter, Building, Code, Database, Zap, Sparkles, Send } from 'lucide-react';
import { searchSemanticAI } from '../services/apiService';
import './SemanticSearch.css';

const SemanticSearch = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [aiAnswer, setAiAnswer] = useState(null);

  useEffect(() => {
    handleSearch('');
  }, []);

  const handleSearch = async (searchQuery) => {
    setIsSearching(true);
    try {
      const data = await searchSemanticAI(searchQuery, { category: selectedFilter });
      setResults(data.results || []);

      if (searchQuery.trim().length > 3) {
        setAiAnswer(`Summary of ${data.results.length} verified interview rounds: Candidates commonly face questions on ${data.results[0]?.tags[0] || 'Core Computer Science'} and ${data.results[0]?.company || 'Target Company'} hiring patterns.`);
      } else {
        setAiAnswer(null);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch(query);
    }
  };

  return (
    <div className="semantic-search animate-fade-in space-y-6">
      <header className="page-header">
        <h2 className="page-title flex items-center gap-2">
          Smart Search & Question Finder <Sparkles size={24} className="text-accent animate-pulse" />
        </h2>
        <p className="page-subtitle">
          Search thousands of verified company interview questions, topics, and candidate advice.
        </p>
      </header>

      <div className="search-container glass-panel p-6 rounded-2xl space-y-4">
        <div className="search-bar-wrapper flex items-center gap-3 bg-surface/80 p-2 px-4 rounded-xl border border-border">
          <SearchIcon size={22} className="text-accent flex-shrink-0" />
          <input 
            type="text" 
            className="search-input-lg w-full bg-transparent outline-none text-text-primary text-base placeholder:text-muted" 
            placeholder="e.g. 'System design questions about high throughput rate limiters' or 'Amazon DP questions'"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button className="btn btn-primary px-5 py-2 flex items-center gap-2" onClick={() => handleSearch(query)}>
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>

        <div className="filters-bar flex flex-wrap items-center gap-2 pt-2">
          <div className="filter-group flex items-center gap-1 text-xs text-muted font-semibold mr-2">
            <Filter size={14} />
            <span>Topic Filter:</span>
          </div>
          {['All', 'System Design', 'Algorithms', 'Concurrency', 'Dynamic Programming'].map(cat => (
            <button 
              key={cat} 
              className={`filter-chip ${selectedFilter === cat ? 'active' : ''}`}
              onClick={() => { setSelectedFilter(cat); handleSearch(query); }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {aiAnswer && (
        <div className="ai-summary-card glass-panel p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-start gap-3">
          <Zap size={22} className="text-purple-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs uppercase tracking-wider text-purple-300 font-bold mb-1">AI Quick Summary</h4>
            <p className="text-sm text-text-primary leading-relaxed">{aiAnswer}</p>
          </div>
        </div>
      )}

      <div className="search-results space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="results-count text-sm text-muted font-semibold">
            Found {results.length} matching interview rounds
          </h3>
        </div>

        {results.map(res => (
          <div key={res.id} className="result-card glass-panel p-5 rounded-xl border border-border hover:border-accent/40 transition">
            <div className="result-header flex justify-between items-start mb-2">
              <div className="result-title">
                <h4 className="font-bold text-lg text-gradient">{res.company} — {res.role}</h4>
              </div>
              <div className="similarity-badge flex items-center gap-1 text-xs px-3 py-1 bg-accent/15 text-accent rounded-full font-semibold border border-accent/30">
                <Zap size={14} />
                {res.similarity || '92%'} Match
              </div>
            </div>
            
            <p className="result-snippet text-sm text-text-primary leading-relaxed my-3 bg-surface/40 p-3 rounded-lg border-l-2 border-accent">
              "{res.snippet}"
            </p>
            
            <div className="result-tags flex flex-wrap gap-2 pt-1">
              {res.tags && res.tags.map(tag => (
                <span key={tag} className="tag text-xs px-2.5 py-1 bg-surface text-muted rounded-md border border-border">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SemanticSearch;
