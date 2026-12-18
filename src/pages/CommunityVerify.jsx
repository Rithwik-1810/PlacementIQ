import React, { useState, useEffect } from 'react';
import { ThumbsUp, ThumbsDown, Flag, MessageSquare, Award, CheckCircle } from 'lucide-react';
import { fetchExperiences, voteExperience } from '../services/apiService';
import { useAuth } from '../context/AuthContext';

const CommunityVerify = () => {
  const { user, recordVerificationVote } = useAuth();
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('ALL');
  const [userScore, setUserScore] = useState(user?.pointsForCommunityVerification || 285);
  const [voted, setVoted]     = useState({});
  const [flagged, setFlagged] = useState({});

  useEffect(() => {
    if (user?.pointsForCommunityVerification) {
      setUserScore(user.pointsForCommunityVerification);
    }
  }, [user]);

  useEffect(() => { fetchExperiences().then(d => { setItems(d); setLoading(false); }); }, []);

  const handleVote = async (id, type) => {
    if (voted[id] === type) return;
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const upD   = type === 'up'   ? 1 : (voted[id] === 'up'   ? -1 : 0);
      const downD = type === 'down' ? 1 : (voted[id] === 'down' ? -1 : 0);
      return { ...item, upvotes: item.upvotes + upD, downvotes: item.downvotes + downD };
    }));
    setVoted(p => ({ ...p, [id]: type }));
    setUserScore(p => p + 5);
    if (recordVerificationVote) {
      recordVerificationVote();
    }
    await voteExperience(id, type);
  };

  const shown = items.filter(item =>
    filter === 'VERIFIED' ? (item.verified || item.status === 'VERIFIED') :
    filter === 'PENDING'  ? (!item.verified && item.status !== 'VERIFIED') : true
  );
  const verifiedCount = items.filter(i => i.verified || i.status === 'VERIFIED').length;
  const pendingCount  = items.filter(i => !i.verified && i.status !== 'VERIFIED').length;

  return (
    <div className="space-y-8">

      {/* Header */}
      <div className="flex items-start justify-between pb-6 border-b border-base-300 flex-wrap gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-display">Community Verification</h1>
          <p className="font-body text-base sm:text-lg text-base-content/65 mt-1.5">Student review · Verified interview rounds are added to the preparation bank.</p>
        </div>
        {/* Minimal reputation indicator */}
        <div className="flex items-center gap-2.5">
          <Award size={18} className="text-primary/70" />
          <span className="font-mono-piq font-bold text-lg text-base-content">{userScore}</span>
          <span className="font-heading text-xs uppercase tracking-wider text-base-content/50 font-semibold">Rep</span>
        </div>
      </div>

      {/* Stats — bordered container with shadow */}
      <div className="grid grid-cols-3 border border-base-300 rounded-2xl shadow-card overflow-hidden">
        <div className="px-6 sm:px-8 py-6 hover:bg-base-200/50 transition-colors">
          <p className="font-heading text-xs uppercase tracking-wider text-base-content/55 font-semibold mb-2">Verified</p>
          <p className="font-mono-piq font-bold text-3xl sm:text-4xl text-base-content leading-none">{verifiedCount}</p>
        </div>
        <div className="px-6 sm:px-8 py-6 border-l border-r border-base-300 hover:bg-base-200/50 transition-colors">
          <p className="font-heading text-xs uppercase tracking-wider text-base-content/55 font-semibold mb-2">Under Review</p>
          <p className="font-mono-piq font-bold text-3xl sm:text-4xl text-base-content leading-none">{pendingCount}</p>
        </div>
        <div className="px-6 sm:px-8 py-6 hover:bg-base-200/50 transition-colors">
          <p className="font-heading text-xs uppercase tracking-wider text-base-content/55 font-semibold mb-2">Your Rep</p>
          <p className="font-mono-piq font-bold text-3xl sm:text-4xl text-base-content leading-none">{userScore}</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 border-b border-base-300 pb-0">
        {[['ALL','All'],['VERIFIED','Verified'],['PENDING','Under Review']].map(([v,l]) => (
          <button key={v}
            className={`pb-3.5 px-5 font-heading text-sm font-semibold border-b-2 transition-all -mb-px ${
              filter === v
                ? 'border-primary text-primary'
                : 'border-transparent text-base-content/40 hover:text-base-content'
            }`}
            onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-24 rounded-2xl w-full" />)}
        </div>
      ) : shown.length === 0 ? (
        <div className="text-center py-16">
          <p className="font-body text-base text-base-content/50">No submissions in this category yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-base-300">
          {shown.map(item => {
            const net = (item.upvotes || 0) - (item.downvotes || 0);
            const isV = item.verified || item.status === 'VERIFIED';
            const q   = item.questions?.[0];
            return (
              <div key={item.id} className="flex gap-5 py-5 sm:py-6 hover:bg-base-200/40 hover:shadow-card -mx-3 px-4 rounded-2xl transition-all border border-transparent hover:border-base-300">

                {/* Vote column */}
                <div className="flex flex-col items-center gap-1.5 w-9 shrink-0 pt-1">
                  <button
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-base-300 ${voted[item.id] === 'up' ? 'text-primary' : 'text-base-content/35'}`}
                    onClick={() => handleVote(item.id, 'up')}
                  ><ThumbsUp size={14} /></button>
                  <span className={`font-mono-piq text-base font-bold leading-none ${net > 0 ? 'text-primary' : net < 0 ? 'text-base-content/40' : 'text-base-content/50'}`}>{net}</span>
                  <button
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-base-300 ${voted[item.id] === 'down' ? 'text-base-content/70' : 'text-base-content/30'}`}
                    onClick={() => handleVote(item.id, 'down')}
                  ><ThumbsDown size={14} /></button>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between flex-wrap gap-2 mb-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-heading font-bold text-base sm:text-lg text-base-content">{item.company}</span>
                      <span className="text-base-content/30 text-sm">—</span>
                      <span className="font-body text-sm font-medium text-base-content/65">{item.role}</span>
                      {item.interviewType && (
                        <span className="font-body text-xs text-base-content/50 border border-base-300 px-2.5 py-0.5 rounded-full">{item.interviewType}</span>
                      )}
                      <span className="font-mono-piq text-sm text-primary font-semibold">₹{item.ctcLpa}L</span>
                    </div>
                    {/* Status indicator */}
                    {isV
                      ? <span className="flex items-center gap-1.5 font-heading text-xs font-semibold text-primary uppercase tracking-wide">
                          <CheckCircle size={13} /> Verified
                        </span>
                      : <span className="font-heading text-xs font-semibold text-base-content/45 uppercase tracking-wide">Under Review</span>
                    }
                  </div>

                  {q && (
                    <div className="pl-3.5 border-l-2 border-base-300 hover:border-primary/40 transition-colors mb-3.5">
                      <p className="font-heading text-xs uppercase tracking-wider text-base-content/50 mb-1 font-semibold">{q.roundName}</p>
                      <p className="font-body text-sm sm:text-base text-base-content/70 leading-relaxed">{q.questionText || item.overallSummary}</p>
                      {q.topics && (
                        <span className="font-mono-piq text-xs text-base-content/45 mt-1.5 block">#{q.topics}</span>
                      )}
                    </div>
                  )}

                  {flagged[item.id] && (
                    <p className="font-body text-sm text-base-content/50 mb-2 italic">Flagged for moderation review.</p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="flex items-center gap-1.5 font-body text-xs sm:text-sm text-base-content/45">
                      <MessageSquare size={13} /> 4 peer reviews
                    </span>
                    <button
                      className="font-body text-xs sm:text-sm text-base-content/40 hover:text-base-content flex items-center gap-1.5 transition-colors"
                      onClick={() => setFlagged(p => ({ ...p, [item.id]: true }))}
                    >
                      <Flag size={13} /> Report
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CommunityVerify;
