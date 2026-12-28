import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight, Shield, TrendingUp, BookOpen, ChevronRight, Zap,
  X, School, Trophy, Sparkles, Building2, BrainCircuit, CheckCircle2,
  Bookmark, ArrowRight, Star
} from 'lucide-react';
import { fetchAnalyticsSummary, fetchExperiences, fetchLeaderboardUsers } from '../services/apiService';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [experiences, setExperiences] = useState([]);
  const [leaderboardUsers, setLeaderboardUsers] = useState([]);
  const [expFilter, setExpFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [showAllExps, setShowAllExps] = useState(false);
  const [selectedExp, setSelectedExp] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchAnalyticsSummary().then(setSummary);
    fetchExperiences().then((data) => {
      if (Array.isArray(data)) setExperiences(data);
    });
    fetchLeaderboardUsers().then((users) => {
      if (Array.isArray(users)) setLeaderboardUsers(users);
    });
  }, []);

  const metrics = [
    { label: 'Verified Experiences', value: (summary?.verifiedExperiences ?? 0).toLocaleString(), delta: 'live', sub: 'peer reviewed' },
    { label: 'Companies Tracked',    value: (summary?.companiesTracked ?? 0).toLocaleString(),    delta: 'live', sub: 'from submissions' },
    { label: 'Total Submissions',    value: (summary?.activeStudents ?? experiences.length).toLocaleString(), delta: 'live', sub: 'community shared' },
    { label: 'Questions Available',  value: (summary?.totalQuestions ?? 0).toLocaleString(),      delta: 'live', sub: 'interview rounds' },
  ];

  const filteredExperiences = experiences.filter((exp) => {
    const isVerified = exp.verified || exp.status === 'VERIFIED';
    if (expFilter === 'VERIFIED' && !isVerified) return false;
    if (expFilter === 'UNDER_REVIEW' && isVerified) return false;
    if (topicFilter !== 'ALL') {
      const text = `${exp.overallSummary || ''} ${(exp.questions || []).map(q => `${q.topics || ''} ${q.category || ''}`).join(' ')}`.toLowerCase();
      if (!text.includes(topicFilter.toLowerCase())) return false;
    }
    return true;
  });

  // Group live experiences by company for the Company Spotlight Bento Grid
  const companySpotlights = Object.values(
    experiences.reduce((acc, exp) => {
      const name = exp.company || 'Unknown';
      if (!acc[name]) {
        acc[name] = { name, count: 0, verified: 0, ctcSum: 0, ctcCount: 0, maxCtc: 0, roles: new Set(), latest: exp };
      }
      acc[name].count += 1;
      if (exp.verified || exp.status === 'VERIFIED') acc[name].verified += 1;
      if (exp.ctcLpa) {
        acc[name].ctcSum += Number(exp.ctcLpa);
        acc[name].ctcCount += 1;
        acc[name].maxCtc = Math.max(acc[name].maxCtc, Number(exp.ctcLpa));
      }
      if (exp.role) acc[name].roles.add(exp.role);
      return acc;
    }, {})
  )
    .sort((a, b) => b.maxCtc - a.maxCtc || b.count - a.count)
    .slice(0, 6);

  // Extract live trending topics from database experiences
  const topicCounts = experiences.reduce((acc, exp) => {
    (exp.questions || []).forEach((q) => {
      (q.topics || q.category || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => { acc[t] = (acc[t] || 0) + 1; });
    });
    return acc;
  }, {});
  const trendingTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);

  const visibleExperiences = showAllExps ? filteredExperiences : filteredExperiences.slice(0, 4);

  // Build contributor leaderboard ranks from real DB users + live experiences
  const contributorRankMap = (() => {
    const scoreMap = {};
    leaderboardUsers.forEach((u) => {
      const key = (u.email || u.name || '').toLowerCase();
      if (key) scoreMap[key] = u.pointsForCommunityVerification || 0;
    });
    experiences.forEach((exp) => {
      const key = (exp.authorEmail || exp.authorName || 'student').toLowerCase();
      const expScore = (exp.upvotes || 0) * 10 + ((exp.verified || exp.status === 'VERIFIED') ? 25 : 10);
      if (!leaderboardUsers.some((u) => (u.email || '').toLowerCase() === key)) {
        scoreMap[key] = (scoreMap[key] || 0) + expScore;
      }
    });
    const sorted = Object.entries(scoreMap).sort((a, b) => b[1] - a[1]);
    const rankMap = {};
    sorted.forEach(([key], idx) => { rankMap[key] = idx + 1; });
    return rankMap;
  })();

  const getAuthorRank = (exp) => {
    const emailKey = (exp.authorEmail || '').toLowerCase();
    const nameKey = (exp.authorName || '').toLowerCase();
    return contributorRankMap[emailKey] || contributorRankMap[nameKey] || 1;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ── Hero Glassmorphic Header ── */}
      <div className="bg-base-100/80 border border-base-content/10 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
        {/* Ambient decorative glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/15 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-secondary/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 relative z-10">
          <div className="flex-1 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-base-200/90 border border-base-300 shadow-sm backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="font-heading font-semibold text-xs text-base-content/75">
                Live Placement Intelligence · 2026 Season Active
              </span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-base-content tracking-tight leading-[1.12]">
              Campus Placement <br />
              <span className="text-gradient">Intelligence Network</span>
            </h1>

            <p className="font-body text-sm sm:text-base text-base-content/70 max-w-xl leading-relaxed">
              Explore authentic interview experiences, practice with your AI interview coach, and track exclusive campus placement drives for your college.
            </p>

            <div className="flex gap-3 flex-wrap pt-2">
              <button
                onClick={() => navigate('/prep-hub')}
                className="btn btn-primary rounded-2xl px-6 font-heading font-semibold text-xs sm:text-sm gap-2 shadow-glow hover:scale-[1.02] transition-transform"
              >
                <BrainCircuit size={16} />
                <span>Start AI Practice</span>
                <ChevronRight size={15} />
              </button>

              <button
                onClick={() => navigate('/college-portal')}
                className="btn btn-secondary btn-outline rounded-2xl px-5 font-heading font-semibold text-xs sm:text-sm gap-2 hover:scale-[1.02] transition-transform"
              >
                <School size={16} />
                <span>Campus Placement Portal</span>
              </button>

              <button
                onClick={() => navigate('/leaderboard')}
                className="btn btn-ghost border border-base-300 rounded-2xl px-4 font-heading text-xs sm:text-sm gap-2 hover:border-primary/40 text-base-content/70 hover:text-base-content"
              >
                <Trophy size={16} className="text-amber-500" />
                <span>Leaderboard</span>
              </button>
            </div>
          </div>

          {/* Readiness Gauge Card */}
          <div className="p-6 rounded-3xl bg-base-200/50 border border-base-300/80 backdrop-blur-md shadow-card flex flex-col items-center gap-3 shrink-0 w-full sm:w-auto text-center hover:border-primary/40 transition-colors">
            <div className="relative flex items-center justify-center">
              <div
                className="radial-progress text-primary font-mono-piq font-bold text-2xl shadow-glow"
                style={{ '--value': 78, '--size': '115px', '--thickness': '8px' }}
              >
                78%
              </div>
            </div>
            <div>
              <p className="font-heading font-bold text-sm text-base-content">Target SDE Readiness</p>
              <p className="font-body text-xs text-base-content/50 mt-0.5">Amazon SDE 1 Benchmark</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="btn btn-primary btn-outline btn-xs rounded-xl font-heading text-xs px-4"
            >
              Launch Assessment
            </button>
          </div>
        </div>
      </div>

      {/* ── Key Metrics Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, i) => (
          <div
            key={i}
            className="p-5 sm:p-6 rounded-3xl bg-base-100/75 border border-base-content/10 shadow-card backdrop-blur-xl hover:border-primary/40 hover:shadow-glow hover:-translate-y-0.5 transition-all space-y-2"
          >
            <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
              {m.label}
            </p>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-base-content">
              {m.value}
            </p>
            <div className="flex items-center justify-between text-xs font-body pt-1 border-t border-base-300/60">
              <span className="font-mono-piq font-semibold text-primary">{m.delta}</span>
              <span className="text-base-content/40 text-[11px]">{m.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Company Spotlight Bento Grid (Top Hiring Radar) ── */}
      {companySpotlights.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="font-heading font-bold text-lg text-base-content flex items-center gap-2">
                <Building2 size={18} className="text-primary" />
                <span>Company Hiring Radar</span>
              </h2>
              <p className="text-xs font-body text-base-content/55">
                Live package benchmarks &amp; interview activity across recorded companies
              </p>
            </div>
            <button
              onClick={() => navigate('/analytics')}
              className="btn btn-ghost btn-xs rounded-xl font-heading text-xs text-primary gap-1"
            >
              <span>Full Market Analytics</span>
              <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {companySpotlights.map((co) => (
              <div
                key={co.name}
                onClick={() => setSelectedExp(co.latest)}
                className="bento-card rounded-2xl p-5 cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl brand-gradient text-white font-display font-bold text-base flex items-center justify-center shadow-sm">
                      {co.name[0]}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-base text-base-content">{co.name}</h3>
                      <p className="text-[11px] font-body text-base-content/55 line-clamp-1">
                        {Array.from(co.roles).slice(0, 2).join(' · ') || 'Engineering'}
                      </p>
                    </div>
                  </div>
                  {co.maxCtc > 0 && (
                    <span className="font-mono-piq font-bold text-sm text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
                      ₹{co.maxCtc} LPA
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-base-300/60 text-xs">
                  <span className="font-body text-base-content/60">
                    {co.count} experience{co.count !== 1 ? 's' : ''} · {co.verified} verified
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/prep-hub', { state: { company: co.name } });
                    }}
                    className="font-heading font-semibold text-primary hover:underline"
                  >
                    Ask AI Coach →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Curated Featured Highlights (Not a plain dump!) ── */}
      <div className="bg-base-100/75 border border-base-content/10 rounded-3xl p-6 sm:p-8 shadow-card backdrop-blur-xl">
        <div className="flex items-center justify-between pb-4 border-b border-base-300 flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="font-heading font-bold text-lg text-base-content">
                Featured Interview Highlights
              </h2>
              <p className="text-xs font-body text-base-content/50">
                Tap any highlight to inspect full rounds &amp; questions
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              ['ALL', `All (${experiences.length})`],
              ['VERIFIED', `Verified (${experiences.filter(e => e.verified || e.status === 'VERIFIED').length})`],
              ['UNDER_REVIEW', `Under Review (${experiences.filter(e => !e.verified && e.status !== 'VERIFIED').length})`],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setExpFilter(key)}
                className={`btn btn-xs rounded-xl font-heading text-xs ${
                  expFilter === key ? 'btn-primary' : 'btn-ghost border border-base-300 text-base-content/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Topic Pulse Filter */}
        {trendingTopics.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap py-3 border-b border-base-300/60">
            <span className="text-[11px] font-heading uppercase tracking-wider text-base-content/45 mr-1">
              Topic Pulse:
            </span>
            <button
              onClick={() => setTopicFilter('ALL')}
              className={`badge badge-sm cursor-pointer font-heading ${topicFilter === 'ALL' ? 'badge-primary text-white' : 'badge-ghost'}`}
            >
              All Topics
            </button>
            {trendingTopics.map(([topic, count]) => (
              <button
                key={topic}
                onClick={() => setTopicFilter(topicFilter === topic ? 'ALL' : topic)}
                className={`badge badge-sm cursor-pointer font-heading ${
                  topicFilter === topic ? 'badge-primary text-white' : 'badge-outline text-base-content/70 hover:border-primary'
                }`}
              >
                {topic} ({count})
              </button>
            ))}
          </div>
        )}

        {visibleExperiences.length === 0 ? (
          <div className="text-center py-10 space-y-3">
            <p className="font-body text-sm text-base-content/60">
              No interview experiences match this filter yet.
            </p>
            <button
              onClick={() => navigate('/submit')}
              className="btn btn-primary btn-sm rounded-xl font-heading text-xs"
            >
              Share an Experience
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-base-300/70">
              {visibleExperiences.map((exp) => {
                const isVerified = exp.verified || exp.status === 'VERIFIED';
                const rank = getAuthorRank(exp);
                const isCurrentUser = user && (
                  (exp.authorEmail && exp.authorEmail.toLowerCase() === user.email?.toLowerCase()) ||
                  (exp.authorName && exp.authorName.toLowerCase() === user.name?.toLowerCase())
                );
                const rankStyle =
                  rank === 1 ? 'bg-amber-500/15 text-amber-600 border-amber-500/30' :
                  rank === 2 ? 'bg-slate-400/15 text-slate-600 border-slate-400/30' :
                  rank === 3 ? 'bg-orange-500/15 text-orange-600 border-orange-500/30' :
                  'bg-primary/10 text-primary border-primary/25';

                return (
                  <div
                    key={exp.id}
                    onClick={() => setSelectedExp(exp)}
                    className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-base-200/40 -mx-3 px-4 rounded-2xl transition-colors cursor-pointer ${
                      isCurrentUser ? 'bg-primary/[0.04] ring-1 ring-primary/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-heading font-bold text-base shrink-0">
                        {(exp.company || '?')[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-heading font-bold text-sm text-base-content">{exp.company}</span>
                          <span className="badge badge-outline badge-xs font-mono-piq text-[10px]">{exp.role}</span>
                          {exp.interviewType && (
                            <span className="badge badge-xs font-heading font-semibold text-[10px] bg-base-200 text-base-content/70">
                              {exp.interviewType}
                            </span>
                          )}
                          <span className={`badge badge-xs font-heading font-semibold text-[10px] ${
                            isVerified ? 'badge-success text-white' : 'badge-warning text-amber-950'
                          }`}>
                            {isVerified ? 'Verified' : 'Under Review'}
                          </span>
                        </div>
                        <p className="font-body text-xs text-base-content/70 mt-1 line-clamp-2">
                          {exp.overallSummary || exp.questions?.[0]?.questionText || 'Interview experience shared by candidate.'}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap mt-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-base-200/80 border border-base-300 text-[11px] font-heading font-semibold text-base-content">
                            <span>{exp.authorName || 'Student'}</span>
                            {isCurrentUser && <span className="text-primary">(You)</span>}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); navigate('/leaderboard'); }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-mono-piq font-bold hover:opacity-80 ${rankStyle}`}
                            title="View Contributor Leaderboard"
                          >
                            <Trophy size={10} />
                            <span>Rank #{rank}</span>
                          </button>
                          <span className="font-body text-[11px] text-base-content/45">
                            · {exp.upvotes || 0} upvotes · <span className="text-primary">Click for full details</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2">
                      {exp.ctcLpa ? (
                        <div>
                          <span className="font-mono-piq font-bold text-base sm:text-lg text-primary">₹{exp.ctcLpa} LPA</span>
                          <span className="block text-[10px] font-heading uppercase tracking-wider text-base-content/40">Package</span>
                        </div>
                      ) : null}
                      <div className="flex gap-1.5">
                        {!isVerified && (
                          <button
                            onClick={(e) => { e.stopPropagation(); navigate('/verify'); }}
                            className="btn btn-xs btn-outline rounded-lg font-heading text-[11px]"
                          >
                            Review
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate('/prep-hub', { state: { company: exp.company, role: exp.role } }); }}
                          className="btn btn-xs btn-ghost text-primary rounded-lg font-heading text-[11px]"
                        >
                          Practice →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredExperiences.length > 4 && (
              <div className="pt-4 text-center border-t border-base-300/60 mt-2">
                <button
                  onClick={() => setShowAllExps((prev) => !prev)}
                  className="btn btn-sm btn-ghost text-primary font-heading text-xs rounded-xl"
                >
                  {showAllExps
                    ? 'Show Fewer'
                    : 'Explore All'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Quick Platform Shortcuts ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => navigate('/college-portal')}
          className="p-5 rounded-3xl bg-secondary/10 border border-secondary/20 hover:border-secondary/40 shadow-card flex items-center justify-between text-left transition-all hover:scale-[1.01]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-secondary text-secondary-content flex items-center justify-center shrink-0 shadow-sm">
              <School size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-bold text-sm sm:text-base text-base-content">
                  Campus Placement Portal
                </h3>
                <span className="badge badge-secondary badge-xs font-heading font-bold">Segregated</span>
              </div>
              <p className="text-xs font-body text-base-content/60 mt-0.5">
                Filter on-campus vs off-campus drives for your specific university
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="text-secondary shrink-0" />
        </button>

        <button
          onClick={() => navigate('/leaderboard')}
          className="p-5 rounded-3xl bg-amber-500/10 border border-amber-500/20 hover:border-amber-500/40 shadow-card flex items-center justify-between text-left transition-all hover:scale-[1.01]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Trophy size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-bold text-sm sm:text-base text-base-content">
                  Contributor Leaderboard
                </h3>
                <span className="badge badge-warning badge-xs font-heading font-bold">Gamified</span>
              </div>
              <p className="text-xs font-body text-base-content/60 mt-0.5">
                Compete with campus peers and earn verification reputation points
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="text-amber-500 shrink-0" />
        </button>
      </div>

      {/* ── Full Experience Detail Modal ── */}
      {selectedExp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          onClick={() => setSelectedExp(null)}
        >
          <div
            className="w-full max-w-2xl bg-base-100 border border-base-300 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-2xl text-base-content">{selectedExp.company}</h3>
                  <span className="badge badge-outline badge-sm font-mono-piq">{selectedExp.role}</span>
                  {selectedExp.interviewType && (
                    <span className="badge badge-sm bg-base-200 text-base-content/75 font-heading">
                      {selectedExp.interviewType}
                    </span>
                  )}
                  <span className={`badge badge-sm font-heading ${
                    (selectedExp.verified || selectedExp.status === 'VERIFIED')
                      ? 'badge-success text-white'
                      : 'badge-warning text-amber-950'
                  }`}>
                    {(selectedExp.verified || selectedExp.status === 'VERIFIED') ? 'Verified' : 'Under Review'}
                  </span>
                </div>
                <p className="text-xs font-body text-base-content/60 flex items-center gap-2 flex-wrap">
                  <span>Shared by <span className="font-semibold text-base-content/85">{selectedExp.authorName || 'Student'}</span></span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary font-mono-piq font-bold text-[11px]">
                    <Trophy size={10} /> Rank #{getAuthorRank(selectedExp)}
                  </span>
                  <span>
                    {selectedExp.studentBranch ? `· ${selectedExp.studentBranch}` : ''}
                    {selectedExp.date ? ` · ${selectedExp.date}` : ''}
                    {` · ${selectedExp.upvotes || 0} upvotes / ${selectedExp.downvotes || 0} downvotes`}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {selectedExp.ctcLpa ? (
                  <div className="text-right">
                    <span className="font-mono-piq font-bold text-lg text-primary">₹{selectedExp.ctcLpa} LPA</span>
                    <span className="block text-[10px] font-heading uppercase tracking-wider text-base-content/45">Package</span>
                  </div>
                ) : null}
                <button className="btn btn-sm btn-circle btn-ghost" onClick={() => setSelectedExp(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            {selectedExp.overallSummary && (
              <div className="space-y-1.5">
                <h4 className="font-heading font-semibold text-xs uppercase tracking-wider text-base-content/55">
                  Full Interview Experience
                </h4>
                <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 text-sm font-body text-base-content/90 whitespace-pre-line leading-relaxed">
                  {selectedExp.overallSummary}
                </div>
              </div>
            )}

            {selectedExp.questions?.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-heading font-semibold text-xs uppercase tracking-wider text-base-content/55">
                  Interview Rounds & Questions ({selectedExp.questions.length})
                </h4>
                <div className="space-y-2.5">
                  {selectedExp.questions.map((q, idx) => (
                    <div key={q.id || idx} className="p-4 rounded-2xl border border-base-300 bg-base-100 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-heading font-semibold text-sm text-base-content">
                          {q.roundName || `Round ${idx + 1}`}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {q.category && <span className="badge badge-xs badge-outline">{q.category}</span>}
                          {q.difficulty && <span className="badge badge-xs bg-base-200 text-base-content/70">{q.difficulty}</span>}
                        </div>
                      </div>
                      <p className="text-sm font-body text-base-content/85 whitespace-pre-line">
                        {q.questionText}
                      </p>
                      {q.topics && (
                        <p className="text-xs font-mono-piq text-primary/80">
                          Topics: {q.topics}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-base-300">
              <button className="btn btn-sm btn-ghost rounded-xl" onClick={() => setSelectedExp(null)}>
                Close
              </button>
              {!(selectedExp.verified || selectedExp.status === 'VERIFIED') && (
                <button
                  className="btn btn-sm btn-outline rounded-xl"
                  onClick={() => {
                    setSelectedExp(null);
                    navigate('/verify');
                  }}
                >
                  Review / Upvote
                </button>
              )}
              <button
                className="btn btn-sm btn-primary rounded-xl"
                onClick={() => {
                  const co = selectedExp.company;
                  const ro = selectedExp.role;
                  setSelectedExp(null);
                  navigate('/prep-hub', { state: { company: co, role: ro } });
                }}
              >
                Practice with AI
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Assessment Launch Modal ── */}
      {showModal && (
        <dialog className="modal modal-open">
          <div className="modal-box bg-base-100 border border-base-300 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-w-lg">
            <button
              className="btn btn-sm btn-circle btn-ghost absolute right-4 top-4"
              onClick={() => setShowModal(false)}
            >
              <X size={15} />
            </button>
            <div className="flex items-center gap-2 mb-2">
              <span className="badge badge-primary badge-sm font-heading font-bold text-[10px]">
                Mock Interview
              </span>
              <span className="badge badge-outline badge-sm text-[10px] font-heading font-semibold text-primary">
                AI Coach Ready
              </span>
            </div>
            <h3 className="font-display font-bold text-2xl text-base-content">
              Amazon SDE 1 — Assessment Simulation
            </h3>
            <p className="font-body text-xs sm:text-sm text-base-content/65 mt-1.5 leading-relaxed">
              Launch a full mock interview session grounded strictly in authentic questions logged by verified candidates.
            </p>

            <div className="my-5 p-4 rounded-2xl bg-base-200/50 border border-base-300 text-xs font-body space-y-2">
              <div className="flex items-center gap-2 text-primary font-heading font-semibold">
                <CheckCircle2 size={15} />
                <span>Included in this session</span>
              </div>
              <p>• Round 1: Coding & Data Structures (Trees, Sliding Window)</p>
              <p>• Round 2: Low Level Design & Redis Rate Limiter</p>
              <p>• Round 3: Leadership Principles & Behavioral Evaluation</p>
            </div>

            <div className="modal-action flex justify-end gap-2.5">
              <button
                className="btn btn-ghost btn-sm rounded-xl font-heading text-xs"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm rounded-xl font-heading text-xs px-5 shadow-glow"
                onClick={() => {
                  setShowModal(false);
                  navigate('/prep-hub', { state: { company: 'Amazon', role: 'SDE 1' } });
                }}
              >
                Enter Practice Room
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => setShowModal(false)}>close</button>
          </form>
        </dialog>
      )}
    </div>
  );
};

export default Dashboard;
