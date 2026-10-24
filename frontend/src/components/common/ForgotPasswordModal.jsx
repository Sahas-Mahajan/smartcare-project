import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mail,
  Lock,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import Button from './Button';
import { useAuth } from '../../context/AuthContext';

export default function ForgotPasswordModal({
  isOpen,
  onClose,
  initialEmail = '',
  onSuccess,
}) {
  const { forgotPassword, resetPassword, resendPasswordResetOtp } = useAuth();

  // Step: 'email' | 'otp'
  const [step, setStep] = useState('email');

  const [email, setEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const otpInputRefs = useRef([]);

  // Sync initialEmail when opened
  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail || '');
      setStep('email');
      setOtpDigits(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage('');
      setInfoMessage('');
      setResendCooldown(0);
    }
  }, [isOpen, initialEmail]);

  // Resend cooldown timer
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  if (!isOpen) return null;

  // Step 1: Send OTP to email
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!email || !email.trim()) {
      setErrorMessage('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email.trim());
      setStep('otp');
      setResendCooldown(60);
      setInfoMessage(
        res?.message || `A 6-digit verification code has been sent to ${email}`
      );
      setTimeout(() => {
        if (otpInputRefs.current[0]) {
          otpInputRefs.current[0].focus();
        }
      }, 100);
    } catch (err) {
      setErrorMessage(
        err.message || 'Failed to send reset code. Please check your email and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit changes
  const handleOtpChange = (index, value) => {
    if (value.length > 1) {
      // Paste support for 6 digits
      const digits = value.replace(/\D/g, '').slice(0, 6).split('');
      const newOtp = [...otpDigits];
      digits.forEach((d, i) => {
        newOtp[i] = d;
      });
      setOtpDigits(newOtp);
      const nextIndex = Math.min(digits.length, 5);
      if (otpInputRefs.current[nextIndex]) {
        otpInputRefs.current[nextIndex].focus();
      }
      return;
    }

    const digit = value.replace(/\D/g, '');
    const newOtp = [...otpDigits];
    newOtp[index] = digit;
    setOtpDigits(newOtp);

    // Auto-advance
    if (digit && index < 5 && otpInputRefs.current[index + 1]) {
      otpInputRefs.current[index + 1].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1].focus();
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setErrorMessage('');
    try {
      const res = await resendPasswordResetOtp(email.trim());
      setResendCooldown(60);
      setInfoMessage(res?.message || `A new 6-digit code has been sent to ${email}`);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to resend code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  // Step 2: Verify OTP and save new password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const fullOtp = otpDigits.join('');

    if (fullOtp.length !== 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({
        email: email.trim(),
        otp: fullOtp,
        newPassword,
      });

      if (onSuccess) {
        onSuccess(email.trim(), res?.message || 'Password reset successfully!');
      }
      onClose();
    } catch (err) {
      setErrorMessage(
        err.message || 'Failed to reset password. Please verify your OTP code.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-[#E4E4E7] relative space-y-5 animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header Badge */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3EEFF] text-[#6C2BD9] flex items-center justify-center shadow-inner">
            <KeyRound className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#18181B] tracking-tight">
              {step === 'email' ? 'Forgot Password?' : 'Reset Your Password'}
            </h3>
            <p className="text-xs text-[#71717A] mt-0.5">
              {step === 'email'
                ? 'Enter your email to receive a 6-digit reset code'
                : `Enter the code sent to ${email}`}
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Info / Success Alert */}
        {infoMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* STEP 1: Enter Email Form */}
        {step === 'email' && (
          <form onSubmit={handleRequestOtp} className="space-y-4 text-xs">
            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
              <p className="text-[11px] text-[#71717A] mt-1.5 leading-relaxed">
                We'll send a 6-digit verification code to this email to confirm your identity.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-semibold text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <Button
                type="submit"
                size="md"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Code...</span>
                  </>
                ) : (
                  <span>Send Reset Code</span>
                )}
              </Button>
            </div>
          </form>
        )}

        {/* STEP 2: Enter OTP & New Password Form */}
        {step === 'otp' && (
          <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
            {/* Back to change email button */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setErrorMessage('');
                  setInfoMessage('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C2BD9] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Change email address</span>
              </button>

              {/* Resend button / cooldown */}
              {resendCooldown > 0 ? (
                <span className="text-[11px] text-[#A1A1AA]">
                  Resend in <strong className="text-[#6C2BD9]">{resendCooldown}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C2BD9] hover:underline disabled:opacity-50"
                >
                  <RotateCcw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Resending...' : 'Resend Code'}</span>
                </button>
              )}
            </div>

            {/* 6 Digit OTP Inputs */}
            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-2 text-center">
                Enter 6-Digit Code
              </label>
              <div className="flex items-center justify-center gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => (otpInputRefs.current[idx] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="w-10 h-12 sm:w-11 sm:h-12 text-center font-mono text-lg font-bold text-[#18181B] bg-[#FAF9FD] border-2 border-[#E4E4E7] rounded-xl focus:border-[#6C2BD9] focus:bg-white focus:outline-none transition-all shadow-xs"
                    disabled={loading}
                  />
                ))}
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="block text-xs font-medium text-[#18181B] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-4 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-semibold text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B] transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <Button
                type="submit"
                size="md"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Reset Password</span>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
