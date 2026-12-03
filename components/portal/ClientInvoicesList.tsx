'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { CreditCard, CheckCircle2, ShieldCheck, X, Loader2, Lock, FileText, Printer, Download } from 'lucide-react';
import { InvoiceDocumentModal, InvoiceDocument } from '@/components/invoices/InvoiceDocumentModal';
import { Modal } from '@/components/ui/Modal';
import { validateStripePaymentForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';

interface Invoice {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  status: string;
  issueDate: string | Date;
  dueDate: string | Date;
  items: { id: string; description: string }[];
}

interface ClientInvoicesListProps {
  initialInvoices: Invoice[];
  orgName: string;
}

export function ClientInvoicesList({ initialInvoices, orgName }: ClientInvoicesListProps) {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceDocument | null>(null);
  const [cardholderName, setCardholderName] = useState('John Smith (Apex Technologies)');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');
  const [payErrors, setPayErrors] = useState<FieldErrors<'cardholderName' | 'cardNumber' | 'cardExpiry' | 'cardCvc'>>({});

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const payId = params.get('payInvoiceId');
      if (payId) {
        const target = invoices.find((inv) => inv.id === payId);
        if (target && target.status !== 'PAID') {
          setPayingInvoice(target);
        }
      }
    }
  }, [invoices]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    const errs = validateStripePaymentForm({ cardholderName, cardNumber, cardExpiry, cardCvc });
    setPayErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: payingInvoice.id,
          status: 'PAID',
          paymentMethod: 'STRIPE_CLIENT_CHECKOUT',
        }),
      });

      if (!res.ok) throw new Error('Payment processing failed');

      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === payingInvoice.id ? { ...inv, status: 'PAID' } : inv
        )
      );

      setPayingInvoice(null);
      setToast(`Payment of ${formatCurrency(payingInvoice.totalAmount)} received via Stripe!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setToast(err.message || 'Payment processing error. Please try again.');
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const portalInvoiceColumns: ExportColumn<Invoice>[] = useMemo(
    () => [
      { header: 'Invoice #', accessor: (inv) => inv.invoiceNumber, widthWeight: 1.3 },
      {
        header: 'Line Items',
        accessor: (inv) => inv.items.map((it) => it.description).join('; ') || '-',
        widthWeight: 2.5,
      },
      { header: 'Issue Date', accessor: (inv) => formatExportDate(inv.issueDate), widthWeight: 1.1 },
      { header: 'Due Date', accessor: (inv) => formatExportDate(inv.dueDate), widthWeight: 1.1 },
      {
        header: 'Total Amount',
        accessor: (inv) => formatExportCurrency(inv.totalAmount),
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
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600">Reconciled in Billing & Accounts</span>
        </div>
      )}

      {/* Printable Statement Letterhead (Visible ONLY during print) */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <img
              src="/tishha-logo.jpg"
              alt="Tishha Consultants LLP"
              className="w-11 h-11 rounded-full object-cover border border-slate-200 bg-white"
            />
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                TISHHA CONSULTANTS LLP
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                An Excellency In Healthcare &amp; Hospital Consultancy
              </p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                GSTIN: 09AAACE1234F1Z8 • Bareilly, UP - 243001, India
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-md uppercase tracking-wider">
              Client Account Statement
            </span>
            <div className="text-base font-bold text-slate-900 mt-2">{orgName}</div>
            <div className="text-xs text-slate-500 mt-0.5">Statement Date: {formatDate(new Date())}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-600" />
            Billing & Invoices ({orgName})
          </h1>
          <p className="text-xs text-slate-500 mt-1 print:hidden">
            Review itemized statements, pay balances with Stripe, and download payment receipts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto print:hidden">
          <ExportRecordsMenu
            filename={`${orgName}-invoices-statement`}
            title={`Billing & Invoices - ${orgName}`}
            subtitle="Client Account Statement"
            columns={portalInvoiceColumns}
            rows={invoices}
          />
          <button
            onClick={() => window.print()}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Statement</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Line Items</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right print:hidden">Payment</th>
                <th className="py-3 px-4 text-right hidden print:table-cell">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="py-3 px-4">
                    {inv.items.map((it) => (
                      <div key={it.id} className="text-slate-800 font-medium">
                        {it.description}
                      </div>
                    ))}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{formatDate(inv.issueDate)}</td>
                  <td className="py-3 px-4 text-slate-500">{formatDate(inv.dueDate)}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                        }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right print:hidden">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() =>
                          setViewingInvoice({
                            ...(inv as any),
                            organization: (inv as any).organization || { id: '', name: orgName },
                          })
                        }
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[10px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        title={inv.status === 'PAID' ? 'Download Official Payment Receipt' : 'View Tax Invoice'}
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        <span>{inv.status === 'PAID' ? 'Receipt / PDF' : 'View / PDF'}</span>
                      </button>

                      {inv.status !== 'PAID' ? (
                        <button
                          onClick={() => {
                            setPayErrors({});
                            setPayingInvoice(inv);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-3.5 py-1.5 rounded-lg shadow-xs transition-all cursor-pointer"
                        >
                          Pay with Card / ACH
                        </button>
                      ) : (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Settled
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right hidden print:table-cell font-bold text-slate-900">
                    {inv.status === 'PAID' ? 'Settled (Stripe)' : 'Payment Due'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statement Footer for Print */}
      <div className="hidden print:block mt-8 pt-4 border-t border-slate-300 text-xs text-slate-500">
        <div className="flex justify-between items-end">
          <div>
            <p className="font-semibold text-slate-700">Thank you for your business!</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              This document is an official computer-generated account statement issued by Tishha Consultants LLP.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-mono text-slate-400">Statement Reference: STM-{orgName.slice(0, 3).toUpperCase()}-{new Date().getFullYear()}</p>
          </div>
        </div>
      </div>

      {/* STRIPE PAYMENT MODAL */}
      <Modal
        isOpen={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        ariaLabel="Secure Stripe Checkout"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
        {payingInvoice && (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Secure Stripe Checkout</h2>
                  <p className="text-[11px] text-slate-500">{payingInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button type="button" onClick={() => setPayingInvoice(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
              <div className="text-xs text-slate-500">Amount Due</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {formatCurrency(payingInvoice.totalAmount)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Payable to Enterprise Service Co.</div>
            </div>

            <form noValidate onSubmit={handlePay} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Cardholder Name
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={cardholderName}
                  aria-invalid={Boolean(payErrors.cardholderName)}
                  onChange={(e) => {
                    setCardholderName(e.target.value);
                    if (payErrors.cardholderName) setPayErrors((p) => ({ ...p, cardholderName: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-white ${
                    payErrors.cardholderName ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={payErrors.cardholderName} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Card Details
                  <RequiredMark />
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={cardNumber}
                    aria-invalid={Boolean(payErrors.cardNumber)}
                    onChange={(e) => {
                      setCardNumber(e.target.value);
                      if (payErrors.cardNumber) setPayErrors((p) => ({ ...p, cardNumber: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-slate-800 font-mono bg-white ${
                      payErrors.cardNumber ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <FormFieldError message={payErrors.cardNumber} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Expiry (MM/YY)
                    <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    placeholder="MM/YY"
                    aria-invalid={Boolean(payErrors.cardExpiry)}
                    onChange={(e) => {
                      setCardExpiry(e.target.value);
                      if (payErrors.cardExpiry) setPayErrors((p) => ({ ...p, cardExpiry: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-slate-800 font-mono bg-white ${
                      payErrors.cardExpiry ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={payErrors.cardExpiry} />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    CVC
                    <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={cardCvc}
                    placeholder="CVC"
                    aria-invalid={Boolean(payErrors.cardCvc)}
                    onChange={(e) => {
                      setCardCvc(e.target.value);
                      if (payErrors.cardCvc) setPayErrors((p) => ({ ...p, cardCvc: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-slate-800 font-mono bg-white ${
                      payErrors.cardCvc ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={payErrors.cardCvc} />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm & Pay {formatCurrency(payingInvoice.totalAmount)}
                </button>
              </div>
            </form>
          </>
        )}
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
