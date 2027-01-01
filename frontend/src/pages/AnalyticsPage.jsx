import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, TrendingUp } from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDateTime } from '../utils/formatters';
import { StatCard } from '../components/StatCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import {
  CategoryBarChart,
  EngineerWorkloadChart,
  MonthlyTrendsChart,
  PriorityBarChart,
  StatusDistributionChart,
} from '../components/AnalyticsCharts';

export const AnalyticsPage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getAdminDashboard();
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingSpinner label="Computing live analytics..." />;

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const overdue = data?.overdueIncidents || [];
  const resolutionRate = summary.totalIncidents
    ? Math.round(((summary.resolvedOrClosed || 0) / summary.totalIncidents) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Analytics & SLA Reporting
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time MongoDB aggregations across priorities, categories, trends, and engineers.
          </p>
        </div>
        <button type="button" onClick={loadAnalytics} className="btn-secondary self-start sm:self-auto">
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Resolution Rate"
          value={`${resolutionRate}%`}
          subtitle={`${summary.resolvedOrClosed ?? 0} of ${summary.totalIncidents ?? 0} resolved`}
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          title="Avg Resolution Time"
          value={`${summary.avgResolutionHours || 0}h`}
          subtitle="Time from creation to resolved"
          icon={Clock}
          tone="indigo"
        />
        <StatCard
          title="Overdue SLA"
          value={summary.overdueIncidents ?? 0}
          subtitle="Active tickets past target"
          icon={AlertTriangle}
          tone="rose"
        />
        <StatCard
          title="Active Backlog"
          value={
            (summary.openIncidents || 0) +
            (summary.assignedIncidents || 0) +
            (summary.inProgressIncidents || 0) +
            (summary.reopenedIncidents || 0)
          }
          subtitle={`${summary.reopenedIncidents ?? 0} reopened tickets`}
          icon={CheckCircle2}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Monthly Incident Trends</h2>
          <MonthlyTrendsChart data={charts.monthlyTrends || []} />
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Engineer Workload Distribution</h2>
          <EngineerWorkloadChart data={charts.engineerWorkload || []} />
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Incidents by Priority</h2>
          <PriorityBarChart data={charts.byPriority || []} />
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Incidents by Status</h2>
          <StatusDistributionChart data={charts.byStatus || []} />
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Incidents by Category</h2>
        <CategoryBarChart data={charts.byCategory || []} />
      </div>

      {/* Engineer Workload Summary Table */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Engineer Workload Summary</h2>
          <p className="text-xs text-slate-500">Current ticket allocation across IT Support</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Engineer</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Assigned / Reopened</th>
                <th className="px-4 py-3">In Progress</th>
                <th className="px-4 py-3">Resolved / Closed</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(charts.engineerWorkload || []).map((eng) => (
                <tr key={eng.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-medium text-slate-900">{eng.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{eng.department}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-indigo-700">{eng.assigned}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-amber-700">{eng.inProgress}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-emerald-700">{eng.resolved}</td>
                  <td className="px-5 py-3 text-right text-xs font-bold text-slate-900">{eng.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overdue List */}
      {overdue.length > 0 && (
        <div className="card overflow-hidden border-rose-200">
          <div className="border-b border-rose-100 bg-rose-50/60 px-5 py-4">
            <h2 className="flex items-center gap-2 text-base font-semibold text-rose-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              Overdue SLA Incidents
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {overdue.map((inc) => (
              <div
                key={inc._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/incidents/${inc._id}`}
                      className="font-mono text-xs font-bold text-brand-700 hover:underline"
                    >
                      {inc.incidentId}
                    </Link>
                    <PriorityBadge priority={inc.priority} />
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900 truncate">{inc.title}</p>
                </div>
                <div className="text-left sm:text-right text-xs shrink-0">
                  <p className="font-semibold text-rose-600">Due {formatDateTime(inc.dueDate)}</p>
                  <p className="text-slate-500">
                    {inc.assignedEngineer?.name || 'Unassigned'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
