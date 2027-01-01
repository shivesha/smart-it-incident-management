import React from 'react';
import {
  PRIORITY_STYLES,
  ROLE_LABELS,
  ROLE_STYLES,
  STATUS_DOT_COLORS,
  STATUS_STYLES,
} from '../utils/constants';
import { AlertTriangle, Clock } from 'lucide-react';

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-600 border-slate-200';
  const dot = STATUS_DOT_COLORS[status] || 'bg-slate-400';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const style = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-600 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}
    >
      {priority === 'Critical' && <AlertTriangle className="h-3 w-3" />}
      {priority}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const style = ROLE_STYLES[role] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}
    >
      {ROLE_LABELS[role] || role}
    </span>
  );
};

export const OverdueBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 whitespace-nowrap">
    <Clock className="h-3 w-3" />
    Overdue
  </span>
);
