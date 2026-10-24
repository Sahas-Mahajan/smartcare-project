import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HeartPulse,
  Mail,
  Lock,
  User,
  ShieldCheck,
  Smartphone,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sendRegistrationOtp, verifyOtpAndRegister, resendRegistrationOtp } = useAuth();

  // Step: 'form' | 'otp'
  const [step, setStep] = useState('form');

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Caregiver');

  // OTP State (6 digits)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpInputRefs = useRef([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [successInfo, setSuccessInfo] = useState(location.state?.successMessage || '');

  // Cooldown timer for resending OTP
  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Submit Details & Request 6-digit OTP
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessInfo('');

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      const res = await sendRegistrationOtp({
        name: fullName,
        email,
        password,
        role,
      });

      setStep('otp');
      setResendCooldown(60);
      setSuccessInfo(
        res.message || `A 6-digit verification code has been sent to ${email}`
      );
      // Focus first OTP input on transition
      setTimeout(() => {
        if (otpInputRefs.current[0]) {
          otpInputRefs.current[0].focus();
        }
      }, 100);
    } catch (err) {
      setErrorMessage(
        err.message || 'Failed to send verification code. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit input
  const handleOtpChange = (index, value) => {
    // Handle paste event of 6 digits
    if (value.length > 1) {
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

    // Auto-advance to next input
    if (digit && index < 5 && otpInputRefs.current[index + 1]) {
      otpInputRefs.current[index + 1].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1].focus();
    }
  };

  // Step 2: Verify 6-digit OTP & Complete Registration
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const fullOtp = otpDigits.join('');

    if (fullOtp.length !== 6) {
      setErrorMessage('Please enter the full 6-digit verification code.');
      return;
    }

    setLoading(true);

    try {
      await verifyOtpAndRegister({
        name: fullName,
        email,
        password,
        role,
        otp: fullOtp,
      });

      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: email,
          successMessage: 'Account verified and registered successfully! Please sign in to access your dashboard.',
        },
      });
    } catch (err) {
      setErrorMessage(
        err.message || 'Invalid verification code. Please check and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler
  const handleResendCode = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setErrorMessage('');
    setSuccessInfo('');

    try {
      const res = await resendRegistrationOtp({
        email,
        name: fullName,
      });
      setResendCooldown(60);
      setSuccessInfo(res.message || `New 6-digit verification code sent to ${email}`);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to resend code. Please try again.');
    } finally {
      setResending(false);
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
                  {step === 'otp' ? (
                    <KeyRound className="w-14 h-14 stroke-[1.8] animate-bounce" />
                  ) : (
                    <HeartPulse className="w-14 h-14 stroke-[1.8] animate-pulse" />
                  )}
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

          <div className="text-center md:text-left">
            <p className="text-xs font-semibold text-[#6C2BD9] tracking-wide uppercase">
              {step === 'otp' ? 'Secure Email Verification' : 'Better Monitoring, Safer Living.'}
            </p>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          {step === 'form' ? (
            /* STEP 1: Registration Form */
            <>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-[#18181B] tracking-tight">
                  Create Account
                </h2>
                <p className="text-xs sm:text-sm text-[#71717A] mt-1">
                  Join SmartCare for real-time health and fall protection
                </p>
              </div>

              {successInfo && (
                <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>{successInfo}</span>
                </div>
              )}

              {errorMessage && (
                <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleRequestOtp} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#18181B] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#18181B] mb-1">
                    Email Address (Gmail)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#18181B] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#18181B] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="w-full pl-10 pr-4 py-2 bg-white border border-[#E4E4E7] rounded-lg text-xs sm:text-sm text-[#18181B] placeholder-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9] focus:border-transparent transition-all"
                      disabled={loading}
                    />
                  </div>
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
                        <span>Sending Verification Code...</span>
                      </>
                    ) : (
                      'Continue to Email Verification'
                    )}
                  </Button>
                </div>
              </form>

              <div className="mt-6 text-center text-xs text-[#71717A]">
                <span>Already have an account? </span>
                <Link
                  to="/login"
                  className="font-semibold text-[#6C2BD9] hover:underline"
                >
                  Login
                </Link>
              </div>
            </>
          ) : (
            /* STEP 2: 6-Digit Email Verification Code Input */
            <>
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setErrorMessage('');
                  setSuccessInfo('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] hover:text-[#6C2BD9] mb-4 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Registration</span>
              </button>

              <div className="mb-6">
                <h2 className="text-2xl font-bold text-[#18181B] tracking-tight">
                  Verify Your Email
                </h2>
                <p className="text-xs sm:text-sm text-[#71717A] mt-1 leading-relaxed">
                  We sent a 6-digit verification code to <strong className="text-[#18181B]">{email}</strong>. Please enter the code below to activate your account.
                </p>
              </div>

              {successInfo && (
                <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>{successInfo}</span>
                </div>
              )}

              {errorMessage && (
                <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold text-[#18181B] mb-3 text-center uppercase tracking-wider">
                    Enter 6-Digit Verification Code
                  </label>
                  
                  {/* 6-Digit Input Grid */}
                  <div className="flex items-center justify-center gap-2 sm:gap-2.5">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (otpInputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold font-mono bg-white border-2 border-[#E4E4E7] focus:border-[#6C2BD9] focus:ring-2 focus:ring-[#6C2BD9]/20 rounded-xl text-[#18181B] focus:outline-none transition-all shadow-sm"
                        disabled={loading}
                      />
                    ))}
                  </div>
                  
                  <p className="text-[11px] text-[#A1A1AA] text-center mt-3">
                    Code expires in 10 minutes. Check your spam folder if not received.
                  </p>
                </div>

                <div className="space-y-3">
                  <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    disabled={loading || otpDigits.join('').length !== 6}
                    className="flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying & Creating Account...</span>
                      </>
                    ) : (
                      'Verify & Create Account'
                    )}
                  </Button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || resending}
                      onClick={handleResendCode}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C2BD9] hover:underline disabled:text-[#A1A1AA] disabled:no-underline cursor-pointer"
                    >
                      <RotateCcw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                      {resending
                        ? 'Sending Code...'
                        : resendCooldown > 0
                        ? `Resend Code in ${resendCooldown}s`
                        : 'Resend Verification Code'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
