import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { incidentService } from '../services/incidentService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getFileUrl } from '../utils/constants';
import {
  extractErrorMessage,
  formatDateTime,
  formatFileSize,
  formatRelativeTime,
  getInitials,
} from '../utils/formatters';
import { OverdueBadge, PriorityBadge, RoleBadge, StatusBadge } from '../components/Badges';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { AssignIncidentModal } from '../components/AssignIncidentModal';

export const IncidentDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment state
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  // Modals
  const [assignOpen, setAssignOpen] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await incidentService.getIncidentById(id);
      setIncident(res.data.incident);
      setComments(res.data.comments || []);
      setHistory(res.data.history || []);
      setResolutionNotes(res.data.incident.resolutionNotes || '');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load incident details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const handleStatusChange = async (nextStatus, extra = {}) => {
    setUpdatingStatus(true);
    try {
      const res = await incidentService.updateStatus(incident._id, {
        status: nextStatus,
        ...extra,
      });
      toast.success(res.message || `Status updated to ${nextStatus}.`);
      setResolveModalOpen(false);
      setReopenModalOpen(false);
      setReopenReason('');
      await loadIncident();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await incidentService.addComment(incident._id, {
        text: commentText.trim(),
        isInternal: user?.role === 'employee' ? false : isInternal,
      });
      setComments((prev) => [...prev, res.data.comment]);
      setCommentText('');
      setIsInternal(false);
      toast.success('Comment posted.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading incident details..." />;

  if (error || !incident) {
    return (
      <div className="max-w-xl mx-auto mt-12 card p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Unable to load incident</h2>
        <p className="mt-1 text-sm text-slate-500">{error || 'Incident not found.'}</p>
        <button type="button" onClick={() => navigate('/incidents')} className="btn-primary mt-5">
          Back to Incidents
        </button>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';
  const isEngineer = user?.role === 'engineer';
  const isEmployee = user?.role === 'employee';

  const canStartProgress =
    (isEngineer || isAdmin) &&
    ['Assigned', 'Reopened', ...(isAdmin ? ['Open'] : [])].includes(incident.status);

  const canResolve =
    (isEngineer || isAdmin) &&
    ['Assigned', 'In Progress', 'Reopened'].includes(incident.status);

  const canClose =
    (isEmployee || isAdmin) &&
    (incident.status === 'Resolved' || (isAdmin && ['Open', 'Reopened'].includes(incident.status)));

  const canReopen =
    (isEmployee && incident.status === 'Resolved') ||
    (isAdmin && ['Resolved', 'Closed'].includes(incident.status));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/incidents')}
            className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            aria-label="Back to incidents"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md border border-brand-200">
                {incident.incidentId}
              </span>
              <StatusBadge status={incident.status} />
              <PriorityBadge priority={incident.priority} />
              {incident.isOverdue && <OverdueBadge />}
            </div>
            <h1 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              {incident.title}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {incident.category} • Submitted {formatDateTime(incident.createdAt)} by{' '}
              <span className="font-medium text-slate-700">{incident.createdBy?.name}</span>
            </p>
          </div>
        </div>

        {/* Role-scoped Workflow Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && incident.status !== 'Closed' && (
            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              className="btn-secondary"
            >
              <UserPlus className="h-4 w-4" />
              {incident.assignedEngineer ? 'Reassign' : 'Assign Engineer'}
            </button>
          )}

          {canStartProgress && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatusChange('In Progress')}
              className="btn-secondary border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            >
              {updatingStatus ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start Progress
            </button>
          )}

          {canResolve && (
            <button
              type="button"
              onClick={() => setResolveModalOpen(true)}
              className="btn-primary bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark Resolved
            </button>
          )}

          {canClose && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() =>
                handleStatusChange('Closed', {
                  note: isEmployee
                    ? 'Employee reviewed resolution and closed the incident.'
                    : 'Administrator closed the incident.',
                })
              }
              className="btn-primary"
            >
              <ShieldCheck className="h-4 w-4" />
              Close Incident
            </button>
          )}

          {canReopen && (
            <button
              type="button"
              onClick={() => setReopenModalOpen(true)}
              className="btn-secondary border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reopen
            </button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description Card */}
          <div className="card p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Issue Description
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {incident.description}
            </p>

            {/* Attachments */}
            {incident.attachments?.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachments ({incident.attachments.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {incident.attachments.map((file, idx) => {
                    const fileUrl = getFileUrl(file.url);
                    const isImg = file.mimeType?.startsWith('image/');
                    return (
                      <div
                        key={file._id || idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col gap-2"
                      >
                        {isImg && (
                          <a href={fileUrl} target="_blank" rel="noreferrer" className="block">
                            <img
                              src={fileUrl}
                              alt={file.originalName}
                              className="h-32 w-full rounded-lg object-cover border border-slate-200"
                            />
                          </a>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-slate-800">
                                {file.originalName}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {formatFileSize(file.size)}
                              </p>
                            </div>
                          </div>
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            title="Open attachment"
                          >
                            {isImg ? (
                              <ExternalLink className="h-3.5 w-3.5" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Resolution Banner */}
          {incident.resolutionNotes && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h2 className="text-sm font-semibold text-emerald-900">Resolution Notes</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-emerald-900/90 whitespace-pre-wrap">
                    {incident.resolutionNotes}
                  </p>
                  {incident.resolvedAt && (
                    <p className="mt-2 text-xs text-emerald-700">
                      Resolved on {formatDateTime(incident.resolvedAt)}
                    </p>
                  )}
                  {isEmployee && incident.status === 'Resolved' && (
                    <p className="mt-2 text-xs font-medium text-emerald-800">
                      Please verify the fix above and click &ldquo;Close Incident&rdquo; if resolved, or
                      &ldquo;Reopen&rdquo; if the issue persists.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Comments Section */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MessageSquare className="h-4 w-4 text-brand-600" />
                Comments & Investigation Notes ({comments.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100 px-6">
              {comments.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No comments yet. Start the conversation below.
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment._id}
                    className={`py-4 ${
                      comment.isInternal ? 'bg-amber-50/50 -mx-6 px-6' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[11px] font-bold text-white">
                        {getInitials(comment.user?.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {comment.user?.name}
                          </span>
                          <RoleBadge role={comment.user?.role} />
                          {comment.isInternal && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              <Lock className="h-2.5 w-2.5" />
                              Internal Note
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            {formatRelativeTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                          {comment.text}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handlePostComment}
              className="border-t border-slate-100 bg-slate-50/60 p-5 space-y-3"
            >
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment, investigation update, or clarifying question..."
                className="input-field resize-none bg-white"
                required
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {user?.role !== 'employee' ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <Lock className="h-3.5 w-3.5 text-amber-600" />
                    Internal note (visible only to Engineers & Admins)
                  </label>
                ) : (
                  <span className="text-xs text-slate-400">
                    Visible to IT Support and Administrators
                  </span>
                )}
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="btn-primary"
                >
                  {postingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Post Comment
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Metadata Card */}
          <div className="card p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Incident Details
            </h2>

            <dl className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <StatusBadge status={incident.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Priority</dt>
                <dd>
                  <PriorityBadge priority={incident.priority} />
                </dd>
              </div>
              <div className="flex items-start justify-between gap-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="text-right font-medium text-slate-800">{incident.category}</dd>
              </div>
              <div className="pt-3 border-t border-slate-100">
                <dt className="text-xs font-medium text-slate-500 mb-1">Reported By</dt>
                <dd className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                    {getInitials(incident.createdBy?.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {incident.createdBy?.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {incident.createdBy?.department} • {incident.createdBy?.email}
                    </p>
                  </div>
                </dd>
              </div>
              <div className="pt-3 border-t border-slate-100">
                <dt className="text-xs font-medium text-slate-500 mb-1">Assigned Engineer</dt>
                <dd>
                  {incident.assignedEngineer ? (
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                        {getInitials(incident.assignedEngineer.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {incident.assignedEngineer.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {incident.assignedEngineer.department}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs font-medium text-slate-400 italic">
                      Awaiting assignment
                    </p>
                  )}
                </dd>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Created
                  </span>
                  <span className="font-medium text-slate-800">
                    {formatDateTime(incident.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    SLA Target
                  </span>
                  <span
                    className={`font-medium ${
                      incident.isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-800'
                    }`}
                  >
                    {formatDateTime(incident.dueDate)}
                  </span>
                </div>
                {incident.closedAt && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Closed</span>
                    <span className="font-medium text-slate-800">
                      {formatDateTime(incident.closedAt)}
                    </span>
                  </div>
                )}
              </div>
            </dl>
          </div>

          {/* Status History Timeline */}
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 mb-4">
              <History className="h-3.5 w-3.5" />
              Status History
            </h2>

            {history.length === 0 ? (
              <p className="text-xs text-slate-400">No history records found.</p>
            ) : (
              <ol className="relative border-l border-slate-200 ml-2 space-y-4">
                {history.map((entry) => (
                  <li key={entry._id} className="pl-4">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-brand-600 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {entry.previousStatus ? (
                        <>
                          <span className="text-slate-500">{entry.previousStatus}</span>
                          <span className="text-slate-400">→</span>
                          <span className="font-semibold text-slate-900">{entry.newStatus}</span>
                        </>
                      ) : (
                        <span className="font-semibold text-slate-900">
                          Created ({entry.newStatus})
                        </span>
                      )}
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{entry.note}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {entry.updatedBy?.name || 'System'} • {formatDateTime(entry.timestamp)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      <AssignIncidentModal
        isOpen={assignOpen}
        incident={incident}
        onClose={() => setAssignOpen(false)}
        onAssigned={() => loadIncident()}
      />

      {/* Resolve Modal */}
      <Modal
        isOpen={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title="Resolve Incident"
        description="Document the root cause and fix applied before marking this incident resolved."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (resolutionNotes.trim().length < 5) {
              toast.warning('Please enter resolution notes (at least 5 characters).');
              return;
            }
            handleStatusChange('Resolved', { resolutionNotes: resolutionNotes.trim() });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="resolutionNotes" className="label-text">
              Resolution Notes *
            </label>
            <textarea
              id="resolutionNotes"
              rows={5}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Explain what caused the issue, steps taken to resolve it, and verification performed..."
              className="input-field resize-y"
              required
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setResolveModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updatingStatus}
              className="btn-primary bg-emerald-600 hover:bg-emerald-700"
            >
              {updatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Resolution
            </button>
          </div>
        </form>
      </Modal>

      {/* Reopen Modal */}
      <Modal
        isOpen={reopenModalOpen}
        onClose={() => setReopenModalOpen(false)}
        title="Reopen Incident"
        description="Let the IT Support team know why this issue requires further investigation."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleStatusChange('Reopened', {
              note: reopenReason.trim() || 'Incident reopened because the issue persists.',
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reopenReason" className="label-text">
              Reason for Reopening *
            </label>
            <textarea
              id="reopenReason"
              rows={4}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Describe what is still happening or how the issue reoccurred..."
              className="input-field resize-y"
              required
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setReopenModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={updatingStatus} className="btn-danger">
              {updatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
              Reopen Incident
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
