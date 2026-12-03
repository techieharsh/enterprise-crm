'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { Modal } from '@/components/ui/Modal';
import { validateActivityForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { 
  PhoneCall, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Mail, 
  MessageSquare, 
  Calendar, 
  X, 
  Loader2 
} from 'lucide-react';

interface Activity {
  id: string;
  type: string;
  subject: string;
  description: string | null;
  outcome: string | null;
  durationMinutes: number | null;
  createdAt: string | Date;
  creator: { name: string };
  organization: { name: string } | null;
}

interface ActivitiesClientProps {
  initialActivities: Activity[];
  organizations: ClientOption[];
}

export function ActivitiesClient({ initialActivities, organizations }: ActivitiesClientProps) {
  const router = useRouter();
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [type, setType] = useState('CALL');
  const [subject, setSubject] = useState('');
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [outcome, setOutcome] = useState('Meeting Scheduled');
  const [duration, setDuration] = useState('20');
  const [description, setDescription] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<'type' | 'duration' | 'organizationId' | 'subject' | 'outcome'>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errs = validateActivityForm({ type, duration, organizationId: orgId, subject, outcome });
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          subject,
          organizationId: orgId,
          outcome,
          durationMinutes: duration,
          description,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log activity');

      setActivities((prev) => [data.activity, ...prev]);
      setShowModal(false);
      setSubject('');
      setDescription('');
      setFormErrors({});
      setServerError(null);
      setToast('Communication touchpoint logged!');
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      setServerError(err.message || 'Error logging activity');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this activity log?')) return;

    try {
      const res = await fetch(`/api/activities?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');

      setActivities((prev) => prev.filter((a) => a.id !== id));
      setToast('Activity deleted');
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting');
    }
  };

  const activityExportColumns: ExportColumn<Activity>[] = useMemo(
    () => [
      { header: 'Channel', accessor: (a) => a.type, widthWeight: 0.9 },
      { header: 'Subject', accessor: (a) => a.subject, widthWeight: 2.0 },
      { header: 'Notes', accessor: (a) => a.description || '-', widthWeight: 2.2 },
      { header: 'Client Organization', accessor: (a) => a.organization?.name || 'Internal', widthWeight: 1.5 },
      { header: 'Logged By', accessor: (a) => a.creator?.name || '-', widthWeight: 1.2 },
      { header: 'Outcome', accessor: (a) => a.outcome || '-', widthWeight: 1.3 },
      { header: 'Date', accessor: (a) => formatExportDate(a.createdAt), widthWeight: 1.1 },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600">Saved to Database</span>
        </div>
      )}

      {/* Header and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <PhoneCall className="w-6 h-6 text-indigo-600" />
            Omnichannel Communication Touchpoints (CRUD Enabled)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Log outbound calls, synchronized emails, and WhatsApp client conversations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportRecordsMenu
            filename="activities-records"
            title="Omnichannel Communication Touchpoints"
            subtitle="Calls, Emails & Client Touchpoints"
            columns={activityExportColumns}
            rows={activities}
          />
          <button
            onClick={() => {
              setFormErrors({});
              setServerError(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Log Activity</span>
          </button>
        </div>
      </div>

      {/* Activities Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Channel Type</th>
                <th className="py-3 px-4">Subject & Notes</th>
                <th className="py-3 px-4">Client Organization</th>
                <th className="py-3 px-4">Logged By</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No communication activities logged yet.
                  </td>
                </tr>
              ) : (
                activities.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {a.type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{a.subject}</div>
                      {a.description && (
                        <div className="text-[10px] text-slate-400 max-w-sm truncate mt-0.5">{a.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-800">{a.organization?.name || 'Internal'}</td>
                    <td className="py-3 px-4 text-slate-600">{a.creator.name}</td>
                    <td className="py-3 px-4 text-slate-500">{formatDate(a.createdAt)}</td>
                    <td className="py-3 px-4 font-medium text-emerald-700">{a.outcome}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleDelete(a.id)}
                        title="Delete log"
                        className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LOG ACTIVITY MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel="Log Communication Touchpoint"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Log Communication Touchpoint
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-3 text-xs">
              {serverError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {serverError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Channel Type
                    <RequiredMark />
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  >
                    <option value="CALL">Phone Call</option>
                    <option value="MEETING">Video / Zoom Meeting</option>
                    <option value="EMAIL">Email Follow-Up</option>
                    <option value="WHATSAPP">WhatsApp Message</option>
                    <option value="NOTE">Internal Note</option>
                  </select>
                  <FormFieldError message={formErrors.type} />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Duration (Mins)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={duration}
                    aria-invalid={Boolean(formErrors.duration)}
                    onChange={(e) => {
                      setDuration(e.target.value);
                      if (formErrors.duration) setFormErrors((p) => ({ ...p, duration: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white ${
                      formErrors.duration ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={formErrors.duration} />
                </div>
              </div>

              {/* Searchable Client Dropdown */}
              <div>
                <SearchableClientSelect
                  label="Client Organization (Search 100+ Clients)"
                  clients={organizations}
                  value={orgId}
                  onChange={(id) => {
                    setOrgId(id);
                    if (formErrors.organizationId) setFormErrors((p) => ({ ...p, organizationId: undefined }));
                  }}
                  required
                />
                <FormFieldError message={formErrors.organizationId} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Subject
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={subject}
                  aria-invalid={Boolean(formErrors.subject)}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (formErrors.subject) setFormErrors((p) => ({ ...p, subject: undefined }));
                  }}
                  placeholder="e.g. Q4 Executive Contract Review Call"
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white ${
                    formErrors.subject ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={formErrors.subject} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Call Outcome
                  <RequiredMark />
                </label>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                >
                  <option value="Meeting Scheduled">Meeting Scheduled</option>
                  <option value="Scope Approved">Scope Approved</option>
                  <option value="Proposal Requested">Proposal Requested</option>
                  <option value="Left Voicemail">Left Voicemail</option>
                  <option value="Follow-Up Scheduled">Follow-Up Scheduled</option>
                </select>
                <FormFieldError message={formErrors.outcome} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Call Notes & Action Items</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key discussion points and commitments..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Activity Log
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
