import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  FilePlus2,
  Headset,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { NotificationBell } from '../components/NotificationBell';
import { RoleBadge } from '../components/Badges';
import { PORTALS, getPortalLoginPath } from '../utils/constants';
import { getInitials } from '../utils/formatters';

export const ADMIN_NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/incidents', label: 'All Incidents', icon: Ticket },
  { to: '/incidents/new', label: 'Create Incident', icon: FilePlus2 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: Settings },
];

export const ENGINEER_NAV_ITEMS = [
  { to: '/engineer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/incidents', label: 'Assigned Incidents', icon: Ticket },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: Settings },
];

export const EMPLOYEE_NAV_ITEMS = [
  { to: '/employee/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/incidents/new', label: 'Report Incident', icon: FilePlus2 },
  { to: '/incidents', label: 'My Incidents', icon: Ticket },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: Settings },
];

const PORTAL_META = {
  admin: {
    ...PORTALS.admin,
    icon: ShieldCheck,
    navItems: ADMIN_NAV_ITEMS,
    sectionLabel: 'Admin Workspace',
  },
  engineer: {
    ...PORTALS.engineer,
    icon: Wrench,
    navItems: ENGINEER_NAV_ITEMS,
    sectionLabel: 'Engineer Workspace',
  },
  employee: {
    ...PORTALS.employee,
    icon: Headset,
    navItems: EMPLOYEE_NAV_ITEMS,
    sectionLabel: 'Employee Workspace',
  },
};

const BasePortalLayout = ({ portalRole }) => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const effectiveRole = portalRole || String(user?.role || 'employee').toLowerCase();
  const meta = PORTAL_META[effectiveRole] || PORTAL_META.employee;
  const BrandIcon = meta.icon;

  const handleLogout = () => {
    const loginPath = getPortalLoginPath(user?.role || effectiveRole);
    logout();
    navigate(loginPath, { replace: true });
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${meta.accentBg}`}
          >
            <BrandIcon className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-bold tracking-tight text-slate-900">
              ResolveDesk
            </span>
            <p className={`text-[11px] font-semibold ${meta.accentText}`}>{meta.label}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {meta.sectionLabel}
        </p>
        {meta.navItems.map((item) => {
          const Icon = item.icon;
          const isNotif = item.to === '/notifications';
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/incidents' || item.to.endsWith('/dashboard')}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? meta.activeNav
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {item.label}
              </span>
              {isNotif && unreadCount > 0 && (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Current User Card */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${meta.accentBg}`}
          >
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F6F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex w-64 max-w-[80vw] flex-col z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 hidden sm:block">
              <p className="text-xs text-slate-500">
                {meta.label} · {meta.subtitle}
              </p>
              <p className="text-sm font-semibold text-slate-900 truncate">
                Welcome back, {user?.name?.split(' ')[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <RoleBadge role={user?.role} />
            <NotificationBell />
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm transition-colors ${meta.accentBg} ${meta.accentBgHover}`}
              title="Profile Settings"
            >
              {getInitials(user?.name)}
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export const AdminLayout = () => <BasePortalLayout portalRole="admin" />;
export const EngineerLayout = () => <BasePortalLayout portalRole="engineer" />;
export const EmployeeLayout = () => <BasePortalLayout portalRole="employee" />;
export const DashboardLayout = () => <BasePortalLayout />;
