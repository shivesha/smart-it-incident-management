import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Clock,
  FilePlus2,
  Filter,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import { extractErrorMessage } from '../utils/formatters';
import { IncidentTable } from '../components/IncidentTable';
import { Pagination } from '../components/Pagination';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AssignIncidentModal } from '../components/AssignIncidentModal';

export const IncidentsListPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [filters, setFilters] = useState({
    status: searchParams.get('status') || 'all',
    priority: searchParams.get('priority') || 'all',
    category: searchParams.get('category') || 'all',
    overdue: searchParams.get('overdue') === 'true',
    page: Number(searchParams.get('page')) || 1,
  });

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 10 });
  const [loading, setLoading] = useState(true);
  const [assignTarget, setAssignTarget] = useState(null);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 10,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.status !== 'all') params.status = filters.status;
      if (filters.priority !== 'all') params.priority = filters.priority;
      if (filters.category !== 'all') params.category = filters.category;
      if (filters.overdue) params.overdue = 'true';

      const res = await incidentService.getIncidents(params);
      setIncidents(res.data.incidents || []);
      setPagination(res.data.pagination || { total: 0, page: 1, pages: 1, limit: 10 });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters, toast]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  useEffect(() => {
    const next = {};
    if (debouncedSearch.trim()) next.search = debouncedSearch.trim();
    if (filters.status !== 'all') next.status = filters.status;
    if (filters.priority !== 'all') next.priority = filters.priority;
    if (filters.category !== 'all') next.category = filters.category;
    if (filters.overdue) next.overdue = 'true';
    if (filters.page > 1) next.page = String(filters.page);
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, filters, setSearchParams]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({ status: 'all', priority: 'all', category: 'all', overdue: false, page: 1 });
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.overdue;

  const pageTitle =
    user?.role === 'admin'
      ? 'All Incidents'
      : user?.role === 'engineer'
        ? 'Assigned Incidents'
        : 'My Incidents';

  const pageDesc =
    user?.role === 'admin'
      ? 'Search, filter, monitor SLA compliance, and assign IT incidents.'
      : user?.role === 'engineer'
        ? 'Incidents currently assigned to you for investigation and resolution.'
        : 'Track every incident you have submitted and review updates from IT Support.';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="mt-1 text-sm text-slate-500">{pageDesc}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchIncidents}
            className="btn-secondary"
            title="Refresh list"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          {(user?.role === 'employee' || user?.role === 'admin') && (
            <Link to="/incidents/new" className="btn-primary">
              <FilePlus2 className="h-4 w-4" />
              New Incident
            </Link>
          )}
        </div>
      </div>

      {/* Filters Card */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setFilters((prev) => ({ ...prev, page: 1 }));
              }}
              placeholder="Search by ID, title, description..."
              className="input-field pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="input-field"
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={filters.priority}
              onChange={(e) => updateFilter('priority', e.target.value)}
              className="input-field"
              aria-label="Filter by priority"
            >
              <option value="all">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex items-center justify-end">
            <button
              type="button"
              onClick={() => updateFilter('overdue', !filters.overdue)}
              className={`inline-flex h-[38px] w-full items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                filters.overdue
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title="Show only overdue incidents"
            >
              <Clock className="h-3.5 w-3.5" />
              <span className="md:hidden lg:inline">SLA</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>
              <strong className="text-slate-800">{pagination.total}</strong> incident(s) matching
              current criteria
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading incidents..." />
        ) : (
          <>
            <IncidentTable
              incidents={incidents}
              showReporter={user?.role !== 'employee'}
              showAssignAction={user?.role === 'admin'}
              onAssignClick={(inc) => setAssignTarget(inc)}
              emptyAction={
                user?.role !== 'engineer' && !hasActiveFilters ? (
                  <Link to="/incidents/new" className="btn-primary">
                    <FilePlus2 className="h-4 w-4" />
                    Report First Incident
                  </Link>
                ) : null
              }
            />
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
            />
          </>
        )}
      </div>

      <AssignIncidentModal
        isOpen={Boolean(assignTarget)}
        incident={assignTarget}
        onClose={() => setAssignTarget(null)}
        onAssigned={() => fetchIncidents()}
      />
    </div>
  );
};
