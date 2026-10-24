import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getCurrentUser());
  const [token, setToken] = useState(() => authService.getToken());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verify stored session on app mount
    const verifySession = async () => {
      const storedToken = authService.getToken();
      if (storedToken) {
        try {
          const freshUser = await authService.getProfile();
          setUser(freshUser);
          setToken(storedToken);
        } catch {
          // If token verification fails (expired or invalid), clear session
          authService.logout();
          setUser(null);
          setToken(null);
        }
      } else {
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };

    verifySession();
  }, []);

  const login = async (email, password, rememberMe = true) => {
    const result = await authService.login(email, password, rememberMe);
    setUser(result.user);
    setToken(result.token);
    return result;
  };

  const register = async (userData) => {
    const result = await authService.register(userData);
    return result;
  };

  const sendRegistrationOtp = async (userData) => {
    return await authService.sendRegistrationOtp(userData);
  };

  const verifyOtpAndRegister = async (verificationData) => {
    return await authService.verifyOtpAndRegister(verificationData);
  };

  const resendRegistrationOtp = async (data) => {
    return await authService.resendRegistrationOtp(data);
  };

  const forgotPassword = async (email) => {
    return await authService.forgotPassword(email);
  };

  const resetPassword = async (data) => {
    return await authService.resetPassword(data);
  };

  const resendPasswordResetOtp = async (email) => {
    return await authService.resendPasswordResetOtp(email);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setToken(null);
  };

  const updateProfile = async (profileData) => {
    const result = await authService.updateProfile(profileData);
    setUser(result.user);
    if (result.token) {
      setToken(result.token);
    }
    return result;
  };

  const deleteProfile = async () => {
    const result = await authService.deleteProfile();
    setUser(null);
    setToken(null);
    return result;
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isLoading,
    login,
    register,
    sendRegistrationOtp,
    verifyOtpAndRegister,
    resendRegistrationOtp,
    forgotPassword,
    resetPassword,
    resendPasswordResetOtp,
    logout,
    updateProfile,
    deleteProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
