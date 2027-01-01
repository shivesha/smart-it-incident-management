import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';
import {
  PORTALS,
  getPortalHomePath,
  getPortalLoginFromPath,
  getPortalLoginPath,
} from '../utils/constants';

export const getRoleHomePath = getPortalHomePath;
export const getRoleLoginPath = getPortalLoginPath;

export const RoleGuard = ({ children, allowedRoles, redirectTo }) => {
  const { isAuthenticated, loading, user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return <LoadingSpinner fullScreen label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    const loginPath = redirectTo || getPortalLoginFromPath(location.pathname);
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  const normalizedAllowed = allowedRoles?.map((r) => String(r).toLowerCase());
  const currentRole = String(user?.role || '').toLowerCase();

  if (normalizedAllowed && !normalizedAllowed.includes(currentRole)) {
    const currentPortal = PORTALS[currentRole] || PORTALS.employee;
    const allowedLabels = normalizedAllowed
      .map((r) => PORTALS[r]?.label || r)
      .join(' or ');

    const handleSwitchPortal = () => {
      const targetLogin = getPortalLoginFromPath(location.pathname);
      logout();
      navigate(targetLogin, { replace: true });
    };

    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-12">
        <div className="card max-w-md w-full p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 border border-rose-200">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            You are signed in as <span className="font-semibold text-slate-900">{user?.name}</span>{' '}
            (<span className="font-mono text-xs uppercase text-slate-700">{currentRole}</span>).
            This section requires the <span className="font-semibold text-slate-900">{allowedLabels}</span>.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={() => navigate(currentPortal.homePath, { replace: true })}
              className="btn-primary justify-center"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {currentPortal.shortLabel} Portal
            </button>
            <button
              type="button"
              onClick={handleSwitchPortal}
              className="btn-secondary justify-center"
            >
              <LogOut className="h-4 w-4" />
              Switch Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export const ProtectedRoute = RoleGuard;
