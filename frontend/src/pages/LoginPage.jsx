import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Headset,
  Loader2,
  LogOut,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PORTALS, PORTAL_ORDER, getPortalHomePath } from '../utils/constants';
import { extractErrorMessage } from '../utils/formatters';

const PORTAL_ICONS = {
  admin: ShieldCheck,
  engineer: Wrench,
  employee: Headset,
};

const DEMO_PASSWORD = 'ChangeMe@123';

export const LoginPage = ({ portalRole = null }) => {
  const { login, user: currentUser, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialTab = (() => {
    if (portalRole && PORTALS[portalRole]) return portalRole;
    const qp = String(searchParams.get('portal') || '').toLowerCase();
    if (PORTALS[qp]) return qp;
    return 'employee';
  })();

  const [selectedPortal, setSelectedPortal] = useState(initialTab);
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (portalRole && PORTALS[portalRole]) {
      setSelectedPortal(portalRole);
      setError('');
    }
  }, [portalRole]);

  const activePortal = PORTALS[selectedPortal] || PORTALS.employee;
  const ActiveIcon = PORTAL_ICONS[selectedPortal] || Headset;
  const isDedicatedRoute = Boolean(portalRole);
  const signedInAsDifferentRole =
    isAuthenticated && currentUser && currentUser.role !== selectedPortal;

  const handleSelectPortal = (role) => {
    setSelectedPortal(role);
    setError('');
  };

  const handleFillDemo = (role) => {
    const portal = PORTALS[role];
    if (!portal) return;
    if (!isDedicatedRoute) {
      setSelectedPortal(role);
    }
    setForm({ email: portal.demoEmail, password: DEMO_PASSWORD });
    setError('');
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const authenticatedUser = await login(
        {
          email: form.email.trim(),
          password: form.password,
        },
        selectedPortal
      );
      toast.success(`Signed in to ${activePortal.label} as ${authenticatedUser.name}`);
      navigate(getPortalHomePath(authenticatedUser.role), { replace: true });
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          `Unable to sign in to ${activePortal.label}. Check your credentials and portal selection.`
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F4F6F9]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 text-white relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #6366f1 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0ea5e9 0%, transparent 40%)',
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg ${activePortal.accentBg}`}>
            <ActiveIcon className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight">ResolveDesk</span>
            <p className="text-xs text-slate-400">{activePortal.label} · {activePortal.subtitle}</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Resolve technical incidents faster with structured workflows.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Dedicated, role-isolated portals ensure Administrators, IT Support Engineers, and
            Employees only access the tools and data meant for their role.
          </p>
          <div className="space-y-3 pt-2">
            {[
              {
                icon: ShieldCheck,
                text: 'Admin Portal: user provisioning, SLA monitoring, assignment & analytics',
              },
              {
                icon: Wrench,
                text: 'Engineer Portal: assigned ticket queue, notes & status resolution',
              },
              {
                icon: CheckCircle2,
                text: 'Employee Portal: report incidents, track updates & close/reopen tickets',
              },
              {
                icon: Zap,
                text: 'Strict JWT + RBAC isolation enforced on both frontend and Express API',
              },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm text-slate-200">
                <item.icon className="h-5 w-5 text-brand-400 shrink-0 mt-0.5" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          ResolveDesk Enterprise IT Service Desk
        </p>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <div className="flex lg:hidden items-center justify-center gap-2.5 mb-6">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${activePortal.accentBg}`}>
              <ActiveIcon className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xl font-bold text-slate-900">ResolveDesk</span>
              <p className="text-xs text-slate-500">{activePortal.label}</p>
            </div>
          </div>

          <div className="card p-7 sm:p-8">
            {/* Portal Tabs on /login OR Portal Badge on dedicated login route */}
            {!isDedicatedRoute ? (
              <div className="mb-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Select Portal
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PORTAL_ORDER.map((role) => {
                    const p = PORTALS[role];
                    const TabIcon = PORTAL_ICONS[role];
                    const isActive = selectedPortal === role;
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleSelectPortal(role)}
                        className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                          isActive
                            ? p.tabActive
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <TabIcon className="h-4 w-4" />
                        <span>{p.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mb-5 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${activePortal.accentSoft}`}
                >
                  <ActiveIcon className="h-3.5 w-3.5" />
                  {activePortal.label}
                </span>
                <Link
                  to="/login"
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  All Portals
                </Link>
              </div>
            )}

            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {activePortal.label} Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-500">{activePortal.description}</p>

            {signedInAsDifferentRole && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                <span>
                  Currently signed in as <strong>{currentUser.role}</strong> ({currentUser.email}).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-amber-900 hover:underline shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="email" className="label-text">
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder={activePortal.demoEmail}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="label-text">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="input-field pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`btn-primary w-full py-2.5 mt-2 ${activePortal.accentBg} ${activePortal.accentBgHover}`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Signing in...' : `Sign In to ${activePortal.label}`}
              </button>
            </form>

            {/* Quick links to dedicated portal login routes */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs">
              {PORTAL_ORDER.filter((r) => r !== selectedPortal).map((role) => (
                <Link
                  key={role}
                  to={PORTALS[role].loginPath}
                  className="font-medium text-slate-600 hover:text-slate-900 hover:underline"
                >
                  {PORTALS[role].label} →
                </Link>
              ))}
            </div>

            {selectedPortal === 'employee' && (
              <p className="mt-4 text-center text-sm text-slate-600">
                New employee?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-brand-600 hover:text-brand-700"
                >
                  Create an account
                </Link>
              </p>
            )}
          </div>

          {/* Dev Demo Credentials Helper */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white/90 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Demo Credentials (Dev Testing)
              </p>
              <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                {DEMO_PASSWORD}
              </span>
            </div>
            <div className="space-y-1.5">
              {PORTAL_ORDER.map((role) => {
                const p = PORTALS[role];
                const RowIcon = PORTAL_ICONS[role];
                const isTarget = selectedPortal === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleFillDemo(role)}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      isTarget
                        ? 'border-slate-300 bg-slate-50'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <RowIcon className={`h-3.5 w-3.5 shrink-0 ${p.accentText}`} />
                      <span className="font-semibold text-slate-800">{p.shortLabel}:</span>
                      <span className="font-mono text-[11px] text-slate-600 truncate">
                        {p.demoEmail}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-brand-600 shrink-0">
                      Fill
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
