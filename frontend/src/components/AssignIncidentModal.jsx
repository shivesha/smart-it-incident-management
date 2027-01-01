import React, { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { userService } from '../services/userService';
import { incidentService } from '../services/incidentService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';
import { PriorityBadge, StatusBadge } from './Badges';
import { Loader2, UserCheck } from 'lucide-react';

export const AssignIncidentModal = ({ isOpen, incident, onClose, onAssigned }) => {
  const toast = useToast();
  const [engineers, setEngineers] = useState([]);
  const [loadingEngineers, setLoadingEngineers] = useState(false);
  const [selectedEngineerId, setSelectedEngineerId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedEngineerId(incident?.assignedEngineer?._id || '');
    setNote('');

    const fetchEngineers = async () => {
      setLoadingEngineers(true);
      try {
        const res = await userService.getUsers({ role: 'engineer', isActive: 'true', limit: 100 });
        setEngineers(res.data.users || []);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load engineers list.'));
      } finally {
        setLoadingEngineers(false);
      }
    };
    fetchEngineers();
  }, [isOpen, incident, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEngineerId) {
      toast.warning('Please select an IT Support Engineer.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await incidentService.assignIncident(incident._id, {
        engineerId: selectedEngineerId,
        note: note.trim(),
      });
      toast.success(res.message || 'Incident assigned successfully.');
      onAssigned?.(res.data.incident);
      onClose();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={incident?.assignedEngineer ? 'Reassign Incident' : 'Assign Incident to Engineer'}
      description="Select an available IT Support Engineer to take ownership of this ticket."
    >
      {incident && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-brand-700">
                {incident.incidentId}
              </span>
              <PriorityBadge priority={incident.priority} />
              <StatusBadge status={incident.status} />
            </div>
            <p className="mt-1.5 text-sm font-medium text-slate-900">{incident.title}</p>
            <p className="mt-0.5 text-xs text-slate-500">{incident.category}</p>
          </div>

          <div>
            <label className="label-text">Select Engineer *</label>
            {loadingEngineers ? (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
                Loading active engineers...
              </div>
            ) : engineers.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
                No active engineers found. Create an engineer account in Manage Users first.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {engineers.map((eng) => {
                  const selected = selectedEngineerId === eng._id;
                  return (
                    <label
                      key={eng._id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                        selected
                          ? 'border-brand-500 bg-brand-50/60'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="radio"
                          name="engineer"
                          value={eng._id}
                          checked={selected}
                          onChange={() => setSelectedEngineerId(eng._id)}
                          className="h-4 w-4 text-brand-600 focus:ring-brand-500"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {eng.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {eng.jobTitle || 'Support Engineer'} • {eng.department}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {eng.stats?.activeAssigned ?? 0} active
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="assign-note" className="label-text">
              Assignment Note (Optional)
            </label>
            <textarea
              id="assign-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add context, escalation details, or instructions for the engineer..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedEngineerId || engineers.length === 0}
              className="btn-primary"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserCheck className="h-4 w-4" />
              )}
              Confirm Assignment
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
