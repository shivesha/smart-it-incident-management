import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  FileText,
  Loader2,
  Paperclip,
  Send,
  UploadCloud,
  X,
} from 'lucide-react';
import { CATEGORIES, PRIORITIES, SLA_LABEL } from '../utils/constants';
import { incidentService } from '../services/incidentService';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatFileSize } from '../utils/formatters';

export const CreateIncidentPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    category: CATEGORIES[0],
    priority: 'Medium',
    description: '',
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const combined = [...files, ...selected].slice(0, 5);
    if (files.length + selected.length > 5) {
      toast.warning('You can attach up to 5 files per incident.');
    }
    const oversized = combined.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      toast.error(`File "${oversized.name}" exceeds the 5 MB limit.`);
      return;
    }
    setFiles(combined);
    e.target.value = '';
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 5) {
      setError('Incident title must be at least 5 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Please provide a detailed description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('title', form.title.trim());
      formData.append('category', form.category);
      formData.append('priority', form.priority);
      formData.append('description', form.description.trim());
      files.forEach((file) => formData.append('attachments', file));

      const res = await incidentService.createIncident(formData);
      toast.success(res.message || 'Incident submitted successfully.');
      navigate(`/incidents/${res.data.incident._id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Report New Incident
          </h1>
          <p className="text-sm text-slate-500">
            Describe the technical issue clearly so IT Support can diagnose and resolve it quickly.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 sm:p-8 space-y-6">
        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="title" className="label-text">
            Incident Title *
          </label>
          <input
            id="title"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., VPN disconnects repeatedly after latest macOS update"
            maxLength={200}
            className="input-field"
            required
          />
          <p className="mt-1 text-right text-[11px] text-slate-400">
            {form.title.length}/200 characters
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="category" className="label-text">
              Category *
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className="input-field"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="priority" className="label-text">
              Priority Level *
            </label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              className="input-field"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} ({SLA_LABEL[p]})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="label-text">
            Detailed Description *
          </label>
          <textarea
            id="description"
            name="description"
            rows={6}
            value={form.description}
            onChange={handleChange}
            placeholder="Include steps to reproduce, error messages, affected system/device, and business impact..."
            maxLength={5000}
            className="input-field resize-y"
            required
          />
          <p className="mt-1 text-right text-[11px] text-slate-400">
            {form.description.length}/5000 characters
          </p>
        </div>

        <div>
          <label className="label-text">Attachments / Screenshots (Optional)</label>
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-7 text-center cursor-pointer transition-colors hover:border-brand-300 hover:bg-brand-50/30">
            <UploadCloud className="h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Click to upload screenshots or logs
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PNG, JPG, WEBP, GIF, PDF, TXT, LOG, CSV, DOC, DOCX • Max 5 files (5 MB each)
            </p>
            <input
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.log,.csv,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {files.length > 0 && (
            <ul className="mt-3 space-y-2">
              {files.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {file.type.startsWith('image/') ? (
                      <Paperclip className="h-4 w-4 text-brand-600 shrink-0" />
                    ) : (
                      <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-800">{file.name}</p>
                      <p className="text-[11px] text-slate-400">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    aria-label="Remove attachment"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full sm:w-auto"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting ? 'Submitting...' : 'Submit Incident'}
          </button>
        </div>
      </form>
    </div>
  );
};
