import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, UserPlus } from 'lucide-react';
import { OverdueBadge, PriorityBadge, StatusBadge } from './Badges';
import { EmptyState } from './EmptyState';
import { formatDate } from '../utils/formatters';

export const IncidentTable = ({
  incidents = [],
  showReporter = false,
  showAssignAction = false,
  onAssignClick,
  emptyTitle = 'No incidents found',
  emptyDescription = 'Try adjusting your filters or create a new incident to get started.',
  emptyAction,
}) => {
  if (!incidents.length) {
    return (
      <div className="p-6">
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="px-5 py-3">Incident</th>
            <th className="px-4 py-3">Category</th>
            {showReporter && <th className="px-4 py-3">Reporter</th>}
            <th className="px-4 py-3">Priority</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Assigned Engineer</th>
            <th className="px-4 py-3">Created</th>
            <th className="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {incidents.map((inc) => (
            <tr
              key={inc._id}
              className="hover:bg-slate-50/70 transition-colors group"
            >
              <td className="px-5 py-3.5 max-w-[300px]">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/incidents/${inc._id}`}
                    className="font-mono text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    {inc.incidentId}
                  </Link>
                  {inc.isOverdue && <OverdueBadge />}
                </div>
                <Link
                  to={`/incidents/${inc._id}`}
                  className="mt-0.5 block font-medium text-slate-900 truncate group-hover:text-brand-700 transition-colors"
                >
                  {inc.title}
                </Link>
              </td>
              <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                {inc.category}
              </td>
              {showReporter && (
                <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                  <p className="font-medium text-slate-800">{inc.createdBy?.name || '—'}</p>
                  <p className="text-[11px] text-slate-400">{inc.createdBy?.department || ''}</p>
                </td>
              )}
              <td className="px-4 py-3.5 whitespace-nowrap">
                <PriorityBadge priority={inc.priority} />
              </td>
              <td className="px-4 py-3.5 whitespace-nowrap">
                <StatusBadge status={inc.status} />
              </td>
              <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                {inc.assignedEngineer ? (
                  <div>
                    <p className="font-medium text-slate-800">{inc.assignedEngineer.name}</p>
                    <p className="text-[11px] text-slate-400">{inc.assignedEngineer.department}</p>
                  </div>
                ) : (
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                    Unassigned
                  </span>
                )}
              </td>
              <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                {formatDate(inc.createdAt)}
              </td>
              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-2">
                  {showAssignAction && inc.status !== 'Closed' && (
                    <button
                      type="button"
                      onClick={() => onAssignClick?.(inc)}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 transition-colors"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {inc.assignedEngineer ? 'Reassign' : 'Assign'}
                    </button>
                  )}
                  <Link
                    to={`/incidents/${inc._id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    View
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
