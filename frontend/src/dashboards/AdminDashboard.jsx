import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Inbox,
  ShieldAlert,
  Ticket,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';
import { StatCard } from '../components/StatCard';
import { IncidentTable } from '../components/IncidentTable';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AssignIncidentModal } from '../components/AssignIncidentModal';
import {
  CategoryBarChart,
  EngineerWorkloadChart,
  MonthlyTrendsChart,
  PriorityBarChart,
  StatusDistributionChart,
} from '../components/AnalyticsCharts';

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [assignTarget, setAssignTarget] = useState(null);

  const fetchData = useCallback(async () => {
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
    fetchData();
  }, [fetchData]);

  if (loading) return <LoadingSpinner label="Loading administrator dashboard..." />;

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const recent = data?.recentIncidents || [];
  const overdue = data?.overdueIncidents || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Administrator Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor incident volume, SLA health, engineer workload, and resolution performance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/admin/users" className="btn-secondary">
            <Users className="h-4 w-4" />
            Manage Users
          </Link>
          <Link to="/incidents" className="btn-primary">
            <Ticket className="h-4 w-4" />
            Manage Incidents
          </Link>
        </div>
      </div>

      {/* 8 Required Admin KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Incidents"
          value={summary.totalIncidents ?? 0}
          subtitle={`Avg resolution: ${summary.avgResolutionHours || 0}h`}
          icon={Ticket}
          tone="indigo"
          onClick={() => navigate('/incidents')}
        />
        <StatCard
          title="New / Open"
          value={summary.openIncidents ?? 0}
          subtitle="Awaiting engineer assignment"
          icon={Inbox}
          tone="blue"
          onClick={() => navigate('/incidents?status=Open')}
        />
        <StatCard
          title="Assigned"
          value={summary.assignedIncidents ?? 0}
          subtitle="Queued with engineers"
          icon={UserCheck}
          tone="violet"
          onClick={() => navigate('/incidents?status=Assigned')}
        />
        <StatCard
          title="In Progress"
          value={summary.inProgressIncidents ?? 0}
          subtitle={`${summary.overdueIncidents ?? 0} overdue SLA`}
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/incidents?status=In%20Progress')}
        />
        <StatCard
          title="Resolved"
          value={summary.resolvedIncidents ?? 0}
          subtitle={`${summary.closedIncidents ?? 0} closed tickets`}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/incidents?status=Resolved')}
        />
        <StatCard
          title="Critical Incidents"
          value={summary.criticalIncidents ?? 0}
          subtitle="4-hour SLA response target"
          icon={Flame}
          tone="rose"
          onClick={() => navigate('/incidents?priority=Critical')}
        />
        <StatCard
          title="Total Employees"
          value={summary.totalEmployees ?? 0}
          subtitle="Registered portal users"
          icon={Users}
          tone="slate"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="IT Engineers"
          value={summary.totalEngineers ?? 0}
          subtitle="Active support specialists"
          icon={Wrench}
          tone="orange"
          onClick={() => navigate('/admin/users')}
        />
      </div>

      {/* Overdue Warning Bar */}
      {overdue.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
            <p className="text-sm font-medium text-rose-900">
              <strong className="font-bold">{summary.overdueIncidents} overdue incident(s)</strong>{' '}
              have exceeded their priority SLA target and need immediate attention.
            </p>
          </div>
          <Link
            to="/incidents?overdue=true"
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800 whitespace-nowrap"
          >
            Inspect Overdue
            <AlertTriangle className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Incident Trends</h2>
              <p className="text-xs text-slate-500">Created vs resolved incidents (last 6 months)</p>
            </div>
          </div>
          <MonthlyTrendsChart data={charts.monthlyTrends || []} />
        </div>
        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Incidents by Status</h2>
            <p className="text-xs text-slate-500">Current lifecycle distribution</p>
          </div>
          <StatusDistributionChart data={charts.byStatus || []} />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Incidents by Priority</h2>
            <p className="text-xs text-slate-500">Severity breakdown across tickets</p>
          </div>
          <PriorityBarChart data={charts.byPriority || []} />
        </div>
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Engineer Workload</h2>
            <p className="text-xs text-slate-500">Active vs completed tickets per support engineer</p>
          </div>
          <EngineerWorkloadChart data={charts.engineerWorkload || []} />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Incidents by Category</h2>
            <p className="text-xs text-slate-500">Most frequent technical issue categories</p>
          </div>
          <Link
            to="/admin/analytics"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Full analytics →
          </Link>
        </div>
        <CategoryBarChart data={charts.byCategory || []} />
      </div>

      {/* Recent Incidents with Assign Action */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Incidents</h2>
            <p className="text-xs text-slate-500">Quickly review and assign newly submitted tickets</p>
          </div>
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            View all incidents
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <IncidentTable
          incidents={recent}
          showReporter
          showAssignAction
          onAssignClick={(inc) => setAssignTarget(inc)}
        />
      </div>

      <AssignIncidentModal
        isOpen={Boolean(assignTarget)}
        incident={assignTarget}
        onClose={() => setAssignTarget(null)}
        onAssigned={() => fetchData()}
      />
    </div>
  );
};
