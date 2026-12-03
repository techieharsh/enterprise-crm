'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { LifeBuoy, Plus, MessageSquare, CheckCircle2, X, Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { validateTicketForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';

interface TicketMessage {
  id: string;
  senderName: string | null;
  message: string;
  createdAt: string | Date;
}

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  messages: TicketMessage[];
}

interface ClientTicketsListProps {
  initialTickets: Ticket[];
  organizationId: string;
  orgName: string;
}

export function ClientTicketsList({ initialTickets, organizationId, orgName }: ClientTicketsListProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<'subject' | 'priority' | 'description'>>({});

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTicketForm({ subject, priority, description }, false);
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          subject,
          description,
          priority,
          category: 'TECHNICAL',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit ticket');

      setTickets((prev) => [
        {
          ...data.ticket,
          messages: [
            {
              id: `m_${Date.now()}`,
              senderName: orgName,
              message: description,
              createdAt: new Date(),
            },
          ],
        },
        ...prev,
      ]);

      setShowModal(false);
      setSubject('');
      setDescription('');
      setToast(`Support ticket ${data.ticket.ticketNumber} submitted! Our engineering team has been notified.`);
      setTimeout(() => setToast(null), 5000);
      router.refresh();
    } catch (err: any) {
      setToast(err.message || 'Error submitting ticket. Please try again.');
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600">SLA Timer Active</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-emerald-600" />
            Client Support Desk ({orgName})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            24/7 technical assistance, SLA escalation, and ticket message history
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>New Support Request</span>
        </button>
      </div>

      <div className="space-y-4">
        {tickets.map((t) => (
          <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    {t.ticketNumber}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      t.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {t.priority}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1">{t.subject}</h3>
                <p className="text-xs text-slate-600 mt-1">{t.description}</p>
              </div>
              <span
                className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${
                  t.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                }`}
              >
                {t.status.replace('_', ' ')}
              </span>
            </div>

            {/* Message Thread */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Support Responses ({t.messages.length})
              </div>
              {t.messages.map((m) => (
                <div key={m.id} className="text-xs bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-1">
                    <span>{m.senderName || 'Support Representative'}</span>
                    <span className="text-[10px] text-slate-400 font-normal">{formatDate(m.createdAt)}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{m.message}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* CREATE TICKET MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel="Submit New Support Request"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                Submit New Support Request
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateTicket} className="space-y-3 text-xs">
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
                  placeholder="e.g. Webhook delivery timeout in production"
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white ${
                    formErrors.subject ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={formErrors.subject} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Severity / Urgency <RequiredMark />
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                >
                  <option value="LOW">Low - General Question</option>
                  <option value="MEDIUM">Medium - Standard Request</option>
                  <option value="HIGH">High - Service Impaired</option>
                  <option value="CRITICAL">Critical - Production Down (Urgent SLA)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Details &amp; Reproduction Steps <RequiredMark />
                </label>
                <textarea
                  rows={3}
                  value={description}
                  aria-invalid={Boolean(formErrors.description)}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formErrors.description) setFormErrors((p) => ({ ...p, description: undefined }));
                  }}
                  placeholder="Describe what occurred, expected outcome, or error details..."
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white ${
                    formErrors.description ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={formErrors.description} />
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
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
