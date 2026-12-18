import React, { useState, useEffect, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import SubmitExperience from './pages/SubmitExperience';
import PrepHub from './pages/PrepHub';
import CommunityVerify from './pages/CommunityVerify';
import Analytics from './pages/Analytics';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import CollegePortal from './pages/CollegePortal';
import Leaderboard from './pages/Leaderboard';
import AdminDashboard from './pages/AdminDashboard';

export const ThemeContext = createContext();

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '1092837465-mockclientid.apps.googleusercontent.com';

function App() {
  const [theme, setTheme] = useState(localStorage.getItem('piq-theme') || 'light');

  useEffect(() => {
    const t = theme === 'dark' ? 'placementiq_dark' : 'placementiq';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('piq-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Marketing & Auth Pages */}
              <Route path="/"                 element={<LandingPage />} />
              <Route path="/login"            element={<SignIn />} />
              <Route path="/signin"           element={<SignIn />} />
              <Route path="/signup"           element={<SignUp />} />
              <Route path="/register"         element={<SignUp />} />
              <Route path="/forgot-password"  element={<ForgotPassword />} />

              {/* Core Application Protected Workspace */}
              <Route path="/dashboard" element={<Layout />}>
                <Route index element={<Dashboard />} />
              </Route>
              <Route element={<Layout />}>
                <Route path="/submit"           element={<SubmitExperience />} />
                <Route path="/prep-hub"         element={<PrepHub />} />
                <Route path="/verify"           element={<CommunityVerify />} />
                <Route path="/analytics"        element={<Analytics />} />
                <Route path="/college-portal"   element={<CollegePortal />} />
                <Route path="/leaderboard"      element={<Leaderboard />} />
                <Route path="/admin"            element={<AdminDashboard />} />
                <Route path="/profile"          element={<Profile />} />
                <Route path="/profile/:userId"  element={<Profile />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeContext.Provider>
    </GoogleOAuthProvider>
  );
}

export default App;
