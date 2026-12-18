import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, CheckCircle, ChevronRight, ChevronLeft } from 'lucide-react';
import { submitExperience, fetchExperiences } from '../services/apiService';
import { useAuth } from '../context/AuthContext';

const ROLES      = ['SDE 1','SDE 2','SDE 3 / Senior','Data Engineer','ML Engineer','SWE Intern','Analyst','Other'];
const ROUND_TYPES = ['Coding Round','System Design','LLD / OOP','HR Round','Group Discussion','Technical Interview','Case Study'];

const SubmitExperience = () => {
  const navigate = useNavigate();
  const { user, recordExperienceSubmitted } = useAuth();
  const [step, setStep]       = useState(0);
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const [companyOptions, setCompanyOptions] = useState([]);

  useEffect(() => {
    fetchExperiences().then((list) => {
      if (!Array.isArray(list)) return;
      const unique = Array.from(new Set(list.map((e) => e.company?.trim()).filter(Boolean))).sort();
      setCompanyOptions(unique);
    });
  }, []);

  const [form, setForm] = useState({
    company: '', role: '', ctcLpa: '', interviewType: 'On-Campus',
    college: user?.college || 'CVR College of Engineering',
    overallRating: 5, overallSummary: '',
    rounds: [{ roundName:'Round 1', roundType:'Coding Round', questionText:'', topics:'', difficulty:'Medium', notes:'' }],
  });

  const set      = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setRound = (i, k, v) => setForm(p => ({ ...p, rounds: p.rounds.map((r, idx) => idx === i ? { ...r, [k]: v } : r) }));
  const addRound    = () => setForm(p => ({ ...p, rounds: [...p.rounds, { roundName:`Round ${p.rounds.length+1}`, roundType:'Coding Round', questionText:'', topics:'', difficulty:'Medium', notes:'' }] }));
  const removeRound = (i) => setForm(p => ({ ...p, rounds: p.rounds.filter((_, idx) => idx !== i) }));

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const mappedQuestions = (form.rounds || [])
        .filter((r) => r.questionText?.trim() || r.roundName?.trim())
        .map((r) => ({
          roundName: r.roundName || 'Interview Round',
          category: r.roundType || 'Technical',
          difficulty: r.difficulty || 'Medium',
          questionText: r.questionText || r.notes || form.overallSummary || '',
          topics: r.topics || '',
        }));

      const payload = {
        ...form,
        ctcLpa: form.ctcLpa ? Number(form.ctcLpa) : null,
        questions: mappedQuestions,
        college: form.college || user?.college || 'CVR College of Engineering',
        authorId: user?.id || 'usr_cvr_01',
        authorName: user?.name || 'Rithwik Sharma',
        authorEmail: user?.email || 'rithwik@cvr.ac.in',
      };
      await submitExperience(payload);
      if (recordExperienceSubmitted) {
        recordExperienceSubmitted(payload);
      }
      setDone(true);
    }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const steps = ['Company Info', 'Interview Rounds', 'Review & Submit'];

  if (done) return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col items-center justify-center py-28 text-center gap-6">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
          <CheckCircle className="text-primary" size={28} />
        </div>
        <h2 className="font-display font-bold text-3xl text-base-content tracking-display">Submitted!</h2>
        <p className="font-body text-sm text-base-content/50 max-w-xs leading-relaxed">
          Thank you! Your interview experience is submitted. Once reviewed by fellow students, it will be added to the verified practice bank.
        </p>
        <div className="flex gap-3">
          <button className="btn btn-ghost btn-sm font-body" onClick={() => navigate('/verify')}>View Community Reviews</button>
          <button className="btn btn-outline btn-primary btn-sm rounded-full font-body" onClick={() => navigate('/profile')}>
            View on Profile
          </button>
          <button className="btn btn-primary btn-sm rounded-full font-body" onClick={() => { setDone(false); setStep(0); }}>
            Submit Another
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto">
      <div className="max-w-2xl space-y-8">

        {/* Header */}
        <div className="pb-6 border-b border-base-300">
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-display">Share Interview Experience</h1>
          <p className="font-body text-base sm:text-lg text-base-content/65 mt-1.5">Your contribution helps future candidates prepare with real data.</p>
        </div>

        {/* Step indicator — underline tabs, no box */}
        <div className="flex items-center gap-2 border-b border-base-300">
          {steps.map((s, i) => (
            <div key={i} className={`flex items-center gap-2 pb-3.5 px-4 first:pl-0 border-b-2 -mb-px transition-all ${
              i === step ? 'border-primary' : i < step ? 'border-primary/25' : 'border-transparent'
            }`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center font-mono-piq text-xs font-bold transition-all ${
                i < step ? 'bg-primary text-white' : i === step ? 'bg-primary/10 text-primary border border-primary/30' : 'bg-base-300 text-base-content/40'
              }`}>
                {i < step ? <CheckCircle size={13} /> : i + 1}
              </div>
              <span className={`font-heading text-sm font-semibold hidden sm:block ${
                i === step ? 'text-base-content' : i < step ? 'text-primary/70' : 'text-base-content/40'
              }`}>{s}</span>
            </div>
          ))}
        </div>

        {/* Step 0: Company Info */}
        {step === 0 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="form-control">
                <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wider uppercase text-base-content/60">Company *</span></label>
                <input
                  list="company-suggestions"
                  className="input input-bordered font-body text-sm"
                  placeholder="Select or type any company (e.g. Amazon, Zomato)…"
                  value={form.company}
                  onChange={e => set('company', e.target.value)}
                />
                <datalist id="company-suggestions">
                  {companyOptions.map(c => <option key={c} value={c} />)}
                </datalist>
              </div>
            <div className="form-control">
              <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">Role *</span></label>
              <select className="select select-bordered font-body text-sm" value={form.role} onChange={e => set('role', e.target.value)}>
                <option value="">Select role…</option>
                {ROLES.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-control">
              <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">CTC (LPA)</span></label>
              <input className="input input-bordered font-mono-piq text-sm" type="number" placeholder="32.5" value={form.ctcLpa} onChange={e => set('ctcLpa', e.target.value)} />
            </div>
            <div className="form-control">
              <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">Interview Type</span></label>
              <select className="select select-bordered font-body text-sm" value={form.interviewType} onChange={e => set('interviewType', e.target.value)}>
                <option>On-Campus</option><option>Off-Campus</option><option>Referral</option>
              </select>
            </div>
            <div className="form-control sm:col-span-2">
              <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">College / Campus *</span></label>
              <select className="select select-bordered font-body text-sm" value={form.college} onChange={e => set('college', e.target.value)}>
                <option value="CVR College of Engineering">CVR College of Engineering</option>
                <option value="IIT Hyderabad">IIT Hyderabad</option>
                <option value="BITS Pilani">BITS Pilani</option>
                <option value="CBIT">CBIT</option>
                <option value="Other">Other University</option>
              </select>
            </div>
          </div>
          <div className="form-control">
            <div className="flex justify-between items-center mb-1.5">
              <label className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">Overall Rating</label>
              <span className="font-mono-piq text-sm font-bold text-primary">{form.overallRating}/10</span>
            </div>
            <input type="range" min="1" max="10" value={form.overallRating} onChange={e => set('overallRating', +e.target.value)} className="range range-primary range-xs" />
            <div className="flex justify-between mt-1">
              <span className="font-body text-[10px] text-base-content/30">Poor</span>
              <span className="font-body text-[10px] text-base-content/30">Excellent</span>
            </div>
          </div>
          <div className="form-control">
            <label className="label pb-1.5"><span className="label-text font-heading font-semibold text-xs tracking-wide uppercase text-base-content/50">Overall Summary *</span></label>
            <textarea className="textarea textarea-bordered font-body text-sm h-28 leading-relaxed" placeholder="Describe your overall experience — what to expect, how to prepare…" value={form.overallSummary} onChange={e => set('overallSummary', e.target.value)} />
          </div>
        </div>
      )}

      {/* Step 1: Rounds */}
      {step === 1 && (
        <div className="space-y-7">
          {form.rounds.map((round, i) => (
            <div key={i} className="pl-5 border-l-2 border-primary/25 hover:border-primary/50 bg-base-200/30 rounded-r-xl py-4 pr-4 transition-all space-y-4 shadow-card">
              <div className="flex items-center justify-between">
                <span className="font-heading font-bold text-sm text-base-content">{round.roundName}</span>
                {form.rounds.length > 1 && (
                  <button className="btn btn-xs btn-ghost text-base-content/30 hover:text-error font-body gap-1" onClick={() => removeRound(i)}>
                    <Trash2 size={12} /> Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text font-heading text-xs uppercase tracking-wide text-base-content/40">Round Name</span></label>
                  <input className="input input-sm input-bordered font-body text-sm" value={round.roundName} onChange={e => setRound(i,'roundName',e.target.value)} />
                </div>
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text font-heading text-xs uppercase tracking-wide text-base-content/40">Round Type</span></label>
                  <select className="select select-sm select-bordered font-body text-sm" value={round.roundType} onChange={e => setRound(i,'roundType',e.target.value)}>
                    {ROUND_TYPES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-control">
                <label className="label pb-1"><span className="label-text font-heading text-xs uppercase tracking-wide text-base-content/40">Question Asked</span></label>
                <textarea className="textarea textarea-bordered textarea-sm font-body text-sm h-20 leading-relaxed" placeholder="What was asked in this round?" value={round.questionText} onChange={e => setRound(i,'questionText',e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text font-heading text-xs uppercase tracking-wide text-base-content/40">Topic / Tag</span></label>
                  <input className="input input-sm input-bordered font-body text-sm" placeholder="e.g. Graph DP, Trees" value={round.topics} onChange={e => setRound(i,'topics',e.target.value)} />
                </div>
                <div className="form-control">
                  <label className="label pb-1"><span className="label-text font-heading text-xs uppercase tracking-wide text-base-content/40">Difficulty</span></label>
                  <select className="select select-sm select-bordered font-body text-sm" value={round.difficulty} onChange={e => setRound(i,'difficulty',e.target.value)}>
                    <option>Easy</option><option>Medium</option><option>Hard</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm gap-2 font-body border border-base-300 hover:border-primary/40 hover:text-primary hover:shadow-card rounded-full transition-all" onClick={addRound}>
            <Plus size={14} /> Add Another Round
          </button>
        </div>
      )}

      {/* Step 2: Review */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="divide-y divide-base-300">
            {[
              ['Company',  form.company],
              ['Role',     form.role],
              ['CTC',      form.ctcLpa ? `₹${form.ctcLpa} LPA` : '—'],
              ['Type',     form.interviewType],
              ['Rating',   `${form.overallRating}/10`],
              ['Rounds',   `${form.rounds.length} round${form.rounds.length > 1 ? 's' : ''}`],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-3">
                <span className="font-heading text-xs font-semibold uppercase tracking-wide text-base-content/40">{k}</span>
                <span className="font-body text-sm text-base-content">{v}</span>
              </div>
            ))}
          </div>

          {/* Plain notice — no colored alert box */}
          <div className="flex items-start gap-3 pt-4 border-t border-base-300">
            <CheckCircle size={14} className="text-primary/50 mt-0.5 shrink-0" />
            <p className="font-body text-xs text-base-content/45 leading-relaxed">
              Once verified by student reviewers, your experience will be published to help future candidates prepare.
            </p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-5 border-t border-base-300">
        <button className="btn btn-ghost btn-sm gap-2 font-body text-base-content/50" onClick={() => step > 0 ? setStep(s => s-1) : navigate(-1)}>
          <ChevronLeft size={15} /> Back
        </button>
        {step < 2
          ? <button className="btn btn-primary btn-sm rounded-full gap-2 font-body px-6"
              onClick={() => setStep(s => s+1)}
              disabled={step === 0 && (!form.company || !form.role || !form.overallSummary)}>
              Next <ChevronRight size={15} />
            </button>
          : <button className="btn btn-primary btn-sm rounded-full gap-2 font-body px-8"
              onClick={handleSubmit}
              disabled={loading}>
              {loading ? <span className="loading loading-spinner loading-xs" /> : <><CheckCircle size={14} /> Submit Experience</>}
            </button>
        }
      </div>
    </div>
    </div>
  );
};

export default SubmitExperience;
