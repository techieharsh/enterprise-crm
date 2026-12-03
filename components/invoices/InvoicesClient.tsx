'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { Modal } from '@/components/ui/Modal';
import { validateInvoiceForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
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
  FileText,
  DollarSign,
  TrendingUp,
  Clock,
  Sparkles
} from 'lucide-react';
import { InvoiceDocumentModal, InvoiceDocument } from './InvoiceDocumentModal';
import { MiniSparkline } from '@/components/charts/MiniSparkline';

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
  const [formErrors, setFormErrors] = useState<FieldErrors<'organizationId' | 'description' | 'amount' | 'frequency'>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errs = validateInvoiceForm({ organizationId: orgId, description, amount, frequency });
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          description: description.trim(),
          amount: parseFloat(amount) || 0,
          recurringFrequency: frequency,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create invoice');

      setInvoices((prev) => [data.invoice, ...prev]);
      setShowModal(false);
      setFormErrors({});
      setServerError(null);
      setToast(`Generated invoice ${data.invoice.invoiceNumber}!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setServerError(err.message || 'Error creating invoice');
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
  const collectionRate = totalInvoiced > 0 ? ((totalCollected / totalInvoiced) * 100).toFixed(1) : '100';

  const invoiceExportColumns: ExportColumn<Invoice>[] = useMemo(
    () => [
      { header: 'Invoice #', accessor: (inv) => inv.invoiceNumber, widthWeight: 1.3 },
      { header: 'Client Organization', accessor: (inv) => inv.organization?.name || '-', widthWeight: 2.0 },
      { header: 'Frequency', accessor: (inv) => inv.recurringFrequency, widthWeight: 1.1 },
      { header: 'Issue Date', accessor: (inv) => formatExportDate(inv.issueDate), widthWeight: 1.1 },
      { header: 'Due Date', accessor: (inv) => formatExportDate(inv.dueDate), widthWeight: 1.1 },
      {
        header: 'Subtotal',
        accessor: (inv) => formatExportCurrency(inv.subtotal, inv.currency),
        widthWeight: 1.2,
        align: 'right',
      },
      {
        header: 'Total Amount',
        accessor: (inv) => formatExportCurrency(inv.totalAmount, inv.currency),
        widthWeight: 1.2,
        align: 'right',
      },
      { header: 'Status', accessor: (inv) => inv.status, widthWeight: 1.0 },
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
            Accounting Ledger Updated
          </span>
        </div>
      )}

      {/* Header and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-2xs">
              <CreditCard className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Invoicing & Cash Collection
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated recurring retainers, itemized tax invoices & cash settlement tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportRecordsMenu
            filename="invoices-ledger-records"
            title="Invoicing & Cash Collection"
            subtitle="Enterprise Billing & Tax Invoices Ledger"
            columns={invoiceExportColumns}
            rows={invoices}
          />
          <button
            onClick={() => {
              setFormErrors({});
              setServerError(null);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-glow-emerald hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Issue New Invoice</span>
          </button>
        </div>
      </div>

      {/* Summary Analytics Cards with Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 animate-stagger">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium transition-all hover:shadow-premium-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span>Total Invoiced (YTD)</span>
            <MiniSparkline data={[45, 60, 55, 75, 90, 110, 125]} color="blue" width={76} height={28} />
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">{formatCurrency(totalInvoiced)}</div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
            <span>{invoices.length} Invoices generated</span>
            <span className="font-bold text-blue-600">Active Ledger</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium transition-all hover:shadow-premium-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Cash Collected
            </span>
            <MiniSparkline data={[30, 48, 52, 65, 80, 95, 115]} color="emerald" width={76} height={28} />
          </div>
          <div className="text-2xl font-black text-emerald-700 tracking-tight">{formatCurrency(totalCollected)}</div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
            <span>{paidInvoices.length} Settled accounts</span>
            <span className="font-bold text-emerald-600">{collectionRate}% collection rate</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium transition-all hover:shadow-premium-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span className="text-red-600 font-bold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Overdue Invoices
            </span>
            <MiniSparkline data={[10, 8, 12, 14, 9, 6, overdueInvoices.length || 1]} color="rose" width={76} height={28} />
          </div>
          <div className="text-2xl font-black text-red-600 tracking-tight">{formatCurrency(totalOverdue)}</div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
            <span>{overdueInvoices.length} In dunning</span>
            <span className="font-bold text-red-500">Auto Reminders Active</span>
          </div>
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-5">Invoice #</th>
                <th className="py-3.5 px-4">Client Organization</th>
                <th className="py-3.5 px-4">Frequency</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="py-3.5 px-5 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{inv.organization.name}</td>
                  <td className="py-3.5 px-4">
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold">
                      {inv.recurringFrequency}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 font-medium">{formatDate(inv.dueDate)}</td>
                  <td className="py-3.5 px-4 font-black text-slate-900">{formatCurrency(inv.totalAmount)}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : inv.status === 'OVERDUE'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingInvoice(inv as any)}
                        className="bg-slate-100 hover:bg-slate-200/90 text-slate-700 font-bold text-[10px] px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        title="View Tax Invoice & Payment Receipt"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>View / PDF</span>
                      </button>

                      {inv.status !== 'PAID' ? (
                        <button
                          onClick={() => handleMarkPaid(inv.id, inv.invoiceNumber)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg transition-colors cursor-pointer shadow-2xs"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-emerald-700 text-[11px] font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Settled
                        </span>
                      )}

                      <button
                        onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                        title="Delete invoice"
                        className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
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
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel="Issue New Retainer / Invoice"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                Issue New Retainer / Invoice
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-4 text-xs">
              {serverError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {serverError}
                </div>
              )}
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
                  Invoice Description
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={description}
                  aria-invalid={Boolean(formErrors.description)}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (formErrors.description) setFormErrors((p) => ({ ...p, description: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium ${
                    formErrors.description ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={formErrors.description} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Subtotal Amount (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={amount}
                    aria-invalid={Boolean(formErrors.amount)}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (formErrors.amount) setFormErrors((p) => ({ ...p, amount: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      formErrors.amount ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={formErrors.amount} />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Billing Frequency
                    <RequiredMark />
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium"
                  >
                    <option value="MONTHLY">Monthly Retainer</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="ANNUAL">Annual License</option>
                    <option value="NONE">One-Time Milestone</option>
                  </select>
                </div>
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
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-glow-emerald flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Issue Invoice
                </button>
              </div>
            </form>
      </Modal>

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
