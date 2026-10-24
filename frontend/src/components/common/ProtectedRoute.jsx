import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { HeartPulse } from 'lucide-react';

/**
 * Route guard to require authenticated session
 */
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F8FA] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-[#6C2BD9] text-white flex items-center justify-center shadow-lg animate-pulse mb-3">
          <HeartPulse className="w-7 h-7 stroke-[2.2]" />
        </div>
        <p className="text-xs font-semibold text-[#71717A]">
          Loading SmartCare session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

/**
 * Route guard for public-only pages (e.g., Login, Register).
 * Redirects logged in users to /dashboard.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
