import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import { getSavedExperienceIds, toggleSaveExperienceId } from '../services/apiService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);
  
  // Bookmarked / Saved experiences
  const [savedExperienceIds, setSavedExperienceIds] = useState(() => getSavedExperienceIds('default'));

  // College segregation scope: 'ALL' or specific college (e.g. 'CVR College of Engineering')
  const [collegeScope, setCollegeScope] = useState(() => localStorage.getItem('piq_college_scope') || 'CVR College of Engineering');

  useEffect(() => {
    localStorage.setItem('piq_college_scope', collegeScope);
  }, [collegeScope]);

  // Load current user on initial mount or token change
  const refreshUser = useCallback(async () => {
    const curToken = localStorage.getItem('token');
    if (!curToken) {
      const usersData = localStorage.getItem('placementiq_users');
      if (usersData) {
        try {
          const parsed = JSON.parse(usersData);
          if (parsed && parsed.length > 0) {
            const demoToken = 'piq_jwt_' + btoa(parsed[0].id + ':' + Date.now());
            localStorage.setItem('token', demoToken);
            setToken(demoToken);
            setUser(parsed[0]);
            if (parsed[0].college) {
              setCollegeScope(parsed[0].college);
            }
            setSavedExperienceIds(getSavedExperienceIds(parsed[0].id));
            setLoading(false);
            return;
          }
        } catch {
          // ignore
        }
      }
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await authService.getCurrentUser();
      if (data) {
        const u = data.user || data;
        setUser(u);
        if (u.college) {
          setCollegeScope(u.college);
        }
        setSavedExperienceIds(getSavedExperienceIds(u.id));
      } else {
        setUser(null);
      }
    } catch (err) {
      console.warn('Error fetching current user:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    setLoading(true);
    try {
      const res = await authService.login(credentials);
      if (res.token) {
        setToken(res.token);
      }
      if (res.user) {
        setUser(res.user);
        if (res.user.college) {
          setCollegeScope(res.user.college);
        }
        setSavedExperienceIds(getSavedExperienceIds(res.user.id));
      } else {
        await refreshUser();
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async (idToken, profile = null, accessToken = null) => {
    setLoading(true);
    try {
      const res = await authService.googleLogin(idToken, profile, accessToken);
      if (res.token) {
        setToken(res.token);
      }
      if (res.user) {
        setUser(res.user);
        if (res.user.college) {
          setCollegeScope(res.user.college);
        }
        setSavedExperienceIds(getSavedExperienceIds(res.user.id));
      } else {
        await refreshUser();
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await authService.register(userData);
      if (res.token) {
        setToken(res.token);
      }
      if (res.user) {
        setUser(res.user);
        if (res.user.college) {
          setCollegeScope(res.user.college);
        }
        setSavedExperienceIds(getSavedExperienceIds(res.user.id));
      } else {
        await refreshUser();
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authService.logout();
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const updated = await authService.updateProfile(profileData);
      setUser(prev => ({ ...prev, ...(updated.user || updated) }));
      return updated;
    } catch (e) {
      console.error('Failed to update profile', e);
      throw e;
    }
  };

  // Called when user votes or audits in Community Verify
  const recordVerificationVote = () => {
    const updatedPts = authService.addVerificationPoints(5);
    setUser(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        pointsForCommunityVerification: (prev.pointsForCommunityVerification || 0) + 5,
        verifiedReviewsCount: (prev.verifiedReviewsCount || 0) + 1,
      };
    });
    return updatedPts;
  };

  // Called when user submits a new interview experience
  const recordExperienceSubmitted = (newExp) => {
    setUser(prev => {
      if (!prev) return prev;
      const newCount = (prev.experiencesPostedCount || 0) + 1;
      const newPts = (prev.pointsForCommunityVerification || 0) + 25;
      return {
        ...prev,
        experiencesPostedCount: newCount,
        pointsForCommunityVerification: newPts,
      };
    });
  };

  // ── Bookmarking / Saved Experiences ──
  const toggleBookmark = (experienceId) => {
    const userId = user?.id || 'default';
    const result = toggleSaveExperienceId(experienceId, userId);
    setSavedExperienceIds(result.allIds);
    return result.saved;
  };

  const isSaved = (experienceId) => {
    return savedExperienceIds.includes(experienceId);
  };

  const isCollegeTpo = user?.role === 'COLLEGE_TPO';

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    isCollegeTpo,
    collegeScope,
    setCollegeScope,
    savedExperienceIds,
    toggleBookmark,
    isSaved,
    login,
    googleLogin,
    register,
    logout,
    refreshUser,
    updateProfile,
    recordVerificationVote,
    recordExperienceSubmitted,
    sendSignupOtp: authService.sendSignupOtp,
    sendForgotPasswordOtp: authService.sendForgotPasswordOtp,
    resetPassword: authService.resetPassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
