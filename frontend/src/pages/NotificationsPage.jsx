import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  MessageSquare,
  RotateCcw,
  UserCheck,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';
import { EmptyState } from '../components/EmptyState';

const TYPE_META = {
  incident_created: { Icon: AlertCircle, cls: 'bg-blue-50 text-blue-600', label: 'New Incident' },
  incident_assigned: { Icon: UserCheck, cls: 'bg-indigo-50 text-indigo-600', label: 'Assignment' },
  status_updated: { Icon: CheckCircle2, cls: 'bg-amber-50 text-amber-600', label: 'Status Update' },
  comment_added: { Icon: MessageSquare, cls: 'bg-violet-50 text-violet-600', label: 'Comment' },
  incident_resolved: { Icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600', label: 'Resolved' },
  incident_reopened: { Icon: RotateCcw, cls: 'bg-rose-50 text-rose-600', label: 'Reopened' },
  incident_closed: { Icon: CheckCircle2, cls: 'bg-slate-100 text-slate-600', label: 'Closed' },
};

export const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const handleOpen = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    if (item.incident) {
      navigate(`/incidents/${item.incident}`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification(s).`
              : 'You are all caught up on incident activity.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead} className="btn-secondary self-start sm:self-auto">
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="Updates about incident creation, assignments, comments, and resolutions will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((item) => {
              const meta = TYPE_META[item.type] || TYPE_META.status_updated;
              const { Icon } = meta;
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleOpen(item)}
                  className={`flex w-full items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                    !item.isRead ? 'bg-brand-50/35' : 'bg-white'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600">{meta.label}</span>
                      {item.incidentCode && (
                        <span className="font-mono text-xs font-semibold text-brand-600">
                          {item.incidentCode}
                        </span>
                      )}
                      {!item.isRead && (
                        <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1 text-sm leading-relaxed ${
                        !item.isRead ? 'font-semibold text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {item.message}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatRelativeTime(item.createdAt)} • {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
