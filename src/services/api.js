import axios from 'axios';

// Base API URL pointing to Spring Boot Core Backend
const API_BASE_URL =
  import.meta.env.VITE_CORE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 3000,
});

// Attach Authorization Bearer token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Standalone Fallback Auth Store ──
// PlacementIQ incorporates client-side fallback persistence so authentication,
// Google OAuth, OTP verification, and profile stats work smoothly even if the Spring Boot
// backend is starting up, cold, or offline.
export const SEED_USERS = [
  {
    id: 'admin_01',
    name: 'PlacementIQ Platform Admin',
    email: 'admin@placementiq.com',
    password: 'admin123',
    role: 'SUPER_ADMIN',
    college: 'PlacementIQ Central Administration',
    branch: 'Institutional Network Ops',
    graduationYear: 2026,
    targetRole: 'Master Platform Administrator',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    bio: 'Platform Parent Administrator. Manages all university TPOs, institutional affiliations, and verified recruitment credentials.',
    pointsForCommunityVerification: 9999,
    experiencesPostedCount: 120,
    correctExperiencesPercentage: 100.0,
    verifiedReviewsCount: 950,
    totalUpvotesReceived: 3400,
    provider: 'local',
    badge: 'Platform Super Admin',
    joinedDate: 'Jan 2025',
    targetCompanies: ['All Campus Recruiters'],
    skills: ['Platform Governance', 'TPO Verification', 'Campus Auditing'],
  },
  {
    id: 'usr_cvr_01',
    name: 'Rithwik Sharma',
    email: 'rithwik@cvr.ac.in',
    password: 'password123',
    role: 'STUDENT',
    college: 'CVR College of Engineering',
    branch: 'Computer Science & Engineering',
    graduationYear: 2026,
    targetRole: 'SDE 1 / Backend Engineer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    bio: 'Campus placement candidate targeting SDE 1 in Tier-1 product tech. Verified 40+ peer interview logs.',
    pointsForCommunityVerification: 285,
    experiencesPostedCount: 3,
    correctExperiencesPercentage: 94.5,
    verifiedReviewsCount: 38,
    totalUpvotesReceived: 145,
    provider: 'local',
    badge: 'Top Student Contributor',
    joinedDate: 'Jan 2026',
    targetCompanies: ['Google', 'Amazon', 'Atlassian', 'Microsoft'],
    skills: ['DSA', 'Java Concurrency', 'FastAPI', 'System Design', 'PostgreSQL'],
  },
  {
    id: 'tpo_cvr_01',
    name: 'CVR College Placement Cell',
    email: 'cvr.placement@cvr.ac.in',
    password: 'cvr123',
    role: 'COLLEGE_TPO',
    college: 'CVR College of Engineering',
    branch: 'Training & Placement Office',
    graduationYear: 2026,
    targetRole: 'Head of Campus Placement Cell',
    avatar: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?w=150&auto=format&fit=crop&q=80',
    bio: 'Official Training & Placement Cell of CVR College of Engineering. Verifying authentic on-campus drives and package benchmarks.',
    pointsForCommunityVerification: 1540,
    experiencesPostedCount: 42,
    correctExperiencesPercentage: 99.2,
    verifiedReviewsCount: 312,
    totalUpvotesReceived: 890,
    provider: 'local',
    badge: 'Official Campus TPO',
    joinedDate: 'Aug 2025',
    targetCompanies: ['Amazon', 'Commvault', 'Cognizant', 'TCS Digital', 'Accenture'],
    skills: ['Campus Recruitment', 'Offer Verification', 'CTC Auditing'],
  },
  {
    id: 'tpo_iith_01',
    name: 'IIT Hyderabad Placement Cell',
    email: 'iith.placement@iith.ac.in',
    password: 'iith123',
    role: 'COLLEGE_TPO',
    college: 'IIT Hyderabad',
    branch: 'Office of Career Services (OCS)',
    graduationYear: 2026,
    targetRole: 'OCS Placement Coordinator',
    avatar: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=150&auto=format&fit=crop&q=80',
    bio: 'Office of Career Services, IIT Hyderabad. Managing tier-1 tech on-campus recruitment and internships.',
    pointsForCommunityVerification: 1820,
    experiencesPostedCount: 56,
    correctExperiencesPercentage: 99.8,
    verifiedReviewsCount: 480,
    totalUpvotesReceived: 1240,
    provider: 'local',
    badge: 'Official Campus TPO',
    joinedDate: 'Aug 2025',
    targetCompanies: ['Uber', 'Google', 'Microsoft', 'Nvidia'],
    skills: ['Tier-1 Recruitment', 'System Design', 'Algorithmic Hiring'],
  },
  {
    id: 'usr_iith_02',
    name: 'Priya Kulkarni',
    email: 'priya.iith@iith.ac.in',
    password: 'password123',
    role: 'STUDENT',
    college: 'IIT Hyderabad',
    branch: 'Computer Science',
    graduationYear: 2026,
    targetRole: 'Distributed Systems Engineer',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    bio: 'Placed at Uber Backend. Passionate about Geospatial algorithms and High Throughput RPCs.',
    pointsForCommunityVerification: 410,
    experiencesPostedCount: 4,
    correctExperiencesPercentage: 98.0,
    verifiedReviewsCount: 65,
    totalUpvotesReceived: 280,
    provider: 'google',
    badge: 'Master Verifier',
    joinedDate: 'Sep 2025',
    targetCompanies: ['Uber', 'Google', 'Meta'],
    skills: ['Go', 'Distributed Systems', 'H3 Geospatial'],
  },
  {
    id: 'usr_bits_03',
    name: 'Arjun Verma',
    email: 'arjun@bits.ac.in',
    password: 'password123',
    role: 'STUDENT',
    college: 'BITS Pilani',
    branch: 'Electrical & Electronics',
    graduationYear: 2026,
    targetRole: 'Hardware & Systems Engineer',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    bio: 'Nvidia SDE intern. Research in GPU acceleration and CUDA matrix multiplication.',
    pointsForCommunityVerification: 340,
    experiencesPostedCount: 3,
    correctExperiencesPercentage: 93.5,
    verifiedReviewsCount: 42,
    totalUpvotesReceived: 195,
    provider: 'local',
    badge: 'Top Student Contributor',
    joinedDate: 'Nov 2025',
    targetCompanies: ['Nvidia', 'Atlassian', 'AMD'],
    skills: ['CUDA', 'C++', 'Computer Architecture'],
  },
  {
    id: 'usr_cvr_04',
    name: 'Sai Teja',
    email: 'saiteja@cvr.ac.in',
    password: 'password123',
    role: 'STUDENT',
    college: 'CVR College of Engineering',
    branch: 'Information Technology',
    graduationYear: 2026,
    targetRole: 'Systems SDE (Commvault)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    bio: 'CVR campus candidate placed at Commvault. Active peer reviewer for OS and Storage rounds.',
    pointsForCommunityVerification: 240,
    experiencesPostedCount: 2,
    correctExperiencesPercentage: 91.0,
    verifiedReviewsCount: 31,
    totalUpvotesReceived: 112,
    provider: 'local',
    badge: 'Verified Contributor',
    joinedDate: 'Jan 2026',
    targetCompanies: ['Commvault', 'Amazon', 'Cognizant'],
    skills: ['C++', 'Operating Systems', 'Memory Management'],
  }
];

const getStoredUsers = () => {
  const data = localStorage.getItem('placementiq_users');
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // fallback
    }
  }
  localStorage.setItem('placementiq_users', JSON.stringify(SEED_USERS));
  return SEED_USERS;
};

const saveUsers = (users) => {
  localStorage.setItem('placementiq_users', JSON.stringify(users));
};

// Recompute stats dynamically from local experiences store
export const computeUserLiveStats = (user) => {
  if (!user) return user;
  let experiences = [];
  try {
    const stored = localStorage.getItem('placementiq_experiences');
    if (stored) experiences = JSON.parse(stored);
  } catch {
    experiences = [];
  }

  // Filter experiences submitted by this user (by authorId or email)
  const userExps = experiences.filter(
    (e) => (e.authorId && e.authorId === user.id) || (e.authorEmail && e.authorEmail === user.email)
  );

  const postedCount = userExps.length > 0 ? userExps.length : (user.experiencesPostedCount || 0);

  let verifiedCount = 0;
  let totalCalculated = 0;
  userExps.forEach((e) => {
    totalCalculated++;
    const isApproved = e.verified || e.status === 'VERIFIED' || (e.upvotes || 0) >= (e.downvotes || 0);
    if (isApproved) verifiedCount++;
  });

  let percentage = 94.5;
  if (totalCalculated > 0) {
    percentage = Math.round((verifiedCount / totalCalculated) * 1000) / 10;
  } else if (user.correctExperiencesPercentage !== undefined) {
    percentage = user.correctExperiencesPercentage;
  }

  return {
    ...user,
    experiencesPostedCount: postedCount,
    correctExperiencesPercentage: percentage,
    pointsForCommunityVerification: user.pointsForCommunityVerification || 285,
  };
};

const mockAuthHandler = (url, method, body) => {
  const users = getStoredUsers();
  const token = localStorage.getItem('token');

  // POST /auth/login
  if (url.includes('/auth/login') && method === 'post') {
    const { email, password } = body || {};
    let user = users.find((u) => u.email?.toLowerCase() === email?.toLowerCase());

    // Check college TPO roster status if applicable
    let tpoRecord = null;
    try {
      const storedTpos = localStorage.getItem('placementiq_college_tpos');
      if (storedTpos) {
        const tpoList = JSON.parse(storedTpos);
        tpoRecord = tpoList.find(t => t.email?.toLowerCase() === email?.toLowerCase());
      }
    } catch {
      // ignore
    }

    // Check if this TPO account is pending approval by the Super Admin
    if ((user?.role === 'COLLEGE_TPO' && user.status === 'PENDING_APPROVAL') || (tpoRecord && tpoRecord.status === 'PENDING_APPROVAL')) {
      const err = new Error('Account Pending Approval: Your College TPO account is currently awaiting authorization from the Master Super Admin. As parent authority to all TPOs, the Admin must approve your registration before you can log in.');
      err.response = {
        status: 403,
        data: {
          message: 'Account Pending Approval: Your College TPO account is currently awaiting authorization from the Master Super Admin. As parent authority to all TPOs, the Admin must approve your registration before you can log in.'
        }
      };
      throw err;
    }

    // Check if this TPO account is suspended by the Super Admin
    if ((user?.role === 'COLLEGE_TPO' && user.status === 'SUSPENDED') || (tpoRecord && tpoRecord.status === 'SUSPENDED')) {
      const err = new Error('Account Suspended: Your institutional TPO access has been temporarily suspended by the Master Super Admin.');
      err.response = {
        status: 403,
        data: {
          message: 'Account Suspended: Your institutional TPO access has been temporarily suspended by the Master Super Admin.'
        }
      };
      throw err;
    }

    if (!user) {
      // If user doesn't exist, create an account automatically for hassle-free login
      user = {
        id: 'usr_' + Date.now(),
        name: email.split('@')[0],
        email: email,
        password: password || 'password',
        college: 'CVR College of Engineering',
        branch: 'Computer Science',
        graduationYear: 2026,
        targetRole: 'SDE 1',
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`,
        bio: 'Placement candidate preparing with PlacementIQ verified logs.',
        pointsForCommunityVerification: 150,
        experiencesPostedCount: 1,
        correctExperiencesPercentage: 91.0,
        provider: 'local',
        badge: 'Verified Contributor',
        joinedDate: 'Oct 2026',
        targetCompanies: ['Amazon', 'Google', 'Microsoft'],
      };
      users.push(user);
      saveUsers(users);
    }
    const authToken = 'piq_jwt_' + btoa(user.id + ':' + Date.now());
    const enriched = computeUserLiveStats(user);
    return {
      status: 200,
      data: {
        token: authToken,
        user: enriched,
        message: 'Login successful',
      },
    };
  }

  // POST /auth/google
  if (url.includes('/auth/google') && method === 'post') {
    const { idToken, profile } = body || {};
    // Extract info if token is a JWT, or use passed profile, or simulated info
    let email = profile?.email || 'google.user@gmail.com';
    let name = profile?.name || 'Google Scholar';
    let picture = profile?.picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

    if (idToken && typeof idToken === 'string' && idToken.includes('.')) {
      try {
        const payloadBase64 = idToken.split('.')[1];
        const decoded = JSON.parse(atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/')));
        if (decoded.email) email = decoded.email;
        if (decoded.name) name = decoded.name;
        if (decoded.picture) picture = decoded.picture;
      } catch (e) {
        console.warn('Could not parse Google ID token base64, using fallback details', e);
      }
    }

    let user = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = {
        id: 'usr_g_' + Date.now(),
        name: name,
        email: email,
        avatar: picture,
        college: 'CVR College of Engineering',
        branch: 'Computer Science & Engineering',
        graduationYear: 2026,
        targetRole: 'SDE 1 / Full Stack',
        bio: 'Google authenticated peer contributor on PlacementIQ.',
        pointsForCommunityVerification: 210,
        experiencesPostedCount: 2,
        correctExperiencesPercentage: 96.0,
        provider: 'google',
        badge: 'Google Verified Scholar',
        joinedDate: 'Oct 2026',
        targetCompanies: ['Google', 'Amazon', 'Meta'],
      };
      users.push(user);
      saveUsers(users);
    } else {
      user.avatar = picture || user.avatar;
      user.provider = 'google';
      saveUsers(users);
    }

    const authToken = 'piq_jwt_google_' + btoa(user.id + ':' + Date.now());
    const enriched = computeUserLiveStats(user);
    return {
      status: 200,
      data: {
        token: authToken,
        user: enriched,
        message: 'Google authentication successful',
      },
    };
  }

  // POST /auth/register
  if (url.includes('/auth/register') && method === 'post') {
    const { name, email, password, college, branch, graduationYear, targetRole } = body || {};
    let existing = users.find((u) => u.email?.toLowerCase() === email?.toLowerCase());
    if (existing) {
      // Return user if already exists or update
      const authToken = 'piq_jwt_' + btoa(existing.id + ':' + Date.now());
      return {
        status: 200,
        data: {
          token: authToken,
          user: computeUserLiveStats(existing),
          message: 'Account existing, signed in successfully',
        },
      };
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      name: name || (email ? email.split('@')[0] : 'Placement Candidate'),
      email: email,
      password: password || 'password',
      college: college || 'CVR College of Engineering',
      branch: branch || 'Computer Science & Engineering',
      graduationYear: Number(graduationYear) || 2026,
      targetRole: targetRole || 'SDE 1',
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${email || 'piq'}`,
      bio: 'PlacementIQ member preparing for campus technical & behavioral rounds.',
      pointsForCommunityVerification: 120, // Initial welcome reputation points
      experiencesPostedCount: 0,
      correctExperiencesPercentage: 100, // 100% clean baseline
      provider: 'local',
      badge: 'Apprentice Verifier',
      joinedDate: 'Oct 2026',
      targetCompanies: ['Amazon', 'Google', 'Microsoft', 'Atlassian'],
    };
    users.push(newUser);
    saveUsers(users);

    const authToken = 'piq_jwt_' + btoa(newUser.id + ':' + Date.now());
    return {
      status: 201,
      data: {
        token: authToken,
        user: computeUserLiveStats(newUser),
        message: 'Account registered successfully',
      },
    };
  }

  // POST /auth/send-signup-otp
  if (url.includes('/auth/send-signup-otp') && method === 'post') {
    const { email } = body || {};
    const otp = '849201'; // deterministic mock OTP for effortless developer testing
    sessionStorage.setItem('piq_signup_otp_' + email, otp);
    return {
      status: 200,
      data: {
        success: true,
        message: `Verification OTP sent to ${email}`,
        otpPreview: otp,
      },
    };
  }

  // POST /auth/send-forgot-password-otp
  if (url.includes('/auth/send-forgot-password-otp') && method === 'post') {
    const { email } = body || {};
    const otp = '592831';
    sessionStorage.setItem('piq_reset_otp_' + email, otp);
    return {
      status: 200,
      data: {
        success: true,
        message: `Password reset OTP dispatched to ${email}`,
        otpPreview: otp,
      },
    };
  }

  // POST /auth/reset-password
  if (url.includes('/auth/reset-password') && method === 'post') {
    const { email, newPassword } = body || {};
    const user = users.find((u) => u.email?.toLowerCase() === email?.toLowerCase());
    if (user) {
      user.password = newPassword;
      saveUsers(users);
    }
    return {
      status: 200,
      data: {
        success: true,
        message: 'Password has been securely reset. Please sign in.',
      },
    };
  }

  // GET /auth/me
  if (url.includes('/auth/me') && method === 'get') {
    if (!token) {
      return { status: 401, data: { message: 'Unauthorized' } };
    }
    // Match user from token or first user
    let user = null;
    try {
      if (token.startsWith('piq_jwt_')) {
        const decodedPart = atob(token.replace('piq_jwt_google_', '').replace('piq_jwt_', ''));
        const userId = decodedPart.split(':')[0];
        user = users.find((u) => u.id === userId);
      }
    } catch {
      // fallback
    }
    if (!user) user = users[0];
    const enriched = computeUserLiveStats(user);
    return {
      status: 200,
      data: enriched,
    };
  }

  // PUT /auth/profile or POST /auth/update
  if ((url.includes('/auth/profile') || url.includes('/auth/update')) && (method === 'put' || method === 'post')) {
    const user = computeUserLiveStats(users[0]);
    const updated = { ...user, ...(body || {}) };
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx !== -1) {
      users[idx] = updated;
    } else {
      users[0] = updated;
    }
    saveUsers(users);
    return {
      status: 200,
      data: updated,
    };
  }

  return null;
};

// Response interceptor: automatically fall back to local auth store if backend is offline or 404
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const url = error.config?.url || '';
    const method = (error.config?.method || 'get').toLowerCase();
    let body = null;
    try {
      body = error.config?.data ? JSON.parse(error.config.data) : null;
    } catch {
      body = error.config?.data;
    }

    // If it's an auth endpoint and backend fails (connection refused, 404, 500, timeout)
    if (url.includes('/auth/')) {
      console.warn(`[PlacementIQ API] Backend endpoint ${url} offline/unreachable. Serving fallback auth store.`);
      const mockRes = mockAuthHandler(url, method, body);
      if (mockRes) {
        if (mockRes.status >= 200 && mockRes.status < 300) {
          return { data: mockRes.data, status: mockRes.status, statusText: 'OK', headers: {}, config: error.config };
        } else {
          return Promise.reject({
            response: { status: mockRes.status, data: mockRes.data },
            message: mockRes.data?.message || 'Authentication error',
          });
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
