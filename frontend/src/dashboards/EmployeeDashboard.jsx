import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  Inbox,
  Ticket,
} from 'lucide-react';
import { analyticsService } from '../services/analyticsService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';
import { StatCard } from '../components/StatCard';
import { IncidentTable } from '../components/IncidentTable';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getDashboard();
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

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const summary = data?.summary || {};
  const recent = data?.recentIncidents || [];
  const awaitingClosure = recent.filter((i) => i.status === 'Resolved');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Employee Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Report technical problems, track progress, and verify resolutions from IT Support.
          </p>
        </div>
        <Link to="/incidents/new" className="btn-primary self-start sm:self-auto">
          <FilePlus2 className="h-4 w-4" />
          Report New Incident
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Submitted"
          value={summary.totalIncidents ?? 0}
          subtitle="All incidents reported by you"
          icon={Ticket}
          tone="indigo"
          onClick={() => navigate('/incidents')}
        />
        <StatCard
          title="Open / Pending"
          value={summary.pendingIncidents ?? 0}
          subtitle={`${summary.openIncidents ?? 0} awaiting assignment`}
          icon={Inbox}
          tone="blue"
          onClick={() => navigate('/incidents?status=Open')}
        />
        <StatCard
          title="In Progress"
          value={summary.inProgressIncidents ?? 0}
          subtitle="Currently under investigation"
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/incidents?status=In%20Progress')}
        />
        <StatCard
          title="Resolved & Closed"
          value={summary.resolvedOrClosed ?? 0}
          subtitle={`${summary.resolvedIncidents ?? 0} waiting for your review`}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/incidents?status=Resolved')}
        />
      </div>

      {/* Action needed banner if any incident awaits employee confirmation */}
      {awaitingClosure.length > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                {awaitingClosure.length} resolved incident(s) ready for your confirmation
              </p>
              <p className="text-xs text-emerald-800/80">
                Review the engineer&apos;s resolution notes and close the ticket or reopen if the
                issue continues.
              </p>
            </div>
          </div>
          <Link
            to="/incidents?status=Resolved"
            className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs shrink-0"
          >
            Review Resolved
          </Link>
        </div>
      )}

      {/* Recent Incidents Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">My Recent Incidents</h2>
            <p className="text-xs text-slate-500">Latest updates on your submitted tickets</p>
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
          emptyTitle="No incidents submitted yet"
          emptyDescription="Need IT help? Submit your first incident and our support team will jump right on it."
          emptyAction={
            <Link to="/incidents/new" className="btn-primary">
              <FilePlus2 className="h-4 w-4" />
              Create New Incident
            </Link>
          }
        />
      </div>
    </div>
  );
};
