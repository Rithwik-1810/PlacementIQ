import React, { useState, useEffect } from 'react';
import { Globe, TrendingUp, Building2, DollarSign, Zap, ArrowUp } from 'lucide-react';
import { fetchAnalyticsSummary } from '../services/apiService';

const Analytics = () => {
  const [filter, setFilter] = useState('ALL');
  useEffect(() => { fetchAnalyticsSummary(); }, []);

  const companies = [
    { name:'Google',        offers:320,  avg:'45.0', max:'68.0', growth:'+18%', verified:true  },
    { name:'Meta',          offers:180,  avg:'48.0', max:'72.0', growth:'+22%', verified:false },
    { name:'Amazon',        offers:640,  avg:'32.5', max:'48.0', growth:'+15%', verified:true  },
    { name:'Nvidia',        offers:140,  avg:'42.0', max:'58.0', growth:'+35%', verified:false },
    { name:'Microsoft',     offers:480,  avg:'38.0', max:'54.0', growth:'+12%', verified:true  },
    { name:'Goldman Sachs', offers:290,  avg:'28.0', max:'38.0', growth:'+8%',  verified:false },
    { name:'Atlassian',     offers:110,  avg:'36.5', max:'52.0', growth:'+20%', verified:true  },
    { name:'TCS Digital',   offers:1250, avg:'9.0',  max:'14.5', growth:'+25%', verified:false },
  ];

  const kpis = [
    { Icon: Globe,      label:'Interview Experiences', val:'184,500+', sub:'Campus & Industry Verified'     },
    { Icon: Building2,  label:'Companies Tracked',   val:'1,420+',   sub:'FAANG · Tier 1 · FinTech' },
    { Icon: DollarSign, label:'Max Tier 1 Package',  val:'72 LPA',   sub:'Avg 28.5 LPA (Product)'  },
    { Icon: Zap,        label:'Pattern Accuracy',    val:'98.4%',    sub:'Cross-verified'           },
  ];

  const domains = [
    { name:'AI Infrastructure & LLM System Design',  pct:42 },
    { name:'Distributed Systems & Rate Limiting',     pct:30 },
    { name:'Data Structures & Graph Algorithms',      pct:18 },
    { name:'Low-Level Concurrency (Java/C++)',        pct:10 },
  ];

  const filtered = companies.filter(c =>
    filter === 'PLATFORM' ? c.verified : filter === 'WEB' ? !c.verified : true
  );

  return (
    <div className="space-y-10">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-base-300">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-base-content tracking-display">Global Placement Intelligence</h1>
          <p className="font-body text-base sm:text-lg text-base-content/65 mt-1.5">Aggregated from internet-wide interviews and community reports.</p>
        </div>
        {/* Minimal status — just a dot + text */}
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-heading text-xs uppercase tracking-wider text-base-content/60 font-semibold">Live Hiring Insights</span>
        </div>
      </div>

      {/* KPI row — bordered container with shadow */}
      <div className="grid grid-cols-2 md:grid-cols-4 border border-base-300 rounded-2xl shadow-card overflow-hidden mb-2">
        {kpis.map(({ Icon, label, val, sub }, i) => (
          <div key={i} className={`px-6 sm:px-8 py-6 hover:bg-base-200/50 transition-colors ${i > 0 ? 'border-l border-base-300' : ''}`}>
            <div className="flex items-center gap-2 mb-3">
              <Icon size={16} className="text-primary/70" />
              <p className="font-heading text-xs uppercase tracking-wider text-base-content/55 font-semibold">{label}</p>
            </div>
            <p className="font-mono-piq font-bold text-2xl sm:text-3xl text-base-content leading-none mb-2">{val}</p>
            <p className="font-body text-sm text-base-content/55">{sub}</p>
          </div>
        ))}
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

        {/* Table */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-heading font-bold text-lg sm:text-xl text-base-content">Recruiter Package Trends</h2>
            <div className="join">
              {[['ALL','All'],['PLATFORM','Student Verified'],['WEB','Campus Trends']].map(([v,l]) => (
                <button key={v}
                  className={`join-item btn btn-sm font-body px-4 text-xs sm:text-sm ${filter===v ? 'btn-primary' : 'btn-ghost border border-base-300 text-base-content/60'}`}
                  onClick={() => setFilter(v)}>{l}</button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-base-300 rounded-2xl shadow-card">
            <table className="table table-md w-full">
              <thead>
                <tr className="border-b border-base-300">
                  <th className="font-heading text-xs tracking-wider uppercase text-base-content/50 font-semibold py-3.5 bg-transparent">Company</th>
                  <th className="font-heading text-xs tracking-wider uppercase text-base-content/50 font-semibold py-3.5 bg-transparent">Offers</th>
                  <th className="font-heading text-xs tracking-wider uppercase text-base-content/50 font-semibold py-3.5 bg-transparent">Avg CTC</th>
                  <th className="font-heading text-xs tracking-wider uppercase text-base-content/50 font-semibold py-3.5 bg-transparent">Max</th>
                  <th className="font-heading text-xs tracking-wider uppercase text-base-content/50 font-semibold py-3.5 bg-transparent">YOY</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={i} className="border-b border-base-200 hover:bg-base-200/50 transition-colors">
                    <td className="py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="font-heading font-bold text-sm sm:text-base text-primary">{c.name[0]}</span>
                        </div>
                        <div>
                          <p className="font-heading font-semibold text-sm sm:text-base text-base-content">{c.name}</p>
                          {c.verified && (
                            <span className="font-body text-xs text-primary font-medium">● Verified</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="font-mono-piq text-sm sm:text-base text-base-content/60 py-3.5">{c.offers.toLocaleString()}</td>
                    <td className="font-mono-piq text-sm sm:text-base font-semibold text-base-content py-3.5">₹{c.avg}L</td>
                    <td className="font-mono-piq text-sm sm:text-base text-base-content/60 py-3.5">₹{c.max}L</td>
                    <td className="py-3.5">
                      <span className="flex items-center gap-1 font-mono-piq text-sm sm:text-base font-semibold text-primary">
                        <ArrowUp size={13} />{c.growth}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar */}
        <div className="border-l border-base-300 pl-8">
          <h2 className="font-heading font-bold text-lg sm:text-xl text-base-content mb-6">Tech Domain Demand</h2>
          <div className="space-y-6">
            {domains.map((d, i) => (
              <div key={i}>
                <div className="flex justify-between items-baseline mb-2">
                  <span className="font-body text-sm sm:text-base text-base-content/75 leading-snug">{d.name}</span>
                  <span className="font-mono-piq text-sm sm:text-base font-bold text-base-content ml-3 shrink-0">{d.pct}%</span>
                </div>
                <div className="h-1.5 bg-base-300 rounded-full overflow-hidden">
                  <div className="h-full bg-primary/70 rounded-full transition-all duration-700" style={{ width: `${d.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
          {/* Plain insight text — no colored box */}
          <div className="mt-8 pt-5 border-t border-base-300">
            <p className="font-body text-sm text-base-content/60 leading-relaxed">
              42% increase in AI/LLM system design questions across 2025–26 hiring cohorts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
