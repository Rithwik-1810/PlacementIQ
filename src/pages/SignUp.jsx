import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../App';
import GoogleAuthButton from '../components/GoogleAuthButton';
import {
  Lock, Mail, User, School, ArrowRight, Eye, EyeOff,
  ShieldCheck, Sparkles, Sun, Moon, AlertCircle, CheckCircle2,
  KeyRound, Award, GraduationCap, Briefcase, Zap, Check
} from 'lucide-react';

const perks = [
  { icon: Award, title: '+120 Welcome Points', desc: 'Earn recognition and build your profile by sharing and exploring interview experiences.' },
  { icon: Zap, title: 'AI Mock Interviews', desc: 'Practice unlimited mock interview questions based on real company hiring rounds.' },
  { icon: ShieldCheck, title: 'College Placement Portal', desc: 'Access your college’s private placement drive updates, eligibility, and past offers.' },
];

const recruiterLogos = [
  { name: 'Amazon', ctc: '₹32 - 45 LPA' },
  { name: 'Google', ctc: '₹38 - 55 LPA' },
  { name: 'Microsoft', ctc: '₹28 - 42 LPA' },
  { name: 'Commvault', ctc: '₹31.5 LPA' },
  { name: 'Atlassian', ctc: '₹48 - 60 LPA' },
  { name: 'Goldman Sachs', ctc: '₹24 - 36 LPA' },
];

const SignUp = () => {
  const navigate = useNavigate();
  const { register, sendSignupOtp } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);

  const [form, setForm] = useState({
    name: '',
    email: '',
    college: 'CVR College of Engineering',
    branch: 'Computer Science & Engineering',
    graduationYear: 2026,
    targetRole: 'SDE 1',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // OTP flow states
  const [useOtpFlow, setUseOtpFlow] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [otpSending, setOtpSending] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSendOtp = async () => {
    if (!form.email) {
      setError('Please provide an email to receive the verification OTP.');
      return;
    }
    setError('');
    setOtpSending(true);
    try {
      const res = await sendSignupOtp(form.email);
      setOtpSent(true);
      if (res.otpPreview) {
        setDemoOtpHint(res.otpPreview);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError('Please fill in your name, email, and password.');
      return;
    }

    if (useOtpFlow && otpSent && otpCode.length < 4) {
      setError('Please enter the verification code sent to your email.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await register({
        ...form,
        otp: useOtpFlow ? otpCode : undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed. Email might already be registered.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col justify-between relative overflow-hidden bg-grid-tech">
      {/* Background ambient glowing orbs */}
      <div className="absolute -top-40 -right-40 w-[550px] h-[550px] bg-primary/15 rounded-full blur-[130px] pointer-events-none animate-blob" />
      <div className="absolute -bottom-40 -left-40 w-[550px] h-[550px] bg-secondary/15 rounded-full blur-[130px] pointer-events-none animate-blob-slow" />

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
              <span className="badge badge-xs badge-primary font-mono-piq font-bold py-1.5 px-2">Join Network</span>
            </div>
            <p className="text-[10px] font-body text-base-content/40 tracking-wider hidden sm:block">Campus Placement Intelligence</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="btn btn-ghost btn-sm font-heading text-xs text-base-content/70 hover:text-base-content"
          >
            Already registered? Sign In
          </Link>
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
        
        {/* ── Left Column: Visual Showcase & Student Benefits ── */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 backdrop-blur-md shadow-card w-fit animate-fade-in">
            <Award size={14} />
            <span className="font-heading font-semibold text-xs">
              +120 Verifier Reputation Points on Registration
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-base-content tracking-tight leading-[1.12]">
              Elevate Your <br />
              <span className="text-gradient">Campus Placement</span> <br />
              Preparation.
            </h1>
            <p className="font-body text-sm sm:text-base text-base-content/65 max-w-lg leading-relaxed">
              Create your student profile to access 18,400+ peer-verified interview questions, institutional placement drive logs, and company-specific AI practice.
            </p>
          </div>

          {/* Perks Cards */}
          <div className="space-y-3 pt-2">
            {perks.map((p, i) => {
              const Icon = p.icon;
              return (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-base-100/70 border border-base-300 backdrop-blur-md shadow-card flex items-start gap-3.5 hover:border-primary/40 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-xs sm:text-sm text-base-content">
                      {p.title}
                    </h3>
                    <p className="text-xs font-body text-base-content/60 mt-0.5">
                      {p.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recruiter Logos */}
          <div className="pt-2 hidden sm:block">
            <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-base-content/40 mb-2">
              Recruiters Hiring From Our Partner Colleges
            </p>
            <div className="flex flex-wrap gap-2">
              {recruiterLogos.map((item) => (
                <div
                  key={item.name}
                  className="px-3 py-1.5 rounded-xl bg-base-200/50 border border-base-300 text-xs font-body flex items-center gap-2 backdrop-blur-sm"
                >
                  <span className="font-heading font-semibold text-base-content">{item.name}</span>
                  <span className="font-mono-piq text-[10px] text-primary">{item.ctc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right Column: Interactive Registration Card ── */}
        <div className="w-full lg:w-1/2 max-w-md lg:max-w-lg">
          <div className="bg-base-100/85 border border-base-content/10 rounded-3xl shadow-2xl backdrop-blur-2xl p-6 sm:p-8 relative overflow-hidden">
            
            <div className="mb-5">
              <h2 className="font-display font-bold text-2xl text-base-content tracking-tight">
                Create Candidate Account
              </h2>
              <p className="font-body text-xs text-base-content/60 mt-1">
                Enter your academic details to get matched with your university's placement drive records.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3.5 rounded-2xl bg-error/10 border border-error/20 flex items-center gap-3 text-error text-xs font-body animate-fade-in">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Google OAuth Button */}
            <GoogleAuthButton
              label="Sign up with Google"
              onSuccess={() => navigate('/dashboard')}
              onError={() => setError('Google sign-up encountered an error.')}
            />

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-base-300" />
              </div>
              <div className="relative flex justify-center text-xs uppercase font-heading font-semibold">
                <span className="bg-base-100/90 px-3 text-base-content/40">Or register with email</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <User size={15} />
                  </div>
                  <input
                    type="text"
                    required
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g., Rithwik Sharma"
                    className="input input-bordered w-full pl-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Mail size={15} />
                  </div>
                  <input
                    type="email"
                    required
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="student@cvr.ac.in"
                    className="input input-bordered w-full pl-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                    College / University
                  </label>
                  <select
                    name="college"
                    value={form.college}
                    onChange={handleChange}
                    className="select select-bordered w-full rounded-xl text-xs font-body bg-base-200/40 border-base-300 focus:border-primary"
                  >
                    <option value="CVR College of Engineering">CVR College of Eng.</option>
                    <option value="IIT Hyderabad">IIT Hyderabad</option>
                    <option value="BITS Pilani">BITS Pilani</option>
                    <option value="CBIT Hyderabad">CBIT Hyderabad</option>
                    <option value="VNR VJIET">VNR VJIET</option>
                    <option value="Other University">Other University</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                    Graduation Year
                  </label>
                  <select
                    name="graduationYear"
                    value={form.graduationYear}
                    onChange={handleChange}
                    className="select select-bordered w-full rounded-xl text-xs font-body bg-base-200/40 border-base-300 focus:border-primary"
                  >
                    <option value={2025}>2025 (Final Year)</option>
                    <option value={2026}>2026 (Pre-final)</option>
                    <option value={2027}>2027</option>
                    <option value={2028}>2028</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Target Role
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Briefcase size={15} />
                  </div>
                  <input
                    type="text"
                    name="targetRole"
                    value={form.targetRole}
                    onChange={handleChange}
                    placeholder="SDE 1 / Full Stack / Backend Engineer"
                    className="input input-bordered w-full pl-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1">
                  Create Password *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Lock size={15} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="input input-bordered w-full pl-9 pr-9 rounded-xl text-xs sm:text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-base-content/40 hover:text-base-content"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Optional OTP toggle */}
              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useOtpFlow}
                    onChange={(e) => setUseOtpFlow(e.target.checked)}
                    className="checkbox checkbox-primary checkbox-xs rounded-md"
                  />
                  <span className="text-xs font-body text-base-content/70">Verify email with 6-digit OTP code</span>
                </label>

                {useOtpFlow && (
                  <div className="mt-2.5 p-3 rounded-2xl bg-base-200/60 border border-base-300 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter 6-digit OTP"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="input input-sm input-bordered flex-1 rounded-xl font-mono-piq text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={otpSending}
                        className="btn btn-sm btn-outline btn-primary rounded-xl font-heading text-xs"
                      >
                        {otpSending ? 'Sending…' : otpSent ? 'Resend' : 'Send Code'}
                      </button>
                    </div>
                    {demoOtpHint && (
                      <p className="text-[11px] font-mono-piq text-primary">
                        Demo OTP Preview: <strong>{demoOtpHint}</strong>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full rounded-2xl py-3 font-heading font-semibold text-sm shadow-glow flex items-center justify-center gap-2 mt-2 hover:scale-[1.01] transition-transform"
              >
                {loading ? 'Creating Account…' : (
                  <>
                    <span>Complete Registration</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-base-300 flex items-center justify-center gap-1.5 text-[11px] text-base-content/40 font-body">
              <ShieldCheck size={14} className="text-primary" />
              <span>Free for all engineering candidates · Instant activation</span>
            </div>
          </div>

          <p className="text-center text-xs font-body text-base-content/60 mt-4">
            Already have an account?{' '}
            <Link to="/login" className="font-heading font-semibold text-primary hover:underline">
              Sign In here
            </Link>
          </p>
        </div>
      </main>

      <footer className="w-full py-4 px-6 border-t border-base-content/5 text-center text-xs font-body text-base-content/40 relative z-20">
        <span>© 2026 PlacementIQ · Verified Campus Placement Intelligence.</span>
      </footer>
    </div>
  );
};

export default SignUp;
