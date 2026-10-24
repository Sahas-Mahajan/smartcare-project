import api from './api';

const TOKEN_KEY = 'smartcare_token';
const USER_KEY = 'smartcare_user';
const REMEMBER_KEY = 'smartcare_remember';

/**
 * Authentication Service for React Client
 */
export const authService = {
  /**
   * Log in user with email and password
   * @param {String} email
   * @param {String} password
   * @param {Boolean} rememberMe
   * @returns {Promise<{ user: Object, token: String }>}
   */
  async login(email, password, rememberMe = true) {
    const response = await api.post('/auth/login', { email, password });
    const { user, token } = response.data.data;

    this.setSession(user, token, rememberMe);
    return { user, token };
  },

  /**
   * Request 6-digit email verification OTP for registration
   * @param {Object} userData { name, email, password, role }
   * @returns {Promise<Object>}
   */
  async sendRegistrationOtp(userData) {
    const response = await api.post('/auth/send-otp', userData);
    return response.data;
  },

  /**
   * Verify 6-digit OTP and complete account registration
   * @param {Object} verificationData { name, email, password, role, otp }
   * @returns {Promise<{ user: Object, token: String, message: String }>}
   */
  async verifyOtpAndRegister(verificationData) {
    const response = await api.post('/auth/verify-register', verificationData);
    const { user, token } = response.data.data;
    return { user, token, message: response.data.message };
  },

  /**
   * Resend 6-digit verification code to email
   * @param {Object} data { email, name }
   * @returns {Promise<Object>}
   */
  async resendRegistrationOtp(data) {
    const response = await api.post('/auth/resend-otp', data);
    return response.data;
  },

  /**
   * Register a new user (fallback)
   * @param {Object} userData { name, email, password, role, otp }
   * @returns {Promise<{ user: Object, token: String }>}
   */
  async register(userData) {
    if (userData.otp) {
      return this.verifyOtpAndRegister(userData);
    }
    return this.sendRegistrationOtp(userData);
  },

  /**
   * Request 6-digit password reset OTP to email
   * @param {String} email
   * @returns {Promise<Object>}
   */
  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Verify OTP and set new password
   * @param {Object} data { email, otp, newPassword }
   * @returns {Promise<Object>}
   */
  async resetPassword({ email, otp, newPassword }) {
    const response = await api.post('/auth/reset-password', { email, otp, newPassword });
    return response.data;
  },

  /**
   * Resend password reset OTP
   * @param {String} email
   * @returns {Promise<Object>}
   */
  async resendPasswordResetOtp(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Fetch current authenticated user profile
   * @returns {Promise<Object>}
   */
  async getProfile() {
    const response = await api.get('/auth/me');
    const user = response.data.data.user;
    this.updateStoredUser(user);
    return user;
  },

  /**
   * Update current user profile
   * @param {Object} profileData { name, email, phoneNumber, password }
   * @returns {Promise<{ user: Object, token: String }>}
   */
  async updateProfile(profileData) {
    const response = await api.put('/auth/profile', profileData);
    const { user, token } = response.data.data;
    if (token) {
      const remember = localStorage.getItem(REMEMBER_KEY) !== 'false';
      this.setSession(user, token, remember);
    } else {
      this.updateStoredUser(user);
    }
    return { user, token };
  },

  /**
   * Delete current user profile
   * @returns {Promise<Object>}
   */
  async deleteProfile() {
    const response = await api.delete('/auth/profile');
    this.logout();
    return response.data;
  },

  /**
   * Store token and user details in storage
   */
  setSession(user, token, remember = true) {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem(REMEMBER_KEY, 'true');
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem(REMEMBER_KEY, 'false');
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  },

  /**
   * Update cached user data without altering token
   */
  updateStoredUser(user) {
    if (localStorage.getItem(TOKEN_KEY)) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    if (sessionStorage.getItem(TOKEN_KEY)) {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  },

  /**
   * Clear session on logout
   */
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  },

  /**
   * Get stored JWT token
   * @returns {String|null}
   */
  getToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  },

  /**
   * Get stored User object
   * @returns {Object|null}
   */
  getCurrentUser() {
    const userStr =
      localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  /**
   * Check if token is available
   * @returns {Boolean}
   */
  isAuthenticated() {
    return Boolean(this.getToken());
  },
};

export default authService;
