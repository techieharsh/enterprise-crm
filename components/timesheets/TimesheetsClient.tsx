'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Clock, Plus, Trash2, CheckCircle2, User, Briefcase, Calendar, X, Loader2 } from 'lucide-react';
import { SearchableTaskSelect, TaskOption } from '@/components/ui/SearchableTaskSelect';
import { SearchableStaffSelect } from '@/components/ui/SearchableManagerSelect';
import { Modal } from '@/components/ui/Modal';
import { validateTimesheetForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';

interface TimeEntry {
  id: string;
  hours: number;
  hourlyRate: number;
  billable: boolean;
  description: string | null;
  status: string;
  date: string | Date;
  user: { id: string; name: string; department: string | null };
  task: {
    id: string;
    title: string;
    project: {
      name: string;
      organization: { name: string };
    };
  };
}


interface UserOption {
  id: string;
  name: string;
}

interface TimesheetsClientProps {
  initialEntries: TimeEntry[];
  tasks: TaskOption[];
  users: UserOption[];
}

export function TimesheetsClient({ initialEntries, tasks, users }: TimesheetsClientProps) {
  const router = useRouter();
  const [entries, setEntries] = useState<TimeEntry[]>(initialEntries);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [taskId, setTaskId] = useState(tasks[0]?.id || '');
  const [userId, setUserId] = useState(users[0]?.id || '');
  const [hours, setHours] = useState('4');
  const [hourlyRate, setHourlyRate] = useState('150');
  const [description, setDescription] = useState('Architecture review & sprint development');
  const [billable, setBillable] = useState(true);
  const [formErrors, setFormErrors] = useState<FieldErrors<'taskId' | 'userId' | 'hours' | 'hourlyRate' | 'description'>>({});

  const handleLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTimesheetForm({ taskId, userId, hours, hourlyRate, description });
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/timesheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          userId,
          hours: parseFloat(hours) || 1,
          hourlyRate: parseFloat(hourlyRate) || 150,
          description,
          billable,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log time');

      setEntries((prev) => [data.timeEntry, ...prev]);
      setShowModal(false);
      setToast(`Logged ${hours} hours successfully!`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error logging time');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this time entry?')) return;

    try {
      const res = await fetch(`/api/timesheets?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');

      setEntries((prev) => prev.filter((e) => e.id !== id));
      setToast('Time entry deleted');
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting');
    }
  };

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0);
  const totalBillableHours = entries.filter((e) => e.billable).reduce((sum, e) => sum + e.hours, 0);
  const totalBilledValue = entries
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + e.hours * e.hourlyRate, 0);

  const timesheetExportColumns: ExportColumn<TimeEntry>[] = useMemo(
    () => [
      { header: 'Team Member', accessor: (e) => e.user?.name || '-', widthWeight: 1.3 },
      { header: 'Department', accessor: (e) => e.user?.department || '-', widthWeight: 1.2 },
      { header: 'Client', accessor: (e) => e.task?.project?.organization?.name || '-', widthWeight: 1.5 },
      { header: 'Project', accessor: (e) => e.task?.project?.name || '-', widthWeight: 1.5 },
      { header: 'Task', accessor: (e) => e.task?.title || '-', widthWeight: 1.6 },
      { header: 'Hours', accessor: (e) => e.hours, widthWeight: 0.7, align: 'right' },
      {
        header: 'Value',
        accessor: (e) => formatExportCurrency(e.hours * e.hourlyRate),
        widthWeight: 1.1,
        align: 'right',
      },
      { header: 'Date', accessor: (e) => formatExportDate(e.date), widthWeight: 1.0 },
      { header: 'Status', accessor: (e) => e.status, widthWeight: 0.9 },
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

      {/* Header and Log Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Clock className="w-6 h-6 text-blue-600" />
            Time Tracking & Billable Hours (CRUD Enabled)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Log engineering & consulting hours, calculate billable margins, and reconcile invoices
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportRecordsMenu
            filename="timesheets-records"
            title="Time Tracking & Billable Hours"
            subtitle="Engineering & Consulting Time Ledger"
            columns={timesheetExportColumns}
            rows={entries}
          />
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Log Billable Hours</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Hours Tracked</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalHours} hrs</div>
          <div className="text-[11px] text-slate-400 mt-1">{entries.length} Logged entries</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-emerald-600 font-medium">Billable Ratio</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {totalHours > 0 ? Math.round((totalBillableHours / totalHours) * 100) : 100}%
          </div>
          <div className="text-[11px] text-emerald-600/80 mt-1">{totalBillableHours} billable hours</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-indigo-600 font-medium">Total Billable Value</div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">{formatCurrency(totalBilledValue)}</div>
          <div className="text-[11px] text-indigo-600/80 mt-1">Ready for invoice reconciliation</div>
        </div>
      </div>

      {/* Timesheets Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Team Member</th>
                <th className="py-3 px-4">Project & Client</th>
                <th className="py-3 px-4">Task Description</th>
                <th className="py-3 px-4">Hours Logged</th>
                <th className="py-3 px-4">Rate & Value</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{entry.user.name}</div>
                    <div className="text-[10px] text-slate-400">{entry.user.department}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{entry.task.project.name}</div>
                    <div className="text-[10px] text-slate-500">{entry.task.project.organization.name}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">{entry.task.title}</div>
                    <div className="text-[10px] text-slate-400">{entry.description}</div>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">{entry.hours} hrs</td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{formatCurrency(entry.hours * entry.hourlyRate)}</div>
                    <div className="text-[10px] text-slate-400">@{formatCurrency(entry.hourlyRate)}/hr</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {entry.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDelete(entry.id)}
                      title="Delete time entry"
                      className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* LOG TIME MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel="Log Billable Engineering / Consulting Hours"
        panelClassName="max-w-lg sm:max-w-xl p-5 sm:p-7 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Log Billable Engineering / Consulting Hours
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleLogTime} className="space-y-4 text-xs">
              {/* Searchable Project & Task Dropdown (No Overflow & Clean Alignment) */}
              <div>
                <SearchableTaskSelect
                  tasks={tasks}
                  value={taskId}
                  onChange={(id) => {
                    setTaskId(id);
                    if (formErrors.taskId) setFormErrors((p) => ({ ...p, taskId: undefined }));
                  }}
                  label="Project & Task"
                  required
                />
                <FormFieldError message={formErrors.taskId} />
              </div>

              <div>
                <SearchableStaffSelect
                  label="Staff Member"
                  managers={users}
                  value={userId}
                  onChange={(id) => {
                    setUserId(id);
                    if (formErrors.userId) setFormErrors((p) => ({ ...p, userId: undefined }));
                  }}
                  placeholder="Search & select staff member..."
                  required
                />
                <FormFieldError message={formErrors.userId} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hours Spent <RequiredMark />
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={hours}
                    aria-invalid={Boolean(formErrors.hours)}
                    onChange={(e) => {
                      setHours(e.target.value);
                      if (formErrors.hours) setFormErrors((p) => ({ ...p, hours: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      formErrors.hours ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={formErrors.hours} />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Billing Rate (₹/hr) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={hourlyRate}
                    aria-invalid={Boolean(formErrors.hourlyRate)}
                    onChange={(e) => {
                      setHourlyRate(e.target.value);
                      if (formErrors.hourlyRate) setFormErrors((p) => ({ ...p, hourlyRate: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      formErrors.hourlyRate ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={formErrors.hourlyRate} />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Work Description <RequiredMark />
                </label>
                <textarea
                  rows={2}
                  value={description}
                  aria-invalid={Boolean(formErrors.description)}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formErrors.description) setFormErrors((p) => ({ ...p, description: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 ${
                    formErrors.description ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.description} />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="billable"
                  checked={billable}
                  onChange={(e) => setBillable(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <label htmlFor="billable" className="font-semibold text-slate-700 cursor-pointer">
                  Mark as Billable to Client
                </label>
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
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Log Time Entry
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
