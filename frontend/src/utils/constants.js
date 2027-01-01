export const CATEGORIES = [
  'Hardware Issues',
  'Software Issues',
  'Network Problems',
  'Account and Login Issues',
  'Database Issues',
  'Email Problems',
  'Security Issues',
  'Other Technical Issues',
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Reopened',
];

export const ROLES = [
  { value: 'employee', label: 'Employee' },
  { value: 'engineer', label: 'IT Support Engineer' },
  { value: 'admin', label: 'Administrator' },
];

export const PORTALS = {
  admin: {
    role: 'admin',
    label: 'Admin Portal',
    shortLabel: 'Admin',
    subtitle: 'IT Service Administration',
    description: 'Manage users, assign tickets, monitor SLAs, and view organization analytics.',
    loginPath: '/admin/login',
    homePath: '/admin/dashboard',
    demoEmail: 'admin@resolvedesk.local',
    demoName: 'Priya Nair',
    accentBg: 'bg-violet-600',
    accentBgHover: 'hover:bg-violet-700',
    accentText: 'text-violet-700',
    accentSoft: 'bg-violet-50 border-violet-200 text-violet-700',
    activeNav: 'bg-violet-50 text-violet-700',
    tabActive: 'border-violet-600 bg-violet-50 text-violet-700',
  },
  engineer: {
    role: 'engineer',
    label: 'Engineer Portal',
    shortLabel: 'Engineer',
    subtitle: 'IT Support Workbench',
    description: 'Work on assigned incident queues, update statuses, and document resolutions.',
    loginPath: '/engineer/login',
    homePath: '/engineer/dashboard',
    demoEmail: 'arjun.engineer@resolvedesk.local',
    demoName: 'Arjun Mehta',
    accentBg: 'bg-indigo-600',
    accentBgHover: 'hover:bg-indigo-700',
    accentText: 'text-indigo-700',
    accentSoft: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    activeNav: 'bg-indigo-50 text-indigo-700',
    tabActive: 'border-indigo-600 bg-indigo-50 text-indigo-700',
  },
  employee: {
    role: 'employee',
    label: 'Employee Portal',
    shortLabel: 'Employee',
    subtitle: 'Self-Service Desk',
    description: 'Report IT issues, track your tickets, comment, and confirm resolutions.',
    loginPath: '/employee/login',
    homePath: '/employee/dashboard',
    demoEmail: 'ananya.employee@resolvedesk.local',
    demoName: 'Ananya Sharma',
    accentBg: 'bg-brand-600',
    accentBgHover: 'hover:bg-brand-700',
    accentText: 'text-brand-700',
    accentSoft: 'bg-brand-50 border-brand-200 text-brand-700',
    activeNav: 'bg-brand-50 text-brand-700',
    tabActive: 'border-brand-600 bg-brand-50 text-brand-700',
  },
};

export const PORTAL_ORDER = ['admin', 'engineer', 'employee'];

export const getPortalHomePath = (role) => {
  const normalized = String(role || '').toLowerCase();
  return PORTALS[normalized]?.homePath || '/employee/dashboard';
};

export const getPortalLoginPath = (role) => {
  const normalized = String(role || '').toLowerCase();
  return PORTALS[normalized]?.loginPath || '/login';
};

export const getPortalLoginFromPath = (pathname = '') => {
  if (pathname.startsWith('/admin')) return '/admin/login';
  if (pathname.startsWith('/engineer')) return '/engineer/login';
  if (pathname.startsWith('/employee')) return '/employee/login';
  return '/login';
};

export const ROLE_LABELS = {
  employee: 'Employee',
  engineer: 'IT Support Engineer',
  admin: 'Administrator',
};

export const ROLE_STYLES = {
  admin: 'bg-violet-50 text-violet-700 border-violet-200',
  engineer: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  employee: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const STATUS_STYLES = {
  Open: 'bg-blue-50 text-blue-700 border-blue-200',
  Assigned: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  Reopened: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const STATUS_DOT_COLORS = {
  Open: 'bg-blue-500',
  Assigned: 'bg-indigo-500',
  'In Progress': 'bg-amber-500',
  Resolved: 'bg-emerald-500',
  Closed: 'bg-slate-400',
  Reopened: 'bg-rose-500',
};

export const STATUS_CHART_COLORS = {
  Open: '#3b82f6',
  Assigned: '#6366f1',
  'In Progress': '#f59e0b',
  Resolved: '#10b981',
  Closed: '#64748b',
  Reopened: '#f43f5e',
};

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const PRIORITY_CHART_COLORS = {
  Low: '#94a3b8',
  Medium: '#0ea5e9',
  High: '#f97316',
  Critical: '#ef4444',
};

export const SLA_LABEL = {
  Critical: '4h SLA',
  High: '8h SLA',
  Medium: '24h SLA',
  Low: '72h SLA',
};

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const SOCKET_BASE_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const getFileUrl = (url) => {
  if (!url) return '#';
  if (url.startsWith('http')) return url;
  return `${SOCKET_BASE_URL}${url}`;
};
