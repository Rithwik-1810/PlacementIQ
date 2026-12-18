import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../App';
import {
  Mail, Lock, KeyRound, ArrowRight, ArrowLeft,
  CheckCircle2, AlertCircle, Sun, Moon, ShieldCheck,
  Sparkles, Check
} from 'lucide-react';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { sendForgotPasswordOtp, resetPassword } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);

  const [step, setStep] = useState(1); // 1 = enter email, 2 = enter otp & new pass, 3 = success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoOtpPreview, setDemoOtpPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide your registered email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await sendForgotPasswordOtp(email);
      if (res.otpPreview) {
        setDemoOtpPreview(res.otpPreview);
      }
      setStep(2);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not send reset code. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!otp || !newPassword) {
      setError('Please provide the OTP code and your new password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      setStep(3);
    } catch (err) {
      setError(err?.response?.data?.message || 'Password reset failed. Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col justify-between relative overflow-hidden bg-grid-tech">
      {/* Background ambient glowing orbs */}
      <div className="absolute -top-40 -left-40 w-[550px] h-[550px] bg-primary/15 rounded-full blur-[130px] pointer-events-none animate-blob" />
      <div className="absolute -bottom-40 -right-40 w-[550px] h-[550px] bg-secondary/15 rounded-full blur-[130px] pointer-events-none animate-blob-slow" />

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
            <span className="font-display font-bold text-lg text-base-content tracking-tight">PlacementIQ</span>
            <p className="text-[10px] font-body text-base-content/40 tracking-wider hidden sm:block">Campus Placement Intelligence</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="btn btn-ghost btn-sm font-heading text-xs text-base-content/70 hover:text-base-content"
          >
            Back to Sign In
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

      {/* ── Main Content Container ── */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-12 flex flex-col justify-center relative z-20">
        
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-semibold ${
            step >= 1 ? 'bg-primary text-primary-content' : 'bg-base-200 text-base-content/50'
          }`}>
            <span>1</span>
            <span className="hidden sm:inline">Request OTP</span>
          </div>
          <div className="w-6 h-0.5 bg-base-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-semibold ${
            step >= 2 ? 'bg-primary text-primary-content' : 'bg-base-200 text-base-content/50'
          }`}>
            <span>2</span>
            <span className="hidden sm:inline">Set Password</span>
          </div>
          <div className="w-6 h-0.5 bg-base-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-semibold ${
            step === 3 ? 'bg-success text-white' : 'bg-base-200 text-base-content/50'
          }`}>
            <span>3</span>
            <span className="hidden sm:inline">Complete</span>
          </div>
        </div>

        {/* Card */}
        <div className="bg-base-100/85 border border-base-content/10 rounded-3xl shadow-2xl backdrop-blur-2xl p-6 sm:p-8 relative overflow-hidden">
          
          <div className="text-center mb-6">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-base-content tracking-tight">
              {step === 1 && 'Reset Your Password'}
              {step === 2 && 'Enter Verification Code'}
              {step === 3 && 'Password Reset Complete!'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-base-content/60 font-body max-w-md mx-auto">
              {step === 1 && 'Enter your registered university or candidate email to receive a secure 6-digit OTP.'}
              {step === 2 && `Enter the 6-digit code sent to ${email} and choose a new secure password.`}
              {step === 3 && 'Your credentials have been securely updated. You can now sign in with your new password.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-error/10 border border-error/20 flex items-center gap-3 text-error text-xs font-body animate-fade-in">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Enter Email */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Mail size={16} />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rithwik@cvr.ac.in"
                    className="input input-bordered w-full pl-10 rounded-xl text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setEmail('rithwik@cvr.ac.in')}
                  className="text-xs font-mono-piq text-primary hover:underline"
                >
                  Use demo email: rithwik@cvr.ac.in
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full rounded-2xl py-3 font-heading font-semibold text-sm shadow-glow flex items-center justify-center gap-2 mt-2"
              >
                {loading ? 'Sending Code…' : (
                  <>
                    <span>Send Verification Code</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: Enter OTP & New Password */}
          {step === 2 && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1.5">
                  6-Digit OTP Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <KeyRound size={16} />
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="e.g. 482910"
                    className="input input-bordered w-full pl-10 rounded-xl font-mono-piq text-sm tracking-widest bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
                {demoOtpPreview && (
                  <div className="mt-2 p-2.5 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between text-xs font-mono-piq text-primary">
                    <span>Demo OTP Preview: <strong>{demoOtpPreview}</strong></span>
                    <button
                      type="button"
                      onClick={() => setOtp(demoOtpPreview)}
                      className="btn btn-xs btn-primary font-heading rounded-lg"
                    >
                      Auto-fill
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold text-base-content/75 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-base-content/40">
                    <Lock size={16} />
                  </div>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="input input-bordered w-full pl-10 rounded-xl text-sm font-body bg-base-200/40 border-base-300 focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn btn-ghost rounded-2xl flex-1 font-heading text-xs"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary rounded-2xl flex-1 font-heading font-semibold text-sm shadow-glow"
                >
                  {loading ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Success State */}
          {step === 3 && (
            <div className="text-center py-4 space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-success/15 text-success mx-auto flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>
              <p className="font-body text-xs sm:text-sm text-base-content/70">
                You can now log in securely using your new password.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="btn btn-primary rounded-2xl w-full py-3 font-heading font-semibold text-sm shadow-glow flex items-center justify-center gap-2"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-base-300 flex items-center justify-center gap-2 text-[11px] text-base-content/40 font-body">
            <ShieldCheck size={14} className="text-primary/70 shrink-0" />
            <span>Encrypted Token-Based Identity Verification</span>
          </div>
        </div>

        <p className="text-center text-xs font-body text-base-content/60 mt-6">
          Remembered your password?{' '}
          <Link to="/login" className="font-heading font-semibold text-primary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </main>

      <footer className="w-full py-4 px-6 border-t border-base-content/5 text-center text-xs font-body text-base-content/40 relative z-20">
        <span>© 2026 PlacementIQ · Verified Campus Placement Intelligence.</span>
      </footer>
    </div>
  );
};

export default ForgotPassword;
