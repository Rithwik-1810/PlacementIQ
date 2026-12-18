import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../App';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { requestCollegeTpoAccount } from '../services/apiService';
import {
  Lock, Mail, ArrowRight, Eye, EyeOff, ShieldCheck,
  Sparkles, Sun, Moon, AlertCircle, School, User,
  Building2, ShieldAlert, CheckCircle2, GraduationCap,
  TrendingUp, Award, Zap, Check, ChevronRight, X
} from 'lucide-react';

const recruiterLogos = [
  { name: 'Amazon', ctc: '₹32 - 45 LPA' },
  { name: 'Google', ctc: '₹38 - 55 LPA' },
  { name: 'Microsoft', ctc: '₹28 - 42 LPA' },
  { name: 'Commvault', ctc: '₹31.5 LPA' },
  { name: 'Atlassian', ctc: '₹48 - 60 LPA' },
  { name: 'Goldman Sachs', ctc: '₹24 - 36 LPA' },
];

const SignIn = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);

  // Active login type: 'STUDENT' | 'COLLEGE_TPO' | 'ADMIN'
  const [loginType, setLoginType] = useState('STUDENT');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fillFeedback, setFillFeedback] = useState(null);

  // TPO Registration / Request Modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [requestForm, setRequestForm] = useState({
    college: '',
    campusCode: '',
    coordinatorName: '',
    email: '',
    password: 'password123',
    phone: '',
    studentCount: 1200,
  });

  const triggerFillFeedback = (label) => {
    setFillFeedback(label);
    setTimeout(() => setFillFeedback(null), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await login({ email, password });
      const userRole = res?.user?.role;
      if (userRole === 'SUPER_ADMIN' || loginType === 'ADMIN') {
        navigate('/admin');
      } else if (userRole === 'COLLEGE_TPO' || loginType === 'COLLEGE_TPO') {
        navigate('/college-portal');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Invalid credentials. Please verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLoginType = (type) => {
    setLoginType(type);
    setError('');
    if (type === 'STUDENT') {
      setEmail('rithwik@cvr.ac.in');
      setPassword('password123');
      triggerFillFeedback('Student credentials loaded');
    } else if (type === 'COLLEGE_TPO') {
      setEmail('cvr.placement@cvr.ac.in');
      setPassword('cvr123');
      triggerFillFeedback('CVR TPO credentials loaded');
    } else if (type === 'ADMIN') {
      setEmail('admin@placementiq.com');
      setPassword('admin123');
      triggerFillFeedback('Super Admin credentials loaded');
    }
  };

  const handleTpoDemoSelect = (selectedEmail, selectedPassword, label) => {
    setEmail(selectedEmail);
    setPassword(selectedPassword);
    setError('');
    triggerFillFeedback(`${label} loaded`);
  };

  const handleRequestTpoSubmit = async (e) => {
    e.preventDefault();
    if (!requestForm.college || !requestForm.email || !requestForm.coordinatorName) {
      alert('Please fill out all required fields.');
      return;
    }
    await requestCollegeTpoAccount(requestForm);
    setRequestSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col justify-between relative overflow-hidden bg-grid-tech">
      {/* Ambient background glowing orbs */}
      <div className="absolute -top-40 -left-40 w-[550px] h-[550px] bg-primary/15 rounded-full blur-[130px] pointer-events-none animate-blob" />
      <div className="absolute -bottom-40 -right-40 w-[550px] h-[550px] bg-secondary/15 rounded-full blur-[130px] pointer-events-none animate-blob-slow" />
      <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[350px] h-[350px] bg-accent/8 rounded-full blur-[100px] pointer-events-none animate-pulse-glow" />

      {/* ── Top Header / Brand Bar ── */}
      <header className="relative z-30 w-full px-6 lg:px-12 py-5 flex items-center justify-between border-b border-base-content/5 backdrop-blur-md bg-base-100/40">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-content shadow-glow transition-transform group-hover:scale-105">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <rect width="22" height="22" rx="5" fill="currentColor" />
              <path d="M6 16 L11 6 L16 16" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <path d="M8.5 12.5 H13.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-lg text-base-content tracking-tight">PlacementIQ</span>
              <span className="badge badge-xs badge-primary font-mono-piq font-bold py-1.5 px-2">v2.4</span>
            </div>
            <p className="text-[10px] font-body text-base-content/40 tracking-wider hidden sm:block">Campus Placement Intelligence</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {/* Quick toggle to Super Admin Portal */}
          <button
            type="button"
            onClick={() => handleSelectLoginType('ADMIN')}
            className={`btn btn-xs rounded-xl font-heading text-[11px] gap-1.5 transition-all ${
              loginType === 'ADMIN'
                ? 'btn-error text-white shadow-sm'
                : 'btn-ghost text-base-content/60 hover:text-error'
            }`}
          >
            <ShieldAlert size={13} />
            <span>Master Admin</span>
          </button>

          <button
            onClick={toggleTheme}
            className="btn btn-ghost btn-sm btn-circle text-base-content/60 hover:text-base-content"
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* ── Main Hero Split View (Landing Page Style) ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12 flex flex-col lg:flex-row items-center justify-between gap-12 relative z-20">
        
        {/* ── Left Column: Visual Showcase & Dynamic Campus Intelligence Canvas ── */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center space-y-6">
          {/* Live system status pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-base-200/80 border border-base-300 backdrop-blur-md shadow-card w-fit animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-heading font-semibold text-xs text-base-content/80">
              Live Network Active across 48+ University Campuses
            </span>
          </div>

          {/* Hero Headlines */}
          <div className="space-y-3">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-base-content tracking-tight leading-[1.12]">
              Campus Placement <br />
              <span className="text-gradient">Intelligence, Segregated</span> <br />
              by Institution.
            </h1>
            <p className="font-body text-sm sm:text-base text-base-content/65 max-w-lg leading-relaxed">
              Real interview rounds, CTC offer benchmarks, and AI-powered practice. Normal users explore globally, while institutional TPOs govern strictly their own university records.
            </p>
          </div>

          {/* ── Dynamic Floating Intelligence Card (Changes with active login type) ── */}
          <div className="relative pt-2">
            {/* Student Mode Showcase */}
            {loginType === 'STUDENT' && (
              <div className="p-5 rounded-3xl bg-base-100/70 border border-base-300 backdrop-blur-xl shadow-2xl relative overflow-hidden animate-fade-in">
                <div className="flex items-center justify-between pb-3 border-b border-base-300">
                  <div className="flex items-center gap-2">
                    <span className="badge badge-primary badge-sm font-heading font-bold text-[10px]">
                      Student Candidate
                    </span>
                    <span className="font-mono-piq text-xs font-bold text-base-content">Amazon SDE 1</span>
                  </div>
                  <span className="badge badge-success badge-xs font-heading">Verified Off-Campus</span>
                </div>
                <div className="py-3 space-y-2">
                  <p className="font-heading font-semibold text-xs text-base-content">
                    "Round 3: Token Bucket Rate Limiter with Redis synchronization & fallback."
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="badge badge-outline badge-xs text-[10px] font-heading font-semibold text-primary">Frequently Asked (96% Match)</span>
                    <span className="badge badge-outline badge-xs text-[10px] font-mono-piq">₹32 LPA CTC</span>
                    <span className="badge badge-outline badge-xs text-[10px] font-mono-piq text-primary">+285 Review Pts</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-base-300 flex items-center justify-between text-[11px] font-body text-base-content/60">
                  <span>Verified by 38 Students</span>
                  <span className="text-primary font-heading font-semibold">94.5% Accuracy Rate</span>
                </div>
              </div>
            )}

            {/* College TPO Mode Showcase */}
            {loginType === 'COLLEGE_TPO' && (
              <div className="p-5 rounded-3xl bg-base-100/70 border border-secondary/30 backdrop-blur-xl shadow-2xl relative overflow-hidden animate-fade-in">
                <div className="flex items-center justify-between pb-3 border-b border-base-300">
                  <div className="flex items-center gap-2">
                    <span className="badge badge-secondary badge-sm font-heading font-bold text-[10px]">
                      Official TPO Cell
                    </span>
                    <span className="font-mono-piq text-xs font-bold text-base-content">CVR College of Eng.</span>
                  </div>
                  <span className="badge badge-outline badge-secondary badge-xs font-heading">Campus Segregated</span>
                </div>
                <div className="py-3 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-base-200/60 border border-base-300">
                    <p className="font-mono-piq font-bold text-lg text-secondary">24</p>
                    <p className="text-[10px] font-body text-base-content/50">On-Campus Drives</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-base-200/60 border border-base-300">
                    <p className="font-mono-piq font-bold text-lg text-success">140</p>
                    <p className="text-[10px] font-body text-base-content/50">Verified Offers</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-base-200/60 border border-base-300">
                    <p className="font-mono-piq font-bold text-lg text-primary">₹44 LPA</p>
                    <p className="text-[10px] font-body text-base-content/50">Highest Package</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-base-300 flex items-center justify-between text-[11px] font-body text-base-content/60">
                  <span className="flex items-center gap-1 text-secondary font-heading font-semibold">
                    <ShieldCheck size={13} /> TPO Endorsed Logs Only
                  </span>
                  <span>Super Admin Governed</span>
                </div>
              </div>
            )}

            {/* Super Admin Mode Showcase */}
            {loginType === 'ADMIN' && (
              <div className="p-5 rounded-3xl bg-base-100/70 border border-error/30 backdrop-blur-xl shadow-2xl relative overflow-hidden animate-fade-in">
                <div className="flex items-center justify-between pb-3 border-b border-base-300">
                  <div className="flex items-center gap-2">
                    <span className="badge badge-error text-white badge-sm font-heading font-bold text-[10px]">
                      Parent Authority
                    </span>
                    <span className="font-mono-piq text-xs font-bold text-base-content">Central Governance</span>
                  </div>
                  <span className="badge badge-outline badge-error badge-xs font-heading">Platform Root</span>
                </div>
                <div className="py-3 space-y-2">
                  <p className="font-heading font-semibold text-xs text-base-content">
                    Overseeing all Institutional College TPOs, reviewing account applications, and auditing drive logs.
                  </p>
                  <div className="flex gap-2 text-xs font-mono-piq">
                    <span className="text-success font-bold">● 48 Colleges Active</span>
                    <span className="text-warning font-bold">● 3 Pending Authorization</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-base-300 flex items-center justify-between text-[11px] font-body text-base-content/60">
                  <span>admin@placementiq.com</span>
                  <span className="text-error font-heading font-semibold">Full Governance Access</span>
                </div>
              </div>
            )}
          </div>

          {/* Real-time Recruiter CTC Ticker */}
          <div className="pt-2 hidden sm:block">
            <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-base-content/40 mb-2">
              Audited Tech Placement Drives
            </p>
            <div className="flex flex-wrap gap-2">
              {recruiterLogos.map((item) => (
                <div
                  key={item.name}
                  className="px-3 py-1.5 rounded-xl bg-base-200/50 border border-base-300 text-xs font-body flex items-center gap-2 backdrop-blur-sm hover:border-primary/40 transition-colors"
                >
                  <span className="font-heading font-semibold text-base-content">{item.name}</span>
                  <span className="font-mono-piq text-[10px] text-primary">{item.ctc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right Column: Interactive Modern Login Card ── */}
        <div className="w-full lg:w-1/2 max-w-md lg:max-w-lg">
          <div className="bg-base-100/85 border border-base-content/10 rounded-3xl shadow-2xl backdrop-blur-2xl p-6 sm:p-8 relative overflow-hidden transition-all">
            
            {/* Ambient inner glow */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

            {/* Notification Feedback Toast */}
            {fillFeedback && (
              <div className="absolute top-4 right-4 z-40 bg-neutral text-neutral-content px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-body border border-base-300 animate-fade-in">
                <Check size={13} className="text-success" />
                <span>{fillFeedback}</span>
              </div>
            )}

            {/* ── Two Prominent Account Type Selector Cards ── */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-base-content/40">
                  Select Login Type
                </span>
                {loginType === 'ADMIN' && (
                  <span className="badge badge-error text-white badge-xs font-heading font-semibold">
                    Super Admin Console
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Option 1: Student / Candidate */}
                <button
                  type="button"
                  onClick={() => handleSelectLoginType('STUDENT')}
                  className={`p-3.5 rounded-2xl border text-left transition-all relative flex items-center gap-3 ${
                    loginType === 'STUDENT'
                      ? 'bg-primary/10 border-primary shadow-glow text-primary ring-2 ring-primary/25'
                      : 'bg-base-200/50 border-base-300 hover:border-primary/30 text-base-content/70 hover:text-base-content'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    loginType === 'STUDENT' ? 'bg-primary text-primary-content' : 'bg-base-300 text-base-content/60'
                  }`}>
                    <GraduationCap size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs sm:text-sm text-base-content truncate">
                      Student / User
                    </p>
                    <p className="text-[10px] font-body text-base-content/50 truncate">
                      Candidate Portal
                    </p>
                  </div>
                </button>

                {/* Option 2: College TPO Cell */}
                <button
                  type="button"
                  onClick={() => handleSelectLoginType('COLLEGE_TPO')}
                  className={`p-3.5 rounded-2xl border text-left transition-all relative flex items-center gap-3 ${
                    loginType === 'COLLEGE_TPO'
                      ? 'bg-secondary/10 border-secondary shadow-glow text-secondary ring-2 ring-secondary/25'
                      : 'bg-base-200/50 border-base-300 hover:border-secondary/30 text-base-content/70 hover:text-base-content'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    loginType === 'COLLEGE_TPO' ? 'bg-secondary text-secondary-content' : 'bg-base-300 text-base-content/60'
                  }`}>
                    <School size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-xs sm:text-sm text-base-content truncate">
                      College TPO Cell
                    </p>
                    <p className="text-[10px] font-body text-base-content/50 truncate">
                      Placement Cell Portal
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Dynamic Card Header */}
            <div className="mb-5 animate-fade-in">
              <h2 className="font-display font-bold text-2xl text-base-content tracking-tight">
                {loginType === 'STUDENT' && 'Student Sign In'}
                {loginType === 'COLLEGE_TPO' && 'College TPO Sign In'}
                {loginType === 'ADMIN' && 'Platform Super Admin'}
              </h2>
              <p className="font-body text-xs text-base-content/60 mt-1">
                {loginType === 'STUDENT' && 'Access all interview experiences, AI company search, and gamified leaderboards.'}
                {loginType === 'COLLEGE_TPO' && 'Access your institution’s segregated on-campus and off-campus recruitment drive records.'}
                {loginType === 'ADMIN' && 'Parent governance console to approve, onboard, and oversee all university TPOs.'}
              </p>
            </div>

            {/* Error / Notice Alert */}
            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-error/10 border border-error/25 flex items-start gap-3 text-error text-xs font-body animate-fade-in leading-relaxed">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-heading font-bold text-xs">Security Notice</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Google OAuth only for Student Login */}
            {loginType === 'STUDENT' && (
              <>
                <GoogleAuthButton
                  label="Sign in with Google"
                  onSuccess={() => navigate('/dashboard')}
                  onError={() => setError('Google sign-in encountered an error.')}
                />

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-base-300" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase font-heading font-semibold">
                    <span className="bg-base-100/90 px-3 text-base-content/40">Or with university email</span>
                  </div>
                </div>
              </>
            )}

            {/* TPO institutional banner & Request account prompt */}
            {loginType === 'COLLEGE_TPO' && (
              <div className="mb-4 p-3 rounded-2xl bg-secondary/10 border border-secondary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-body text-secondary animate-fade-in">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="shrink-0" />
                  <span>Authorized for verified college placement cells.</span>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowRequestModal(true); setRequestSubmitted(false); }}
                  className="btn btn-secondary btn-xs rounded-xl font-heading shrink-0 shadow-sm"
                >
                  Request Account
                </button>
              </div>
            )}

            {/* Super admin banner */}
            {loginType === 'ADMIN' && (
              <div className="mb-4 p-3 rounded-2xl bg-error/10 border border-error/20 flex items-center gap-2 text-xs font-body text-error animate-fade-in">
                <ShieldAlert size={16} className="shrink-0" />
                <span>Parent Authority Console · Full rights across all affiliated TPOs.</span>
              </div>
            )}

            {/* ── Form Inputs ── */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  {loginType === 'STUDENT' ? 'Student Email' : loginType === 'COLLEGE_TPO' ? 'Official College TPO Email' : 'Super Admin Email'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Mail size={15} />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      loginType === 'STUDENT' ? 'rithwik@cvr.ac.in' :
                      loginType === 'COLLEGE_TPO' ? 'cvr.placement@cvr.ac.in' :
                      'admin@placementiq.com'
                    }
                    className="input input-bordered w-full pl-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-heading font-semibold text-base-content/75">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-body font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Lock size={15} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input input-bordered w-full pl-9 pr-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-base-content/40 hover:text-base-content transition-colors"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* 1-Click Fast Switchers for TPO & Student Testing */}
              {loginType === 'COLLEGE_TPO' && (
                <div className="pt-1">
                  <p className="text-[10px] font-heading font-semibold text-base-content/50 uppercase tracking-wider mb-1.5">
                    Fast Demo TPO Accounts:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTpoDemoSelect('cvr.placement@cvr.ac.in', 'cvr123', 'CVR TPO')}
                      className="btn btn-xs rounded-lg font-heading text-[10px] btn-outline btn-secondary"
                    >
                      CVR College (Active)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTpoDemoSelect('iith.placement@iith.ac.in', 'iith123', 'IIT-H TPO')}
                      className="btn btn-xs rounded-lg font-heading text-[10px] btn-outline"
                    >
                      IIT Hyderabad (Active)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTpoDemoSelect('bits.placement@pilani.bits-pilani.ac.in', 'bits123', 'BITS TPO')}
                      className="btn btn-xs rounded-lg font-heading text-[10px] btn-outline"
                    >
                      BITS Pilani (Active)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTpoDemoSelect('tpo@cbit.ac.in', 'password123', 'CBIT TPO (Pending)')}
                      className="btn btn-xs rounded-lg font-heading text-[10px] btn-warning btn-outline"
                      title="Demonstrates Super Admin approval gate"
                    >
                      CBIT (Pending Admin Review)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="checkbox checkbox-primary checkbox-xs rounded-md"
                  />
                  <span className="text-xs font-body text-base-content/70">Remember session</span>
                </label>

                {loginType === 'STUDENT' && (
                  <button
                    type="button"
                    onClick={() => handleSelectLoginType('STUDENT')}
                    className="text-xs font-mono-piq text-primary hover:underline cursor-pointer"
                  >
                    Fill student demo
                  </button>
                )}
                {loginType === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => handleSelectLoginType('ADMIN')}
                    className="text-xs font-mono-piq text-error hover:underline cursor-pointer"
                  >
                    Fill admin demo
                  </button>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className={`btn w-full rounded-2xl py-3 font-heading font-semibold text-sm shadow-glow flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                  loginType === 'COLLEGE_TPO'
                    ? 'btn-secondary'
                    : loginType === 'ADMIN'
                    ? 'btn-error text-white'
                    : 'btn-primary'
                }`}
              >
                {loading ? 'Authenticating…' : (
                  <>
                    <span>
                      {loginType === 'STUDENT' ? 'Sign In as Student' :
                       loginType === 'COLLEGE_TPO' ? 'Sign In to Campus TPO Portal' :
                       'Enter Super Admin Console'}
                    </span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Bottom Card Footer */}
            <div className="mt-5 pt-4 border-t border-base-300 flex items-center justify-between text-[11px] text-base-content/50 font-body">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-primary/70 shrink-0" />
                <span>PlacementIQ Segregated Multi-Tenancy</span>
              </div>
              {loginType === 'COLLEGE_TPO' && (
                <button
                  type="button"
                  onClick={() => { setShowRequestModal(true); setRequestSubmitted(false); }}
                  className="text-secondary font-heading font-semibold hover:underline"
                >
                  New College? Apply here
                </button>
              )}
            </div>
          </div>

          {/* Quick Register link below card */}
          {loginType === 'STUDENT' && (
            <p className="text-center text-xs font-body text-base-content/60 mt-4">
              Don’t have a PlacementIQ student account yet?{' '}
              <Link to="/signup" className="font-heading font-semibold text-primary hover:underline">
                Register as Student
              </Link>
            </p>
          )}

          {loginType === 'COLLEGE_TPO' && (
            <div className="mt-4 text-center text-xs font-body text-base-content/60">
              <span>Want your university to have a verified placement portal? </span>
              <button
                type="button"
                onClick={() => { setShowRequestModal(true); setRequestSubmitted(false); }}
                className="font-heading font-semibold text-secondary hover:underline ml-1"
              >
                Submit TPO Application
              </button>
            </div>
          )}
        </div>
      </main>

      {/* ── Sub-Footer Strip ── */}
      <footer className="w-full py-4 px-6 border-t border-base-content/5 text-center text-xs font-body text-base-content/40 relative z-20">
        <span>© 2026 PlacementIQ · Super Admin parent governance & segregated university placement intelligence.</span>
      </footer>

      {/* ── Request College TPO Account Modal (Super Admin Approves) ── */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-base-100 border border-base-300 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowRequestModal(false)}
              className="btn btn-ghost btn-xs btn-circle absolute top-5 right-5 text-base-content/50 hover:text-base-content"
            >
              <X size={16} />
            </button>

            {requestSubmitted ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-success/15 text-success mx-auto flex items-center justify-center">
                  <CheckCircle2 size={36} />
                </div>
                <h3 className="font-display font-bold text-2xl text-base-content">
                  Application Received!
                </h3>
                <p className="font-body text-xs sm:text-sm text-base-content/70 max-w-md mx-auto leading-relaxed">
                  Your institutional account request for <strong className="text-base-content">{requestForm.college}</strong> has been submitted to the <strong className="text-error">PlacementIQ Master Super Admin</strong>.
                </p>
                <div className="p-4 rounded-2xl bg-base-200/50 border border-base-300 text-left text-xs font-body text-base-content/70 space-y-2">
                  <div className="flex items-center gap-2 text-primary font-heading font-semibold">
                    <ShieldAlert size={15} />
                    <span>Super Admin Parent Governance Workflow</span>
                  </div>
                  <p>1. The Platform Super Admin reviews institutional credentials & coordinator identity.</p>
                  <p>2. Upon Admin approval, your status changes from <span className="badge badge-warning badge-xs">PENDING</span> to <span className="badge badge-success badge-xs">ACTIVE</span>.</p>
                  <p>3. You can then sign in directly using <strong className="text-base-content">{requestForm.email}</strong> to access your segregated college portal.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="btn btn-primary rounded-xl font-heading text-xs px-6"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="badge badge-secondary badge-sm font-heading font-bold text-[10px] uppercase">
                    Institutional Onboarding
                  </span>
                  <span className="badge badge-outline badge-sm text-[10px] font-mono-piq">
                    Super Admin Governed
                  </span>
                </div>
                <h3 className="font-display font-bold text-2xl text-base-content">
                  Request College TPO Account
                </h3>
                <p className="font-body text-xs text-base-content/60 mt-1 mb-6">
                  PlacementIQ Super Admin acts as parent authority over all institutions. Submit your placement cell details for verification and authorization.
                </p>

                <form onSubmit={handleRequestTpoSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                      College / University Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Osmania University College of Engineering"
                      value={requestForm.college}
                      onChange={(e) => setRequestForm({ ...requestForm, college: e.target.value })}
                      className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Placement Coordinator Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Dr. Placement Officer"
                        value={requestForm.coordinatorName}
                        onChange={(e) => setRequestForm({ ...requestForm, coordinatorName: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Campus Code
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., OUCE-TPO"
                        value={requestForm.campusCode}
                        onChange={(e) => setRequestForm({ ...requestForm, campusCode: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Official College Email (.ac.in/.edu) *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="tpo@university.ac.in"
                        value={requestForm.email}
                        onChange={(e) => setRequestForm({ ...requestForm, email: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Desired Password
                      </label>
                      <input
                        type="password"
                        required
                        value={requestForm.password}
                        onChange={(e) => setRequestForm({ ...requestForm, password: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={requestForm.phone}
                        onChange={(e) => setRequestForm({ ...requestForm, phone: e.target.value })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                        Graduating Batch Size
                      </label>
                      <input
                        type="number"
                        value={requestForm.studentCount}
                        onChange={(e) => setRequestForm({ ...requestForm, studentCount: Number(e.target.value) })}
                        className="input input-sm input-bordered w-full rounded-xl text-xs font-body"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-base-200/50 border border-base-300 text-[11px] text-base-content/60 flex items-center gap-2">
                    <ShieldAlert size={15} className="text-secondary shrink-0" />
                    <span>Your request will be queued in the Super Admin dashboard for review.</span>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRequestModal(false)}
                      className="btn btn-ghost btn-sm rounded-xl font-heading text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-secondary btn-sm rounded-xl font-heading text-xs px-5 shadow-glow"
                    >
                      Submit Application to Super Admin
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SignIn;
