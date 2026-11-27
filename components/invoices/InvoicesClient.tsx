'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { 
  CreditCard, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2,
  Eye,
  Printer,
  Download,
  FileText
} from 'lucide-react';
import { InvoiceDocumentModal, InvoiceDocument } from './InvoiceDocumentModal';

interface Invoice {
  id: string;
  invoiceNumber: string;
  subtotal: number;
  totalAmount: number;
  currency: string;
  recurringFrequency: string;
  status: string;
  issueDate: string | Date;
  dueDate: string | Date;
  organization: { id: string; name: string };
}

interface InvoicesClientProps {
  initialInvoices: Invoice[];
  organizations: ClientOption[];
}

export function InvoicesClient({ initialInvoices, organizations }: InvoicesClientProps) {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceDocument | null>(null);

  // Form State
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [description, setDescription] = useState('Monthly Retainer & Enterprise SLA');
  const [amount, setAmount] = useState('15000');
  const [frequency, setFrequency] = useState('MONTHLY');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !amount) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          description,
          amount: parseFloat(amount) || 0,
          recurringFrequency: frequency,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create invoice');

      setInvoices((prev) => [data.invoice, ...prev]);
      setShowModal(false);
      setToast(`Generated invoice ${data.invoice.invoiceNumber}!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (id: string, invoiceNum: string) => {
    try {
      const res = await fetch('/api/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'PAID' }),
      });

      if (!res.ok) throw new Error('Failed to update invoice');

      setInvoices((prev) =>
        prev.map((inv) => (inv.id === id ? { ...inv, status: 'PAID' } : inv))
      );
      setToast(`Invoice ${invoiceNum} marked as PAID & recorded in payments!`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating invoice');
    }
  };

  const handleDelete = async (id: string, invoiceNum: string) => {
    if (!confirm(`Delete invoice ${invoiceNum}?`)) return;

    try {
      const res = await fetch(`/api/invoices?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete invoice');

      setInvoices((prev) => prev.filter((i) => i.id !== id));
      setToast(`Deleted invoice ${invoiceNum}`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting invoice');
    }
  };

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidInvoices = invoices.filter((i) => i.status === 'PAID');
  const totalCollected = paidInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const overdueInvoices = invoices.filter((i) => i.status === 'OVERDUE');
  const totalOverdue = overdueInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

  return (
    <div className="space-y-6">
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
            <CreditCard className="w-6 h-6 text-emerald-600" />
            Invoicing & Cash Collection (CRUD Enabled)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate itemized invoices, record cash collections, and manage billing
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Issue Invoice</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Total Invoiced (YTD)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(totalInvoiced)}</div>
          <div className="text-[11px] text-slate-400 mt-1">{invoices.length} Invoices generated</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Cash Collected
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{formatCurrency(totalCollected)}</div>
          <div className="text-[11px] text-emerald-600/80 mt-1">{paidInvoices.length} Settled accounts</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-red-600 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Overdue Invoices
          </div>
          <div className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(totalOverdue)}</div>
          <div className="text-[11px] text-red-500 mt-1">{overdueInvoices.length} In dunning</div>
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Client Organization</th>
                <th className="py-3 px-4">Frequency</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{inv.organization.name}</td>
                  <td className="py-3 px-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-mono">
                      {inv.recurringFrequency}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{formatDate(inv.dueDate)}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : inv.status === 'OVERDUE'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingInvoice(inv as any)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[10px] px-2.5 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer"
                        title="View Tax Invoice & Payment Receipt"
                      >
                        <FileText className="w-3 h-3 text-slate-500" />
                        <span>View / PDF</span>
                      </button>

                      {inv.status !== 'PAID' ? (
                        <button
                          onClick={() => handleMarkPaid(inv.id, inv.invoiceNumber)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-1 rounded transition-colors cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-emerald-700 text-[11px] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Settled
                        </span>
                      )}

                      <button
                        onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                        title="Delete invoice"
                        className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE INVOICE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                Issue New Retainer / Invoice
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              {/* Searchable Client Dropdown */}
              <SearchableClientSelect
                label="Client Organization (Search 100+ Clients)"
                clients={organizations}
                value={orgId}
                onChange={(id) => setOrgId(id)}
                required
              />

              <div>
                <label className="block font-bold text-slate-700 mb-1">Invoice Description</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Subtotal Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Billing Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  >
                    <option value="MONTHLY">Monthly Retainer</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="ANNUAL">Annual License</option>
                    <option value="NONE">One-Time Milestone</option>
                  </select>
                </div>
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
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice & Receipt View Modal */}
      {viewingInvoice && (
        <InvoiceDocumentModal
          invoice={viewingInvoice}
          onClose={() => setViewingInvoice(null)}
        />
      )}
    </div>
  );
}
