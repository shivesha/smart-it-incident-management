import React, { useEffect, useRef, useState } from 'react';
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
import { formatRelativeTime } from '../utils/formatters';

const TYPE_ICON = {
  incident_created: { Icon: AlertCircle, cls: 'bg-blue-50 text-blue-600' },
  incident_assigned: { Icon: UserCheck, cls: 'bg-indigo-50 text-indigo-600' },
  status_updated: { Icon: CheckCircle2, cls: 'bg-amber-50 text-amber-600' },
  comment_added: { Icon: MessageSquare, cls: 'bg-violet-50 text-violet-600' },
  incident_resolved: { Icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
  incident_reopened: { Icon: RotateCcw, cls: 'bg-rose-50 text-rose-600' },
  incident_closed: { Icon: CheckCircle2, cls: 'bg-slate-100 text-slate-600' },
};

export const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }
    setOpen(false);
    if (item.incident) {
      navigate(`/incidents/${item.incident}`);
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-popover z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-medium text-slate-500">No notifications yet</p>
              </div>
            ) : (
              notifications.map((item) => {
                const meta = TYPE_ICON[item.type] || TYPE_ICON.status_updated;
                const { Icon } = meta;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                      !item.isRead ? 'bg-brand-50/40' : 'bg-white'
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.cls}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs leading-relaxed ${!item.isRead ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                        {item.message}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                        {item.incidentCode && (
                          <span className="font-mono text-slate-500">{item.incidentCode}</span>
                        )}
                        <span>{formatRelativeTime(item.createdAt)}</span>
                      </div>
                    </div>
                    {!item.isRead && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-center">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
