import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  Wrench,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';
import { StatCard } from '../components/StatCard';
import { IncidentTable } from '../components/IncidentTable';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PriorityBadge } from '../components/Badges';
import { PriorityBarChart, StatusDistributionChart } from '../components/AnalyticsCharts';

export const EngineerDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getEngineerDashboard();
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) return <LoadingSpinner label="Loading engineer workbench..." />;

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const recent = data?.recentIncidents || [];
  const overdue = data?.overdueIncidents || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Engineer Workbench
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Investigate assigned incidents, log progress updates, and document resolutions.
          </p>
        </div>
        <Link to="/incidents" className="btn-primary self-start sm:self-auto">
          <Wrench className="h-4 w-4" />
          Open My Queue
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Assigned"
          value={summary.totalIncidents ?? 0}
          subtitle={`${summary.criticalIncidents ?? 0} critical priority`}
          icon={Wrench}
          tone="indigo"
          onClick={() => navigate('/incidents')}
        />
        <StatCard
          title="Pending Action"
          value={summary.pendingIncidents ?? 0}
          subtitle={`${summary.reopenedIncidents ?? 0} reopened tickets`}
          icon={Inbox}
          tone="blue"
          onClick={() => navigate('/incidents?status=Assigned')}
        />
        <StatCard
          title="In Progress"
          value={summary.inProgressIncidents ?? 0}
          subtitle={`${summary.overdueIncidents ?? 0} past SLA target`}
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/incidents?status=In%20Progress')}
        />
        <StatCard
          title="Resolved & Closed"
          value={summary.resolvedOrClosed ?? 0}
          subtitle={`Avg resolution: ${summary.avgResolutionHours || 0}h`}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/incidents?status=Resolved')}
        />
      </div>

      {/* Overdue Alert */}
      {overdue.length > 0 && (
        <div className="card border-rose-200 bg-rose-50/50 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-rose-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              Overdue Assigned Incidents ({overdue.length})
            </h2>
            <Link
              to="/incidents?overdue=true"
              className="text-xs font-semibold text-rose-700 hover:underline"
            >
              View all overdue
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {overdue.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white px-4 py-3 hover:border-rose-300 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-700">
                      {inc.incidentId}
                    </span>
                    <PriorityBadge priority={inc.priority} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-900 truncate">{inc.title}</p>
                  <p className="text-[11px] text-rose-600">Due: {formatDateTime(inc.dueDate)}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">My Incidents by Status</h2>
          <StatusDistributionChart data={charts.byStatus || []} />
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">My Incidents by Priority</h2>
          <PriorityBarChart data={charts.byPriority || []} />
        </div>
      </div>

      {/* Recent Assigned Incidents */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recently Assigned to You</h2>
            <p className="text-xs text-slate-500">Click any ticket to investigate or resolve</p>
          </div>
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <IncidentTable
          incidents={recent}
          showReporter
          emptyTitle="No assigned incidents right now"
          emptyDescription="When an administrator assigns a ticket to you, it will appear here automatically."
        />
      </div>
    </div>
  );
};
