import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchExperiences, fetchAnalyticsSummary, fetchVerifiedColleges } from '../services/apiService';
import {
  School, Building2, CheckCircle2, Bookmark, BookmarkCheck,
  TrendingUp, Award, ShieldCheck, ChevronRight, Filter,
  ArrowRight, Users, Briefcase, ThumbsUp, Calendar, Zap, Sparkles,
  ExternalLink, Plus
} from 'lucide-react';

const CollegePortal = () => {
  const navigate = useNavigate();
  const { user, collegeScope, setCollegeScope, isSaved, toggleBookmark } = useAuth();

  const [verifiedColleges, setVerifiedColleges] = useState([]);
  const [activeCollege, setActiveCollege] = useState(user?.college || collegeScope || '');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'On-Campus' | 'Off-Campus'
  const [experiences, setExperiences] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookmarkToast, setBookmarkToast] = useState(null);

  useEffect(() => {
    fetchVerifiedColleges().then((list) => {
      const names = list.map((c) => c.college).filter(Boolean);
      setVerifiedColleges(names);
      if (!activeCollege && names.length > 0) {
        setActiveCollege(names[0]);
      }
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchExperiences(activeCollege ? { college: activeCollege } : {}),
      fetchAnalyticsSummary(activeCollege)
    ]).then(([exps, analytics]) => {
      setExperiences(exps);
      setStats(analytics);
      setLoading(false);
    });
  }, [activeCollege]);

  const handleCollegeChange = (col) => {
    setActiveCollege(col);
    setCollegeScope(col);
  };

  const handleBookmarkClick = (exp) => {
    const saved = toggleBookmark(exp.id);
    setBookmarkToast(saved ? `Saved ${exp.company} experience to bookmarks` : `Removed from bookmarks`);
    setTimeout(() => setBookmarkToast(null), 2500);
  };

  const filteredExperiences = experiences.filter(exp => {
    if (filterType === 'ALL') return true;
    return exp.interviewType?.toLowerCase() === filterType.toLowerCase();
  });

  const onCampusCount = experiences.filter(e => e.interviewType === 'On-Campus').length;
  const offCampusCount = experiences.filter(e => e.interviewType === 'Off-Campus' || e.interviewType === 'Referral').length;

  return (
    <div className="space-y-8 pb-16 animate-fade-in">
      {/* Toast feedback */}
      {bookmarkToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral text-neutral-content px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-body border border-base-300 animate-fade-in">
          <BookmarkCheck size={16} className="text-primary" />
          <span>{bookmarkToast}</span>
        </div>
      )}

      {/* ── College Header Banner ── */}
      <div className="bg-base-100/80 border border-base-content/10 rounded-3xl shadow-2xl backdrop-blur-2xl overflow-hidden relative">
        <div className="h-32 bg-gradient-to-r from-primary/20 via-secondary/15 to-accent/20 relative flex items-center px-6 sm:px-8 border-b border-base-content/5">
          <div className="flex items-center justify-between w-full flex-wrap gap-3 relative z-10">
            <div className="flex items-center gap-2.5">
              <span className="badge badge-sm bg-base-100/90 text-primary border-primary/25 font-heading font-bold text-xs py-2 px-3 shadow-sm">
                Campus Placement Portal
              </span>
              <span className="badge badge-sm bg-base-100/80 text-base-content/70 border-base-300 font-mono-piq text-xs py-2 px-3">
                {user?.role === 'COLLEGE_TPO' ? 'Official TPO Login Active' : 'Campus Placement Cell'}
              </span>
            </div>

            {/* College selector dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading font-semibold text-base-content/60 hidden sm:inline">
                Campus View:
              </span>
              <select
                value={activeCollege}
                onChange={(e) => handleCollegeChange(e.target.value)}
                className="select select-sm select-bordered rounded-xl text-xs font-heading font-bold bg-base-100 border-base-300 shadow-sm focus:border-primary"
              >
                <option value="">All Verified Colleges</option>
                {verifiedColleges.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 pt-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-base-300/80">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-display font-bold text-xl shadow-sm shrink-0 border border-primary/20">
                <School size={28} />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-base-content tracking-tight">
                  {activeCollege}
                </h1>
                <p className="font-body text-xs sm:text-sm text-base-content/60 mt-1">
                  Official campus recruitment drives, verified interview rounds, and past offers.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/submit')}
                className="btn btn-primary btn-sm rounded-2xl font-heading text-xs px-5 shadow-glow hover:scale-[1.02] transition-transform gap-1.5"
              >
                <Plus size={15} />
                <span>Share {activeCollege.split(' ')[0]} Experience</span>
              </button>
            </div>
          </div>

          {/* College Specific Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300/80 space-y-1 hover:border-primary/40 transition-colors">
              <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
                Campus Experiences
              </p>
              <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-base-content">
                {experiences.length}
              </p>
              <p className="font-body text-[11px] text-base-content/50">Verified candidate logs</p>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300/80 space-y-1 hover:border-primary/40 transition-colors">
              <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
                On-Campus Drives
              </p>
              <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-primary">
                {onCampusCount}
              </p>
              <p className="font-body text-[11px] text-primary/70">TPO verified drives</p>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300/80 space-y-1 hover:border-secondary/40 transition-colors">
              <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
                Off-Campus / Referrals
              </p>
              <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-secondary">
                {offCampusCount}
              </p>
              <p className="font-body text-[11px] text-secondary/70">Peer shared</p>
            </div>

            <div className="p-4 rounded-2xl bg-base-200/40 border border-base-300/80 space-y-1 hover:border-accent/40 transition-colors">
              <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">
                Top Recruiters
              </p>
              <p className="font-heading font-bold text-base sm:text-lg text-base-content truncate">
                {activeCollege.includes('CVR') ? 'Amazon / Commvault' : activeCollege.includes('IIT') ? 'Uber / Google' : 'Nvidia / Atlassian'}
              </p>
              <p className="font-body text-[11px] text-base-content/50">Highest hiring volume</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Filters & Drive List ── */}
      <div className="flex items-center justify-between flex-wrap gap-4 pt-2">
        <div className="flex items-center gap-1.5 p-1 bg-base-200/60 rounded-2xl border border-base-300/80">
          {[
            { id: 'ALL', label: `All Drives (${experiences.length})` },
            { id: 'On-Campus', label: `On-Campus Only (${onCampusCount})` },
            { id: 'Off-Campus', label: `Off-Campus / Referrals (${offCampusCount})` }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`py-2 px-3.5 rounded-xl font-heading text-xs font-semibold transition-all ${
                filterType === tab.id
                  ? 'bg-base-100 text-primary shadow-sm border border-base-300'
                  : 'text-base-content/60 hover:text-base-content'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs font-body text-base-content/55">
          <ShieldCheck size={15} className="text-primary" />
          <span>Data scope strictly restricted to {activeCollege}</span>
        </div>
      </div>

      {/* Experiences Feed */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="skeleton h-36 rounded-3xl w-full" />)}
        </div>
      ) : filteredExperiences.length === 0 ? (
        <div className="text-center py-20 bg-base-100/70 border border-base-300 rounded-3xl p-8 space-y-4 backdrop-blur-xl">
          <Building2 size={38} className="mx-auto text-base-content/30" />
          <h3 className="font-heading font-bold text-lg text-base-content">
            No {filterType !== 'ALL' ? filterType : ''} Experiences Recorded for {activeCollege}
          </h3>
          <p className="font-body text-xs text-base-content/50 max-w-sm mx-auto">
            Be the first candidate from {activeCollege} to submit an interview experience and earn +25 reputation points.
          </p>
          <button
            onClick={() => navigate('/submit')}
            className="btn btn-primary btn-sm rounded-2xl px-6 font-heading text-xs shadow-glow"
          >
            Submit First Experience
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredExperiences.map((exp) => {
            const saved = isSaved(exp.id);
            return (
              <div
                key={exp.id}
                className="bg-base-100/80 border border-base-content/10 hover:border-primary/40 rounded-3xl p-6 sm:p-7 shadow-card hover:shadow-glow backdrop-blur-xl transition-all space-y-4 relative group hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display font-bold text-lg sm:text-xl text-base-content">
                        {exp.company}
                      </h3>
                      <span className="font-body text-sm text-base-content/60">— {exp.role}</span>
                      
                      {/* On-Campus vs Off-Campus Badge */}
                      <span className={`badge badge-sm font-heading font-semibold text-[11px] px-2.5 py-1 ${
                        exp.interviewType === 'On-Campus'
                          ? 'badge-primary text-primary-content'
                          : 'badge-outline border-secondary text-secondary'
                      }`}>
                        {exp.interviewType}
                      </span>

                      {/* College TPO Verified Seal */}
                      {exp.collegeVerified && (
                        <span className="badge badge-sm badge-success font-heading font-semibold text-[10px] gap-1 px-2.5 py-1">
                          <CheckCircle2 size={11} /> {activeCollege.split(' ')[0]} TPO Endorsed
                        </span>
                      )}
                    </div>

                    <p className="font-mono-piq text-xs text-base-content/50 flex items-center gap-3">
                      <span>Package: <strong className="text-base-content font-bold">₹{exp.ctcLpa} LPA</strong></span>
                      <span>·</span>
                      <span>Date: {exp.date}</span>
                      <span>·</span>
                      <span>Author: {exp.authorName || 'Student'}</span>
                    </p>
                  </div>

                  {/* Top right actions: Bookmark & Upvotes */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleBookmarkClick(exp)}
                      className={`btn btn-sm btn-circle border border-base-300 transition-all ${
                        saved
                          ? 'bg-primary text-primary-content border-primary'
                          : 'btn-ghost text-base-content/50 hover:text-primary'
                      }`}
                      title={saved ? 'Remove Bookmark' : 'Save Experience'}
                    >
                      {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                    </button>

                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-success/10 text-success text-xs font-mono-piq font-bold">
                      <ThumbsUp size={13} />
                      <span>+{exp.upvotes}</span>
                    </div>
                  </div>
                </div>

                <p className="font-body text-xs sm:text-sm text-base-content/80 leading-relaxed bg-base-200/40 p-4 rounded-2xl border border-base-300/80">
                  "{exp.overallSummary}"
                </p>

                {/* Round Questions Summary */}
                {exp.questions && exp.questions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="font-heading text-[11px] uppercase tracking-wider text-base-content/40 font-semibold">
                      Interview Rounds ({exp.questions.length} Rounds Detailed)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {exp.questions.map((q, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-2xl bg-base-200/30 border border-base-300 flex items-start justify-between gap-3 text-xs font-body hover:border-primary/30 transition-colors"
                        >
                          <div className="space-y-0.5">
                            <span className="font-mono-piq text-[10px] text-primary font-bold uppercase">
                              {q.roundName}
                            </span>
                            <p className="text-base-content/80 line-clamp-2">{q.questionText}</p>
                          </div>
                          <span className="badge badge-xs badge-outline font-mono text-[9px] shrink-0 mt-0.5">
                            {q.difficulty || 'Medium'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-base-300 flex-wrap gap-2">
                  <span className="text-[11px] font-mono-piq text-base-content/40">
                    Record ID: {activeCollege.split(' ')[0].toLowerCase()}-drive-{exp.id}
                  </span>
                  <button
                    onClick={() => navigate('/prep-hub', { state: { company: exp.company, role: exp.role } })}
                    className="btn btn-primary btn-outline btn-xs rounded-xl font-heading text-xs gap-1 hover:shadow-glow"
                  >
                    <span>Practice in AI Prep Hub</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CollegePortal;
