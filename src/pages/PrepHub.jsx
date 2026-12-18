import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Send, Bot, User, RefreshCw, Lock, ExternalLink, X } from 'lucide-react';
import { askRAGChat } from '../services/apiService';

const renderInline = (text) => {
  const parts = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-semibold text-base-content">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline underline-offset-2 hover:opacity-80 break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const FormattedMessage = ({ content, isUser }) => {
  if (isUser) {
    return <span className="whitespace-pre-wrap">{content}</span>;
  }
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-1.5 text-sm sm:text-[15px] leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1.5" />;
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-display font-bold text-lg text-base-content pb-1.5 border-b border-base-300">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-heading font-bold text-xs sm:text-sm uppercase tracking-wider text-primary pt-2">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.trimStart().startsWith('↳')) {
          return (
            <div key={idx} className="ml-4 pl-3 py-1 border-l-2 border-primary/40 bg-primary/[0.04] rounded-r-lg text-xs sm:text-sm text-base-content/85">
              {renderInline(line.trimStart().slice(1).trim())}
            </div>
          );
        }
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-primary font-bold mt-0.5">•</span>
              <span className="flex-1 text-base-content/90">{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="text-base-content/85">
            {renderInline(line)}
          </p>
        );
      })}
    </div>
  );
};

const PrepHub = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialCompany = location.state?.company || null;
  const [activeCompany, setActiveCompany] = useState(initialCompany);
  const [pendingQuery, setPendingQuery] = useState(null);
  const [selectedExp, setSelectedExp] = useState(null);
  const [messages, setMessages] = useState([{
    role: 'assistant',
    content: initialCompany
      ? `Hi! Ready to help you prepare for ${initialCompany} interviews.\n\nAsk any question below and I'll share insights from verified candidate experiences.`
      : `Hi! I'm your PlacementIQ Interview Coach.\n\nAsk me about any company, role, or interview topic (for example, "What does Amazon ask for SDE 1?" or "How to prepare for system design rounds?").`,
    source: initialCompany ? `Verified Candidate Experiences · ${initialCompany}` : 'Verified Candidate Experiences'
  }]);
  const [input, setInput]   = useState('');
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  const resetSession = () => {
    setActiveCompany(null);
    setPendingQuery(null);
    setMessages([{
      role: 'assistant',
      content: 'Fresh session started! Ask me about any company, role, or interview topic you want to practice.',
      source: 'Verified Candidate Experiences'
    }]);
  };

  const send = async (text) => {
    const msg = text || input;
    if (!msg.trim()) return;
    const updated = [...messages, { role: 'user', content: msg }];
    setMessages(updated);
    if (!text) setInput('');
    setTyping(true);
    try {
      const res = await askRAGChat(msg, null, null, activeCompany, pendingQuery);
      if (res.active_company !== undefined) {
        setActiveCompany(res.active_company);
      }
      setPendingQuery(res.needs_clarification ? msg : null);
      const sourceSummary = res.retrieved_sources?.length
        ? `Based on ${res.sources_analyzed || res.retrieved_sources.length} candidate experiences · ${res.retrieved_sources.slice(0, 4).join(' · ')}`
        : undefined;
      setMessages([...updated, {
        role: 'assistant',
        content: res.response,
        source: sourceSummary,
        references: res.references || [],
        studyResources: res.study_resources || [],
        clarificationOptions: res.clarification_options || [],
      }]);
    } catch { /* handled */ }
    finally { setTyping(false); }
  };

  const quickActions = [
    { label: 'Top Coding Questions', prompt: 'What coding questions are commonly asked in technical rounds?' },
    { label: 'System Design Prep', prompt: 'What system design topics and questions should I prepare for?' },
    { label: 'Behavioral & HR Tips', prompt: 'How should I prepare for behavioral and HR interview rounds?' },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-54px-64px)] md:h-[calc(100vh-54px)] gap-4">

      {/* Header */}
      <div className="flex items-start justify-between flex-shrink-0 flex-wrap gap-3 pb-4 border-b border-base-300">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-display">AI Prep Hub</h1>
          {/* Minimal inline note — no colored box */}
          <div className="flex items-center gap-2 mt-1.5">
            <Lock size={13} className="text-primary/60" />
            <p className="font-body text-sm sm:text-base text-base-content/65">Smart Interview Coach · Verified Senior Experiences</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-square btn-sm btn-ghost" onClick={resetSession} title="Reset">
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-base-200/30 rounded-2xl flex flex-col overflow-hidden border border-base-300 shadow-card min-h-0">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`chat ${m.role === 'user' ? 'chat-end' : 'chat-start'}`}>
              <div className="chat-image avatar placeholder">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${m.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-base-300 text-base-content/60'}`}>
                  {m.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                </div>
              </div>
              <div className={`chat-bubble font-body text-base leading-relaxed max-w-[85%] ${
                m.role === 'user'
                  ? 'bg-primary text-white'
                  : 'bg-base-100 text-base-content border border-base-300'
              }`}>
                <FormattedMessage content={m.content} isUser={m.role === 'user'} />
              </div>
              {m.clarificationOptions?.length > 0 && m.role === 'assistant' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.clarificationOptions.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => send(opt)}
                      className="btn btn-xs rounded-full btn-primary btn-outline font-heading"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
              {m.studyResources?.length > 0 && m.role === 'assistant' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.studyResources.map((sr, sIdx) => (
                    <a
                      key={sIdx}
                      href={sr.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/10 border border-secondary/25 hover:border-secondary text-xs font-heading font-semibold text-secondary transition-all"
                    >
                      <span>Study: {sr.topic}</span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              )}
              {m.references?.length > 0 && m.role === 'assistant' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {m.references.map((ref, idx) => (
                    <button
                      key={`${ref.id || idx}`}
                      type="button"
                      onClick={() => setSelectedExp(ref)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-base-100 border border-primary/25 hover:border-primary hover:bg-primary/5 text-xs font-heading font-semibold text-primary transition-all shadow-sm"
                    >
                      <span>{ref.company} · {ref.role}</span>
                      <ExternalLink size={12} />
                    </button>
                  ))}
                </div>
              )}
              {m.source && m.role === 'assistant' && (
                <div className="chat-footer mt-1 flex items-center gap-1.5 opacity-60">
                  <Lock size={11} />
                  <span className="font-mono-piq text-xs">{m.source}</span>
                </div>
              )}
            </div>
          ))}
          {typing && (
            <div className="chat chat-start">
              <div className="chat-image avatar placeholder">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                  <Bot size={16} />
                </div>
              </div>
              <div className="chat-bubble bg-base-100 border border-base-300 py-3">
                <span className="loading loading-dots loading-xs text-primary" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div className="border-t border-base-300 p-4 bg-base-100 flex flex-col gap-3 flex-shrink-0 shadow-[0_-1px_0_0_rgba(0,0,0,0.04)]">
          <div className="flex gap-2 flex-wrap">
            {quickActions.map(a => (
              <button key={a.label}
                className="btn btn-sm rounded-full border border-base-300 font-body text-xs sm:text-sm text-base-content/70 hover:border-primary/40 hover:text-primary transition-all bg-transparent"
                onClick={() => send(a.prompt)}>
                {a.label}
              </button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(); }}>
            <input
              className="input input-bordered input-md flex-1 font-body text-base bg-base-100"
              placeholder="Ask about any company or interview topic (e.g. 'What does Amazon ask?')…"
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-md px-5" disabled={!input.trim() || typing}>
              <Send size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* Clickable Experience Reference Modal */}
      {selectedExp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-base-100 border border-base-300 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-bold text-xl text-base-content">{selectedExp.company}</h3>
                  <span className="badge badge-outline badge-sm font-mono-piq">{selectedExp.role}</span>
                  <span className={`badge badge-sm font-heading ${selectedExp.verified ? 'badge-success text-white' : 'badge-warning text-amber-950'}`}>
                    {selectedExp.verified ? 'Verified' : 'Under Review'}
                  </span>
                </div>
                <p className="text-xs font-body text-base-content/55 mt-1">
                  {selectedExp.interviewType || 'Interview'}{selectedExp.ctcLpa ? ` · ₹${selectedExp.ctcLpa} LPA` : ''}
                </p>
              </div>
              <button className="btn btn-sm btn-circle btn-ghost" onClick={() => setSelectedExp(null)}>
                <X size={16} />
              </button>
            </div>

            {selectedExp.overallSummary && (
              <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 text-sm font-body text-base-content/85 whitespace-pre-line max-h-60 overflow-y-auto">
                {selectedExp.overallSummary}
              </div>
            )}

            {selectedExp.questions?.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedExp.questions.map((q, qi) => (
                  <div key={qi} className="p-3 rounded-xl border border-base-300 bg-base-100 text-xs font-body">
                    <span className="font-heading font-semibold text-base-content">{q.roundName || `Round ${qi + 1}`}: </span>
                    <span className="text-base-content/80">{q.questionText}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button className="btn btn-sm btn-ghost rounded-xl" onClick={() => setSelectedExp(null)}>
                Close
              </button>
              <button
                className="btn btn-sm btn-primary rounded-xl"
                onClick={() => {
                  setSelectedExp(null);
                  navigate('/dashboard');
                }}
              >
                View on Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrepHub;
