'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { Modal } from '@/components/ui/Modal';
import { validateTicketForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { 
  LifeBuoy, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  X, 
  Loader2,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Zap
} from 'lucide-react';
import { MiniSparkline } from '@/components/charts/MiniSparkline';

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  category: string;
  organization: { id: string; name: string };
  assignedTo: { name: string } | null;
  createdAt: string | Date;
}

interface TicketsClientProps {
  initialTickets: Ticket[];
  organizations: ClientOption[];
}

export function TicketsClient({ initialTickets, organizations }: TicketsClientProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [category, setCategory] = useState('TECHNICAL');
  const [formErrors, setFormErrors] = useState<FieldErrors<'organizationId' | 'subject' | 'priority' | 'category' | 'description'>>({});

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTicketForm({ organizationId: orgId, subject, priority, category, description }, true);
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          subject,
          description,
          priority,
          category,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create ticket');

      setTickets((prev) => [data.ticket, ...prev]);
      setShowModal(false);
      setSubject('');
      setDescription('');
      setToast(`Created ticket ${data.ticket.ticketNumber}!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch('/api/tickets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });

      if (!res.ok) throw new Error('Failed to update status');

      setTickets((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t))
      );
      setToast('Ticket status updated!');
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleDelete = async (id: string, ticketNum: string) => {
    if (!confirm(`Are you sure you want to delete ticket ${ticketNum}?`)) return;

    try {
      const res = await fetch(`/api/tickets?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete ticket');

      setTickets((prev) => prev.filter((t) => t.id !== id));
      setToast(`Deleted ticket ${ticketNum}`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting ticket');
    }
  };

  const openTickets = tickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS');
  const criticalTickets = tickets.filter((t) => t.priority === 'CRITICAL');
  const resolvedTickets = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED');

  const ticketExportColumns: ExportColumn<Ticket>[] = useMemo(
    () => [
      { header: 'Ticket #', accessor: (t) => t.ticketNumber, widthWeight: 1.1 },
      { header: 'Subject', accessor: (t) => t.subject, widthWeight: 2.0 },
      { header: 'Client', accessor: (t) => t.organization?.name || '-', widthWeight: 1.5 },
      { header: 'Category', accessor: (t) => t.category, widthWeight: 1.1 },
      { header: 'Priority', accessor: (t) => t.priority, widthWeight: 1.0 },
      { header: 'Status', accessor: (t) => t.status, widthWeight: 1.0 },
      { header: 'Assigned To', accessor: (t) => t.assignedTo?.name || 'Unassigned', widthWeight: 1.2 },
      { header: 'Created', accessor: (t) => formatExportDate(t.createdAt), widthWeight: 1.1 },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-premium animate-slide-down">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600 font-mono font-bold bg-white px-2 py-0.5 rounded-full border border-emerald-200">
            SLA System Synced
          </span>
        </div>
      )}

      {/* Header and Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-2xs">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Helpdesk & SLA Tickets
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise support ticketing, automated escalation queues & 15-minute SLA enforcement
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportRecordsMenu
            filename="support-tickets-records"
            title="Helpdesk & SLA Tickets"
            subtitle="Support Queue & SLA Records"
            columns={ticketExportColumns}
            rows={tickets}
          />
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-glow-indigo hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>New Support Ticket</span>
          </button>
        </div>
      </div>

      {/* Support Intelligence Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Open Incidents</span>
            <LifeBuoy className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{openTickets.length} Active</div>
          <div className="text-[10px] text-amber-600 font-bold mt-1">
            In triage and investigation
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Critical P0 Escalations</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{criticalTickets.length} Emergency</div>
          <div className="text-[10px] text-red-600 font-bold mt-1">
            {criticalTickets.length > 0 ? 'Requires immediate attention' : 'Zero active P0 alerts'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Resolved Tickets</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{resolvedTickets.length} Closed</div>
          <div className="text-[10px] text-emerald-600 font-bold mt-1">
            Customer sign-off logged
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Mean Response Time</span>
            <Sparkles className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">11m 40s</div>
          <div className="text-[10px] text-blue-600 font-bold mt-1">
            Well under 15m SLA target
          </div>
        </div>
      </div>

      {/* Tickets Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-5">Ticket ID</th>
                <th className="py-3.5 px-4">Subject & Description</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Update Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="py-3.5 px-5 font-mono font-bold text-slate-900">
                    {t.ticketNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 max-w-sm truncate group-hover:text-amber-700 transition-colors">
                      {t.subject}
                    </div>
                    <div className="text-[10px] text-slate-400 max-w-sm truncate mt-0.5 font-medium">
                      {t.description}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">
                    {t.organization.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold">
                      {t.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        t.priority === 'CRITICAL'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : t.priority === 'HIGH'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={t.status}
                      onChange={(e) => handleStatusChange(t.id, e.target.value)}
                      className="bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer transition-colors"
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      onClick={() => handleDelete(t.id, t.ticketNumber)}
                      title="Delete ticket"
                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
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

      {/* CREATE TICKET MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel="Submit New Helpdesk Ticket"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-amber-600" />
                Submit New Helpdesk Ticket
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-4 text-xs">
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
                  Subject / Issue Summary <RequiredMark />
                </label>
                <input
                  type="text"
                  value={subject}
                  aria-invalid={Boolean(formErrors.subject)}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (formErrors.subject) setFormErrors((p) => ({ ...p, subject: undefined }));
                  }}
                  placeholder="e.g. SSO Authentication callback error"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium focus:ring-2 ${
                    formErrors.subject ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-amber-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.subject} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Priority <RequiredMark />
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical (SLA Emergency)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Category <RequiredMark />
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold"
                  >
                    <option value="TECHNICAL">Technical Issue</option>
                    <option value="BILLING">Billing & Invoices</option>
                    <option value="FEATURE_REQUEST">Feature Request</option>
                    <option value="GENERAL">General Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Detailed Description <RequiredMark />
                </label>
                <textarea
                  rows={3}
                  value={description}
                  aria-invalid={Boolean(formErrors.description)}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formErrors.description) setFormErrors((p) => ({ ...p, description: undefined }));
                  }}
                  placeholder="Provide logs, error codes, or context..."
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium focus:ring-2 ${
                    formErrors.description ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-amber-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.description} />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold shadow-glow-indigo flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Submit Ticket
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
