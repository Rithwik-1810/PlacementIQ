import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Brain, TrendingUp, ShieldCheck, Globe, Zap, BookOpen,
  ArrowRight, Sun, Moon, ChevronRight, BarChart2, CheckCircle2,
  Building2, Award, Sparkles, Users, FileText
} from 'lucide-react';
import { ThemeContext } from '../App';

const marqueeItems = [
  { e:'🤖', t:'AI Mock Interview Practice' },
  { e:'🎯', t:'Real Interview Questions' },
  { e:'📊', t:'Company Salary & Hiring Insights' },
  { e:'🔍', t:'Smart Question Search' },
  { e:'🛡️', t:'Verified by Students' },
  { e:'⚡', t:'18,000+ Real Questions' },
  { e:'🏢', t:'1,420+ Companies Tracked' },
  { e:'📈', t:'College Placement Trends' },
  { e:'🎓', t:'Ready for Campus Drives' },
  { e:'💡', t:'100% Genuine Experiences' },
];

const features = [
  { Icon: Brain,       title: 'AI Interview Coach', tag:'Smart Practice', desc:'Practice with an AI assistant trained on real interview questions asked by top tech companies.' },
  { Icon: TrendingUp,  title: 'Salary & Hiring Trends', tag:'Live Insights', desc:'Explore real packages, interview rounds, and hiring patterns across 1,400+ companies.' },
  { Icon: ShieldCheck, title: 'Verified by Students', tag:'Peer Reviewed', desc:'Every question and interview story is checked and confirmed by student reviewers and placement officers.' },
  { Icon: Globe,       title: 'Smart Question Search', tag:'Quick Search', desc:'Search interview experiences and questions naturally by company, topic, or job role.' },
];

const stats = [
  { val:'2,845',  label:'Verified Experiences' },
  { val:'1,420+', label:'Companies Tracked' },
  { val:'18,492', label:'Questions Available' },
  { val:'98.4%',  label:'Accuracy Rating' },
];

const howItWorksSteps = [
  { step: '01', title: 'Students Share Experiences', desc: 'Placed students share the exact questions, rounds, and tips from their campus and off-campus drives.' },
  { step: '02', title: 'Reviewed for Accuracy', desc: 'Student contributors and college placement cells review submissions to ensure genuine details.' },
  { step: '03', title: 'Organized in Question Bank', desc: 'Experiences are organized by company and role so you can find relevant questions easily.' },
  { step: '04', title: 'Practice & Crack Offers', desc: 'Students practice with interactive AI feedback and walk into their campus interviews with confidence.' },
];

const InfiniteMarquee = () => {
  const doubled = [...marqueeItems, ...marqueeItems];
  return (
    <div className="relative overflow-hidden py-4 border-y border-base-300 bg-base-100">
      <div className="pointer-events-none absolute left-0 top-0 h-full w-28 bg-gradient-to-r from-base-100 to-transparent z-10" />
      <div className="pointer-events-none absolute right-0 top-0 h-full w-28 bg-gradient-to-l from-base-100 to-transparent z-10" />
      <div className="flex w-max marquee-track">
        {doubled.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-2 mx-8 whitespace-nowrap">
            <span className="text-sm">{item.e}</span>
            <span className="font-heading text-sm font-semibold text-gradient">{item.t}</span>
            <span className="text-primary/20 text-base select-none">◈</span>
          </span>
        ))}
      </div>
    </div>
  );
};

const LandingPage = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <div className="min-h-screen bg-base-100 text-base-content overflow-x-hidden selection:bg-primary/20 selection:text-primary">

      {/* ── Navbar ── */}
      <div className={`navbar fixed top-0 left-0 right-0 z-50 transition-all px-6 md:px-16 ${scrolled ? 'bg-base-100/90 backdrop-blur-md border-b border-base-300' : 'bg-transparent'}`}>
        <div className="navbar-start">
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <svg width="28" height="28" viewBox="0 0 22 22" fill="none">
              <rect width="22" height="22" rx="5" fill="hsl(var(--p))" />
              <path d="M6 16 L11 6 L16 16" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M8.5 12.5 H13.5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span className="font-display font-bold text-lg text-base-content hidden sm:block tracking-tight">PlacementIQ</span>
          </button>
        </div>
        <div className="navbar-end gap-3">
          <button onClick={toggleTheme} className="btn btn-ghost btn-sm btn-circle" aria-label="Toggle Theme">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={() => navigate('/login')} className="btn btn-ghost btn-sm font-body font-medium text-base-content/60 hover:text-base-content">
            Sign In
          </button>
          <button onClick={() => navigate('/signup')} className="btn btn-primary btn-sm rounded-full px-5 font-body gap-1.5 shadow-glow">
            Get Started <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex items-center justify-center pt-24 pb-16 px-6 overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] pointer-events-none animate-blob" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-secondary/6 rounded-full blur-[100px] pointer-events-none animate-blob-slow" />

        <div className="relative max-w-3xl mx-auto text-center flex flex-col items-center">
          {/* Minimal pill badge */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-base-300 bg-base-100 mb-8 shadow-card">
            <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block" />
            <span className="font-heading text-xs font-semibold text-base-content/60 tracking-wide">Campus Placement Preparation · 2026 Batch Active</span>
          </div>

          <h1 className="font-display font-bold text-5xl md:text-7xl lg:text-[88px] leading-[1.0] tracking-tightest text-base-content mb-6">
            Ace every <br />
            <span className="text-gradient">placement round.</span>
          </h1>

          <p className="font-body text-base-content/60 text-lg md:text-xl max-w-xl leading-relaxed mb-10">
            The only platform that trains you on real, community-verified interview experiences — not generic internet content.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center mb-12">
            <button className="btn btn-primary rounded-full px-10 py-3 text-base font-body font-semibold shadow-glow gap-2" onClick={() => navigate('/dashboard')}>
              Start Preparing Free <ChevronRight size={16} />
            </button>
            <button className="btn btn-ghost rounded-full border border-base-300 px-8 py-3 text-base font-body gap-2 hover:border-primary hover:text-primary transition-all" onClick={() => navigate('/analytics')}>
              <BarChart2 size={16} /> View Analytics
            </button>
          </div>

          {/* Trust row */}
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <div className="avatar-group -space-x-3">
              {['R','A','S','P','M'].map((c, i) => (
                <div key={i} className="avatar placeholder">
                  <div className="bg-primary/15 text-primary border-2 border-base-100 rounded-full w-8">
                    <span className="text-xs font-heading font-bold">{c}</span>
                  </div>
                </div>
              ))}
            </div>
            <span className="font-body text-sm text-base-content/50">
              Trusted by <strong className="text-base-content font-semibold">5,200+</strong> engineering students
            </span>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="border-y border-base-300 bg-base-100">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-base-300 rounded-2xl overflow-hidden shadow-card">
            {stats.map((s, i) => (
              <div key={i} className="py-8 px-6 text-center hover:bg-base-200/60 transition-colors">
                <div className="font-mono-piq font-bold text-3xl text-gradient mb-1">{s.val}</div>
                <div className="font-heading text-[10px] uppercase tracking-widest text-base-content/40 font-semibold">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Marquee ── */}
      <InfiniteMarquee />

      {/* ── Features ── */}
      <section className="py-24 px-6 bg-base-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="font-display font-bold text-4xl md:text-5xl leading-tight text-base-content mb-4 tracking-display">
              A complete toolkit for<br /><span className="text-gradient">serious candidates</span>
            </h2>
            <p className="font-body text-base-content/55 text-lg">
              Stop practicing from random lists. Use data from actual candidates who cracked the exact company you're targeting.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map(({ Icon, title, tag, desc }, i) => (
              <div key={i} className="bg-base-100 border border-base-300 rounded-2xl p-6 flex flex-col gap-4 shadow-card hover:border-primary/40 hover:-translate-y-1 hover:shadow-lift transition-all duration-200 cursor-default">
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-primary/8 flex items-center justify-center text-primary">
                    <Icon size={20} strokeWidth={1.8} />
                  </div>
                  <span className="font-mono-piq text-[10px] font-semibold text-primary/70 border border-primary/20 px-2 py-0.5 rounded-full">{tag}</span>
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base text-base-content mb-2">{title}</h3>
                  <p className="font-body text-xs text-base-content/55 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-24 px-6 bg-base-200/60 border-y border-base-300">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display font-bold text-3xl md:text-4xl text-center text-base-content mb-16 tracking-display">How PlacementIQ works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {howItWorksSteps.map((step, i) => (
              <div key={i} className="flex flex-col gap-3">
                <span className="font-mono-piq text-xs font-bold text-primary">{step.step}</span>
                <h3 className="font-heading font-bold text-base text-base-content">{step.title}</h3>
                <p className="font-body text-xs text-base-content/55 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="py-24 px-6 bg-base-100 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-6">
          <h2 className="font-display font-bold text-4xl md:text-5xl text-base-content tracking-tight">
            Ready to crack your dream company?
          </h2>
          <p className="font-body text-base text-base-content/60 max-w-lg mx-auto">
            Join thousands of engineering candidates preparing with authentic, verified interview experiences.
          </p>
          <div className="pt-2 flex items-center justify-center gap-4">
            <button
              onClick={() => navigate('/signup')}
              className="btn btn-primary rounded-full px-8 py-3 text-sm font-heading font-semibold shadow-glow"
            >
              Get Started for Free
            </button>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-ghost rounded-full border border-base-300 px-6 py-3 text-sm font-heading text-base-content/70 hover:text-base-content"
            >
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-base-300 py-10 px-6 text-center text-xs font-body text-base-content/50">
        <p>© 2026 PlacementIQ · Verified Campus Placement Intelligence Platform.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
