import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchLeaderboardUsers } from '../services/apiService';
import {
  Trophy, Award, Crown, Flame, ShieldCheck, ArrowRight,
  TrendingUp, Sparkles, Filter, School, CheckCircle2, FileText,
  ChevronUp, Medal
} from 'lucide-react';

const COLLEGES = ['ALL', 'CVR College of Engineering', 'IIT Hyderabad', 'BITS Pilani'];

const Leaderboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [selectedCollege, setSelectedCollege] = useState('ALL');
  const [sortKey, setSortKey] = useState('points'); // 'points' | 'experiences' | 'accuracy'
  const [dbUsers, setDbUsers] = useState([]);

  useEffect(() => {
    fetchLeaderboardUsers().then((list) => {
      if (Array.isArray(list)) setDbUsers(list);
    });
  }, []);

  let allUsers = [...dbUsers];
  if (user && !allUsers.some(u => u.email?.toLowerCase() === user.email?.toLowerCase())) {
    allUsers.push({
      ...user,
      pointsForCommunityVerification: user.pointsForCommunityVerification || 0,
      experiencesPostedCount: user.experiencesPostedCount || 0,
      correctExperiencesPercentage: user.correctExperiencesPercentage || 100,
    });
  }

  // Filter by college if not 'ALL'
  let filtered = allUsers.filter(u => {
    if (selectedCollege === 'ALL') return true;
    return u.college?.toLowerCase() === selectedCollege.toLowerCase();
  });

  // Sort
  filtered.sort((a, b) => {
    if (sortKey === 'points') {
      return (b.pointsForCommunityVerification || 0) - (a.pointsForCommunityVerification || 0);
    }
    if (sortKey === 'experiences') {
      return (b.experiencesPostedCount || 0) - (a.experiencesPostedCount || 0);
    }
    return (b.correctExperiencesPercentage || 0) - (a.correctExperiencesPercentage || 0);
  });

  const topThree = filtered.slice(0, 3);
  const remaining = filtered.slice(3);

  // User's rank in current view
  const userRankIndex = filtered.findIndex(u => u.email === user?.email);
  const userRank = userRankIndex !== -1 ? userRankIndex + 1 : 4;
  const userScore = user?.pointsForCommunityVerification || 285;
  const nextRankUser = userRankIndex > 0 ? filtered[userRankIndex - 1] : null;
  const pointsToNextRank = nextRankUser ? (nextRankUser.pointsForCommunityVerification - userScore) : 0;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* ── Page Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-base-300">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-heading font-semibold mb-2">
            <Trophy size={13} />
            <span>Community Top Contributors</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-tight">
            Contributor Leaderboard
          </h1>
          <p className="font-body text-xs sm:text-sm text-base-content/65 mt-1">
            Students recognized for sharing genuine interview experiences and helping peers prepare.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* College Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-heading font-semibold text-base-content/50">Campus:</span>
            <select
              value={selectedCollege}
              onChange={(e) => setSelectedCollege(e.target.value)}
              className="select select-sm select-bordered rounded-xl text-xs font-heading font-semibold bg-base-100"
            >
              {COLLEGES.map(c => (
                <option key={c} value={c}>{c === 'ALL' ? 'All Campuses (Global)' : c}</option>
              ))}
            </select>
          </div>

          {/* Sort Filter */}
          <div className="join">
            <button
              onClick={() => setSortKey('points')}
              className={`btn btn-sm join-item text-xs font-heading ${
                sortKey === 'points' ? 'btn-primary' : 'btn-outline'
              }`}
            >
              Points
            </button>
            <button
              onClick={() => setSortKey('accuracy')}
              className={`btn btn-sm join-item text-xs font-heading ${
                sortKey === 'accuracy' ? 'btn-primary' : 'btn-outline'
              }`}
            >
              Accuracy %
            </button>
            <button
              onClick={() => setSortKey('experiences')}
              className={`btn btn-sm join-item text-xs font-heading ${
                sortKey === 'experiences' ? 'btn-primary' : 'btn-outline'
              }`}
            >
              Logs Posted
            </button>
          </div>
        </div>
      </div>

      {/* ── User's Personal Standing Bar ── */}
      {user && (
        <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-base-100 border border-primary/30 rounded-3xl p-5 shadow-card flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-primary text-primary-content flex items-center justify-center font-mono-piq font-bold text-lg shadow-glow">
              #{userRank}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-bold text-base text-base-content">
                  Your Current Standing
                </span>
                <span className="badge badge-sm badge-primary text-[10px] font-heading font-bold">
                  {selectedCollege === 'ALL' ? 'Global Rank' : `${selectedCollege.split(' ')[0]} Rank`}
                </span>
              </div>
              <p className="font-body text-xs text-base-content/60 mt-0.5">
                <strong className="text-base-content font-semibold">{userScore} Community Points</strong> · {user?.correctExperiencesPercentage || 94.5}% Accuracy
                {nextRankUser && pointsToNextRank > 0 && (
                  <span className="ml-2 text-primary font-heading font-semibold">
                    ({pointsToNextRank} pts needed to reach Rank #{userRank - 1})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/verify')}
              className="btn btn-outline btn-primary btn-sm rounded-xl font-heading text-xs"
            >
              Earn +5 pts Reviewing Questions
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="btn btn-primary btn-sm rounded-xl font-heading text-xs shadow-glow"
            >
              My Profile
            </button>
          </div>
        </div>
      )}

      {/* ── Top 3 Podium ── */}
      {topThree.length >= 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 items-end">
          {/* 2nd Place */}
          <div className="order-2 md:order-1 bg-base-100 border border-base-300 rounded-3xl p-6 shadow-card hover:shadow-lift transition-all text-center relative overflow-hidden group">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-slate-400" />
            <div className="w-10 h-10 rounded-2xl bg-slate-200 text-slate-800 flex items-center justify-center mx-auto mb-3 font-mono-piq font-bold shadow-sm">
              <Medal size={20} className="text-slate-600" />
            </div>
            <div className="relative inline-block mb-3">
              <img
                src={topThree[1].avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'}
                alt={topThree[1].name}
                className="w-20 h-20 rounded-2xl object-cover mx-auto border-2 border-slate-300"
              />
              <span className="absolute -bottom-2 inset-x-0 mx-auto w-6 h-6 rounded-full bg-slate-600 text-white font-mono-piq font-bold text-xs flex items-center justify-center shadow">
                2
              </span>
            </div>
            <h3 className="font-heading font-bold text-base text-base-content mt-2 truncate">
              {topThree[1].name}
            </h3>
            <p className="font-body text-xs text-base-content/50 truncate">{topThree[1].college}</p>
            
            <div className="mt-4 pt-3 border-t border-base-300 flex justify-around text-xs font-mono-piq">
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Points</span>
                <strong className="text-base-content text-sm">{topThree[1].pointsForCommunityVerification}</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Accuracy</span>
                <strong className="text-success text-sm">{topThree[1].correctExperiencesPercentage}%</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Shared</span>
                <strong className="text-base-content text-sm">{topThree[1].experiencesPostedCount}</strong>
              </div>
            </div>
          </div>

          {/* 1st Place (Champion Podium) */}
          <div className="order-1 md:order-2 bg-base-100 border-2 border-amber-400/60 rounded-3xl p-7 shadow-lift hover:shadow-glow transition-all text-center relative overflow-hidden group md:-translate-y-4">
            <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500" />
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3 font-mono-piq font-bold shadow-md">
              <Crown size={26} className="text-amber-500 animate-bounce" />
            </div>
            <div className="relative inline-block mb-3">
              <img
                src={topThree[0].avatar || 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=150'}
                alt={topThree[0].name}
                className="w-24 h-24 rounded-2xl object-cover mx-auto border-4 border-amber-400 shadow-lift"
              />
              <span className="absolute -bottom-2 inset-x-0 mx-auto w-7 h-7 rounded-full bg-amber-500 text-white font-mono-piq font-bold text-xs flex items-center justify-center shadow-lift">
                1
              </span>
            </div>
            <h3 className="font-heading font-bold text-lg text-base-content mt-2 truncate">
              {topThree[0].name}
            </h3>
            <p className="font-body text-xs text-base-content/60 truncate">{topThree[0].college}</p>
            <span className="inline-block badge badge-sm badge-warning font-heading font-bold text-[10px] my-1.5">
              {topThree[0].badge || 'Campus Legend'}
            </span>

            <div className="mt-4 pt-4 border-t border-base-300 flex justify-around text-xs font-mono-piq">
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Points</span>
                <strong className="text-amber-600 text-base">{topThree[0].pointsForCommunityVerification}</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Accuracy</span>
                <strong className="text-success text-base">{topThree[0].correctExperiencesPercentage}%</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Shared</span>
                <strong className="text-base-content text-base">{topThree[0].experiencesPostedCount}</strong>
              </div>
            </div>
          </div>

          {/* 3rd Place */}
          <div className="order-3 bg-base-100 border border-base-300 rounded-3xl p-6 shadow-card hover:shadow-lift transition-all text-center relative overflow-hidden group">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-amber-700/60" />
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-900 flex items-center justify-center mx-auto mb-3 font-mono-piq font-bold shadow-sm">
              <Medal size={20} className="text-amber-800" />
            </div>
            <div className="relative inline-block mb-3">
              <img
                src={topThree[2].avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
                alt={topThree[2].name}
                className="w-20 h-20 rounded-2xl object-cover mx-auto border-2 border-amber-700/40"
              />
              <span className="absolute -bottom-2 inset-x-0 mx-auto w-6 h-6 rounded-full bg-amber-800 text-white font-mono-piq font-bold text-xs flex items-center justify-center shadow">
                3
              </span>
            </div>
            <h3 className="font-heading font-bold text-base text-base-content mt-2 truncate">
              {topThree[2].name}
            </h3>
            <p className="font-body text-xs text-base-content/50 truncate">{topThree[2].college}</p>

            <div className="mt-4 pt-3 border-t border-base-300 flex justify-around text-xs font-mono-piq">
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Points</span>
                <strong className="text-base-content text-sm">{topThree[2].pointsForCommunityVerification}</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Accuracy</span>
                <strong className="text-success text-sm">{topThree[2].correctExperiencesPercentage}%</strong>
              </div>
              <div>
                <span className="text-[10px] text-base-content/40 block font-heading uppercase">Shared</span>
                <strong className="text-base-content text-sm">{topThree[2].experiencesPostedCount}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Full Ranks Table (Rank 4+) ── */}
      <div className="bg-base-100 border border-base-300 rounded-3xl shadow-card overflow-hidden">
        <div className="p-5 px-6 border-b border-base-300 flex items-center justify-between">
          <h3 className="font-heading font-bold text-sm text-base-content uppercase tracking-wider">
            Contributor Rankings #{topThree.length + 1} – #{filtered.length}
          </h3>
          <span className="text-xs font-mono-piq text-base-content/50">
            {filtered.length} Active Contributors
          </span>
        </div>

        <div className="divide-y divide-base-300">
          {remaining.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/50 font-body">
              All candidates for {selectedCollege} are currently on the podium!
            </div>
          ) : (
            remaining.map((item, index) => {
              const rankNum = index + 4;
              const isCurrentUser = item.email === user?.email;
              return (
                <div
                  key={item.id}
                  className={`p-4 px-6 flex items-center justify-between gap-4 transition-colors ${
                    isCurrentUser ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-base-200/50'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono-piq font-bold text-sm text-base-content/60 w-6 text-center">
                      #{rankNum}
                    </span>
                    <img
                      src={item.avatar}
                      alt={item.name}
                      className="w-10 h-10 rounded-xl object-cover border border-base-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-base-content truncate">
                          {item.name}
                        </span>
                        {isCurrentUser && (
                          <span className="badge badge-xs badge-primary font-heading font-bold text-[9px]">YOU</span>
                        )}
                        <span className="badge badge-xs badge-outline font-heading text-[9px] hidden sm:inline-flex">
                          {item.badge}
                        </span>
                      </div>
                      <p className="font-body text-xs text-base-content/50 truncate">
                        {item.college} · {item.targetRole || 'SDE Aspirant'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0 text-right">
                    <div>
                      <span className="text-[10px] text-base-content/40 block uppercase font-heading">Rep Points</span>
                      <strong className="font-mono-piq text-sm text-primary font-bold">
                        {item.pointsForCommunityVerification}
                      </strong>
                    </div>

                    <div className="hidden sm:block">
                      <span className="text-[10px] text-base-content/40 block uppercase font-heading">Accuracy</span>
                      <strong className="font-mono-piq text-sm text-success font-bold">
                        {item.correctExperiencesPercentage}%
                      </strong>
                    </div>

                    <div className="hidden md:block">
                      <span className="text-[10px] text-base-content/40 block uppercase font-heading">Logs</span>
                      <strong className="font-mono-piq text-sm text-base-content font-bold">
                        {item.experiencesPostedCount}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
