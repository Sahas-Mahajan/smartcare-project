import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  Mail,
  Lock,
  ShieldCheck,
  Smartphone,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Button from '../components/common/Button';
import ForgotPasswordModal from '../components/common/ForgotPasswordModal';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || '');
  const [showForgotModal, setShowForgotModal] = useState(() => {
    return new URLSearchParams(location.search).get('forgot') === 'true' || Boolean(location.state?.showForgot);
  });

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      await login(email, password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setErrorMessage(
        err.message || 'Login failed. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8FA] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-4xl w-full bg-white rounded-2xl border border-[#E4E4E7] shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Branding Column */}
        <div className="bg-[#FAF9FD] p-8 sm:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#E4E4E7]">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-10 h-10 rounded-xl bg-[#6C2BD9] text-white flex items-center justify-center shadow-md">
                <HeartPulse className="w-6 h-6 stroke-[2.2]" />
              </div>
              <span className="text-2xl font-bold tracking-tight text-[#18181B]">
                Smart<span className="text-[#6C2BD9]">Care</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#71717A] mt-2 font-normal leading-relaxed max-w-xs">
              IoT-Based Real-Time Health and Fall Monitoring System
            </p>
          </div>

          {/* Clean Illustration Composition */}
          <div className="my-8 sm:my-10 flex items-center justify-center">
            <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-[#F3EEFF] to-[#FAF8FF] border border-[#DDD6FE] flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                {/* Center Heart with Pulse */}
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white border border-[#DDD6FE] shadow-card flex items-center justify-center text-[#6C2BD9]">
                  <HeartPulse className="w-14 h-14 stroke-[1.8] animate-pulse" />
                </div>
                {/* Floating Smartwatch badge */}
                <div className="absolute -bottom-3 -right-3 w-12 h-12 rounded-xl bg-[#6C2BD9] text-white flex items-center justify-center shadow-md">
                  <Smartphone className="w-6 h-6" />
                </div>
                {/* Floating Shield Badge */}
                <div className="absolute -top-3 -left-3 w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#18181B] tracking-tight">
              Welcome Back
            </h2>
            <p className="text-xs sm:text-sm text-[#71717A] mt-1">
              Sign in to your SmartCare account
            </p>
          </div>

          {successMessage && (
            <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-xs text-emerald-800">
              <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#71717A]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#6C2BD9] rounded border-[#E4E4E7] focus:ring-[#6C2BD9]"
                  disabled={loading}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage('');
                  setShowForgotModal(true);
                }}
                className="text-[#6C2BD9] font-medium hover:underline cursor-pointer bg-transparent border-none p-0 text-xs"
              >
                Forgot password?
              </button>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                fullWidth
                size="lg"
                disabled={loading}
                className="flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  'Login'
                )}
              </Button>
            </div>
          </form>

          <div className="mt-8 text-center text-xs text-[#71717A]">
            <span>Don't have an account? </span>
            <Link
              to="/register"
              className="font-semibold text-[#6C2BD9] hover:underline"
            >
              Register
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        initialEmail={email}
        onSuccess={(resetEmail, msg) => {
          setEmail(resetEmail);
          setSuccessMessage(msg || 'Password reset successfully! Please sign in with your new password.');
          setErrorMessage('');
        }}
      />
    </div>
  );
}
