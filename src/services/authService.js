import api from './api';

export const authService = {
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  },

  googleLogin: async (idToken, profile = null, accessToken = null) => {
    const response = await api.post('/auth/google', { idToken, accessToken, profile });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  },

  sendSignupOtp: async (email) => {
    const response = await api.post('/auth/send-signup-otp', { email });
    return response.data;
  },

  sendForgotPasswordOtp: async (email) => {
    const response = await api.post('/auth/send-forgot-password-otp', { email });
    return response.data;
  },

  resetPassword: async (email, otp, newPassword) => {
    const response = await api.post('/auth/reset-password', { email, otp, newPassword });
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
  },

  getCurrentUser: async () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    try {
      const response = await api.get('/auth/me');
      return response.data; // this must include the updated stats
    } catch (error) {
      console.error('Failed to get current user', error);
      // Only return null (sign out) if the server explicitly rejects the token
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        localStorage.removeItem('token');
        return null;
      }
      // For network blips, 500 errors, or cold starts, throw to prevent wiping the user state
      throw error;
    }
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    return response.data;
  },

  // Helper to fetch all experiences authored by a user
  getUserExperiences: (user) => {
    if (!user) return [];
    try {
      const stored = localStorage.getItem('placementiq_experiences');
      const allExps = stored ? JSON.parse(stored) : [];
      return allExps.filter(
        (exp) => (exp.authorId && exp.authorId === user.id) ||
                 (exp.authorEmail && exp.authorEmail === user.email) ||
                 (user.email && exp.authorEmail === user.email)
      );
    } catch {
      return [];
    }
  },

  // Helper to compute and update community verification points & accuracy
  addVerificationPoints: (pointsToAdd = 5) => {
    try {
      const storedUsers = localStorage.getItem('placementiq_users');
      if (storedUsers) {
        const users = JSON.parse(storedUsers);
        if (users.length > 0) {
          users[0].pointsForCommunityVerification = (users[0].pointsForCommunityVerification || 0) + pointsToAdd;
          users[0].verifiedReviewsCount = (users[0].verifiedReviewsCount || 0) + 1;
          localStorage.setItem('placementiq_users', JSON.stringify(users));
          return users[0].pointsForCommunityVerification;
        }
      }
    } catch (e) {
      console.warn('Failed to add verification points', e);
    }
    return 0;
  }
};

export default authService;
