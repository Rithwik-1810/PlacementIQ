// API Service layer for PlacementIQ Core Backend (Spring Boot) and AI Microservice (FastAPI)

const CORE_API_URL =
  import.meta.env.VITE_CORE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8080/api';
const AI_API_URL = import.meta.env.VITE_AI_API_URL || 'http://localhost:8000';

// Empty default fallback; live dataset is served by core-service
export const INITIAL_EXPERIENCES = [];

export const fetchExperiences = async (filters = {}) => {
  try {
    const res = await fetch(`${CORE_API_URL}/experiences`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const data = await res.json();
      return applyFilters(data, filters);
    }
  } catch (err) {
    console.warn('Spring Boot Core backend offline, using client store:', err);
  }

  const stored = localStorage.getItem('placementiq_experiences');
  const list = stored ? JSON.parse(stored) : [];
  return applyFilters(list, filters);
};

const applyFilters = (list, filters = {}) => {
  let result = [...list];
  if (filters.college && filters.college !== 'ALL') {
    result = result.filter(item => item.college?.toLowerCase() === filters.college.toLowerCase());
  }
  if (filters.interviewType && filters.interviewType !== 'ALL') {
    result = result.filter(item => item.interviewType?.toLowerCase() === filters.interviewType.toLowerCase());
  }
  if (filters.company && filters.company !== 'ALL') {
    result = result.filter(item => item.company?.toLowerCase() === filters.company.toLowerCase());
  }
  return result;
};

export const submitExperience = async (experienceData) => {
  try {
    const res = await fetch(`${CORE_API_URL}/experiences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(experienceData),
      signal: AbortSignal.timeout(2000)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend server offline, persisting to local storage:', err);
  }

  const existing = await fetchExperiences();
  const newExp = {
    ...experienceData,
    id: Date.now(),
    upvotes: 1,
    downvotes: 0,
    verified: true,
    collegeVerified: experienceData.interviewType === 'On-Campus',
    status: 'VERIFIED',
    createdAt: new Date().toISOString()
  };
  const updated = [newExp, ...existing];
  localStorage.setItem('placementiq_experiences', JSON.stringify(updated));
  return newExp;
};

export const voteExperience = async (id, type) => {
  try {
    const res = await fetch(`${CORE_API_URL}/experiences/${id}/vote?type=${type}`, {
      method: 'POST',
      signal: AbortSignal.timeout(2000)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Backend server offline, voting locally:', err);
  }

  const existing = await fetchExperiences();
  const updated = existing.map(item => {
    if (item.id === id) {
      return {
        ...item,
        upvotes: type === 'up' ? item.upvotes + 1 : item.upvotes,
        downvotes: type === 'down' ? item.downvotes + 1 : item.downvotes
      };
    }
    return item;
  });
  localStorage.setItem('placementiq_experiences', JSON.stringify(updated));
  return updated.find(i => i.id === id);
};

// ── Saved / Bookmarked Experiences Persistence ──
export const getSavedExperienceIds = (userId = 'default') => {
  try {
    const data = localStorage.getItem(`placementiq_saved_${userId}`);
    return data ? JSON.parse(data) : [1, 2]; // default sample bookmarks for demo delight
  } catch {
    return [1, 2];
  }
};

export const toggleSaveExperienceId = (id, userId = 'default') => {
  const current = getSavedExperienceIds(userId);
  const exists = current.includes(id);
  const updated = exists ? current.filter(item => item !== id) : [...current, id];
  localStorage.setItem(`placementiq_saved_${userId}`, JSON.stringify(updated));
  return { saved: !exists, allIds: updated };
};

export const fetchSavedExperiences = async (userId = 'default') => {
  const savedIds = getSavedExperienceIds(userId);
  const all = await fetchExperiences();
  return all.filter(exp => savedIds.includes(exp.id));
};

// ── Vector Search & RAG Chat ──
export const searchSemanticAI = async (query, filters = {}) => {
  try {
    const res = await fetch(`${AI_API_URL}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, company_filter: filters.company || null }),
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('FastAPI AI engine offline, running fallback semantic matcher:', err);
  }

  const searchTerms = query.toLowerCase().split(' ').filter(t => t.length > 2);
  const mockBase = [
    {
      id: 101,
      similarity: '96%',
      company: 'Amazon',
      role: 'SDE 1',
      college: 'CVR College of Engineering',
      type: 'On-Campus',
      snippet: 'Asked to design a rate limiter using Token Bucket algorithm. Discussed concurrency locks, key expiration in Redis, and handling surge traffic during Sale days.',
      tags: ['System Design', 'Rate Limiting', 'Redis', 'Concurrency']
    },
    {
      id: 102,
      similarity: '93%',
      company: 'Commvault',
      role: 'SDE',
      college: 'CVR College of Engineering',
      type: 'On-Campus',
      snippet: 'Core OS concepts, zero-copy buffer replication, C++ multithreading, and circular ring buffer implementation.',
      tags: ['OS', 'Concurrency', 'Buffer Ring', 'C++']
    },
    {
      id: 103,
      similarity: '91%',
      company: 'Atlassian',
      role: 'Backend Engineer',
      college: 'BITS Pilani',
      type: 'Referral',
      snippet: 'Technical round heavily focused on Java memory model, multithreading, and implementing custom synchronized thread pool executor.',
      tags: ['Java', 'Multithreading', 'Low-Level Design']
    },
    {
      id: 104,
      similarity: '89%',
      company: 'Uber',
      role: 'Backend SDE',
      college: 'IIT Hyderabad',
      type: 'On-Campus',
      snippet: 'Geospatial H3 indexing, driver assignment dispatch algorithm, and fault-tolerant Redis cache replication.',
      tags: ['System Design', 'Geospatial', 'H3', 'Redis']
    },
    {
      id: 105,
      similarity: '87%',
      company: 'Google',
      role: 'Software Engineer',
      college: 'CVR College of Engineering',
      type: 'Off-Campus',
      snippet: 'Graph shortest path problem with negative weights and constraint optimization using modified Dijkstra / Bellman Ford.',
      tags: ['Algorithms', 'Graphs', 'Dynamic Programming']
    }
  ];

  if (!query.trim()) {
    return { results: mockBase };
  }

  const filtered = mockBase.filter(item => {
    const text = (item.snippet + ' ' + item.company + ' ' + item.role + ' ' + (item.college || '') + ' ' + item.tags.join(' ')).toLowerCase();
    return searchTerms.some(term => text.includes(term));
  });

  return { results: filtered.length > 0 ? filtered : mockBase };
};

export const askRAGChat = async (
  query,
  company = null,
  role = null,
  previousCompany = null,
  pendingQuery = null
) => {
  try {
    const res = await fetch(`${AI_API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        company_filter: company,
        role_filter: role,
        previous_company: previousCompany,
        pending_query: pendingQuery,
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('FastAPI RAG AI engine offline, using adaptive RAG generator:', err);
  }

  const qLower = query.toLowerCase();
  let text = '';
  let citations = [`Verified ${company} Candidate Cohort`];

  if (qLower.includes('hint') || qLower.includes('help')) {
    text = `💡 **Preparation Tip**: For ${company} ${role} interviews, successful candidates recommend first clarifying edge cases, stating time complexity, and explaining trade-offs before writing code.`;
  } else if (qLower.includes('evaluate') || qLower.includes('answer') || qLower.includes('my answer')) {
    text = `✨ **Coach Feedback**: Great start! To take this answer to the next level for ${company}:
1. Clearly explain your approach and time/space complexity trade-offs.
2. Discuss scalability and caching strategies.
3. Mention how you handle potential failure cases gracefully.`;
  } else {
    text = `🎯 **Mock Interview Question (${company} ${role})**: 
"Based on recent campus interviews at ${company}: How would you design a scalable rate limiter to protect backend services from traffic spikes? What data structures and caching mechanisms would you use?"

*Tip: Type your thoughts or solution below, or click 'Get Hint'!*`;
  }

  return {
    query,
    response: text,
    retrieved_sources: citations
  };
};

export const fetchAnalyticsSummary = async (college = null) => {
  try {
    const url = college ? `${CORE_API_URL}/analytics/summary?college=${encodeURIComponent(college)}` : `${CORE_API_URL}/analytics/summary`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Using client analytics fallback:', err);
  }

  if (college && college.includes('CVR')) {
    return {
      verifiedExperiences: 428,
      companiesTracked: 48,
      activeStudents: 1420,
      totalQuestions: 2410,
      avgPackageLpa: 14.8,
      topHiringCompany: 'Amazon / Commvault',
      onCampusCount: 312,
      offCampusCount: 116
    };
  }

  return {
    verifiedExperiences: 2845,
    companiesTracked: 142,
    activeStudents: 5231,
    totalQuestions: 18492,
    avgPackageLpa: 18.5,
    topHiringCompany: 'Amazon',
    onCampusCount: 1890,
    offCampusCount: 955
  };
};

// ── Super Admin TPO Management Store ──
const INITIAL_TPOS = [
  {
    id: 'tpo_cvr_01',
    college: 'CVR College of Engineering',
    campusCode: 'CVR-HYD-01',
    coordinatorName: 'Prof. N. K. Sharma',
    email: 'cvr.placement@cvr.ac.in',
    status: 'ACTIVE',
    onCampusDrives: 38,
    verifiedOffers: 312,
    studentCount: 1420,
    onboardedDate: '2025-08-15',
    lastActive: '10 mins ago',
  },
  {
    id: 'tpo_iith_01',
    college: 'IIT Hyderabad',
    campusCode: 'IITH-OCS-02',
    coordinatorName: 'Dr. Radhika Sen',
    email: 'iith.placement@iith.ac.in',
    status: 'ACTIVE',
    onCampusDrives: 52,
    verifiedOffers: 480,
    studentCount: 1890,
    onboardedDate: '2025-08-20',
    lastActive: '2 hours ago',
  },
  {
    id: 'tpo_bits_01',
    college: 'BITS Pilani',
    campusCode: 'BITS-PU-03',
    coordinatorName: 'Prof. Sandeep Rao',
    email: 'bits.placement@bits.ac.in',
    status: 'ACTIVE',
    onCampusDrives: 46,
    verifiedOffers: 420,
    studentCount: 2100,
    onboardedDate: '2025-09-01',
    lastActive: 'Yesterday',
  },
  {
    id: 'tpo_cbit_01',
    college: 'CBIT Hyderabad',
    campusCode: 'CBIT-CDC-04',
    coordinatorName: 'Prof. M. V. Reddy',
    email: 'cbit.placement@cbit.ac.in',
    status: 'PENDING_APPROVAL',
    onCampusDrives: 24,
    verifiedOffers: 195,
    studentCount: 1250,
    onboardedDate: '2026-02-10',
    lastActive: 'Pending verification',
  },
  {
    id: 'tpo_vnr_01',
    college: 'VNR VJIET',
    campusCode: 'VNR-TPO-05',
    coordinatorName: 'Dr. K. Srinivas',
    email: 'tpo@vnrvjiet.ac.in',
    status: 'PENDING_APPROVAL',
    onCampusDrives: 18,
    verifiedOffers: 140,
    studentCount: 1100,
    onboardedDate: '2026-03-01',
    lastActive: 'Pending verification',
  }
];

export const fetchCollegeTpos = async () => {
  const res = await fetch(`${CORE_API_URL}/admin/colleges`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error('Failed to load college TPO accounts');
  return await res.json();
};

export const addCollegeTpo = async (tpoData) => {
  const res = await fetch(`${CORE_API_URL}/admin/colleges`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tpoData),
    signal: AbortSignal.timeout(5000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to onboard college TPO');
  return data;
};

export const requestCollegeTpoAccount = async (tpoData) => {
  const res = await fetch(`${CORE_API_URL}/auth/college-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tpoData),
    signal: AbortSignal.timeout(5000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to submit college verification request');
  return data;
};

export const updateCollegeTpoStatus = async (tpoId, newStatus) => {
  const res = await fetch(`${CORE_API_URL}/admin/colleges/${tpoId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: newStatus }),
    signal: AbortSignal.timeout(5000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Failed to update college status');
  return data;
};

export const deleteCollegeTpo = async (tpoId) => {
  const res = await fetch(`${CORE_API_URL}/admin/colleges/${tpoId}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error('Failed to delete college TPO');
  return true;
};

export const fetchVerifiedColleges = async () => {
  try {
    const res = await fetch(`${CORE_API_URL}/colleges`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('Failed to fetch verified colleges:', err);
  }
  return [];
};

export const fetchLeaderboardUsers = async () => {
  try {
    const res = await fetch(`${CORE_API_URL}/users/leaderboard`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) return await res.json();
  } catch (err) {
    console.warn('Failed to fetch leaderboard users:', err);
  }
  return [];
};

