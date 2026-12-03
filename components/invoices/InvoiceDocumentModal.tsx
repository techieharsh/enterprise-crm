'use client';

import React from 'react';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  Printer,
  Download,
  X,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Receipt,
  CreditCard
} from 'lucide-react';

export interface InvoiceItemData {
  id?: string;
  description: string;
  quantity?: number;
  unitPrice?: number;
  amount?: number;
  itemType?: string;
}

export interface PaymentData {
  id?: string;
  amount: number;
  paymentMethod: string;
  transactionRef?: string | null;
  status: string;
  paymentDate: string | Date;
}

export interface InvoiceDocument {
  id: string;
  invoiceNumber: string;
  organization: {
    id: string;
    name: string;
    city?: string | null;
    country?: string | null;
    domain?: string | null;
  };
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  status: string;
  recurringFrequency: string;
  issueDate: string | Date;
  dueDate: string | Date;
  paidAt?: string | Date | null;
  notes?: string | null;
  items?: InvoiceItemData[];
  payments?: PaymentData[];
}

interface InvoiceDocumentModalProps {
  invoice: InvoiceDocument;
  onClose: () => void;
}

export function InvoiceDocumentModal({ invoice, onClose }: InvoiceDocumentModalProps) {
  const isPaid = invoice.status === 'PAID';
  const isOverdue = invoice.status === 'OVERDUE';

  React.useEffect(() => {
    document.body.classList.add('invoice-modal-open');
    return () => {
      document.body.classList.remove('invoice-modal-open');
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  // Determine line items
  const items = (invoice.items && invoice.items.length > 0)
    ? invoice.items
    : [
        {
          id: 'item_default',
          description: `Enterprise Professional Retainer & Cloud SLA Services (${invoice.recurringFrequency})`,
          quantity: 1,
          unitPrice: invoice.subtotal || invoice.totalAmount,
          amount: invoice.subtotal || invoice.totalAmount,
          itemType: 'SERVICE',
        },
      ];

  const payment = invoice.payments && invoice.payments.length > 0 ? invoice.payments[0] : null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static animate-modal-backdrop">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-8 print:my-0 print:border-none print:shadow-none print:max-w-none print:w-full print:p-8 animate-modal-content">
        
        {/* Top Control Bar - Hidden during printing */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 print:hidden">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 ${
                isPaid
                  ? 'bg-emerald-100 text-emerald-800'
                  : isOverdue
                  ? 'bg-red-100 text-red-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  TAX INVOICE & PAYMENT RECEIPT (SETTLED)
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  TAX INVOICE (PAYMENT DUE)
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Download PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="space-y-6 bg-white" id="invoice-printable-sheet">
          {/* Header Branding */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-3 text-emerald-800 font-black text-xl tracking-tight">
                <img
                  src="/tishha-logo.jpg"
                  alt="Tishha Consultants LLP"
                  className="w-11 h-11 rounded-full object-cover border border-slate-200 bg-white shrink-0"
                />
                <span>TISHHA CONSULTANTS LLP</span>
              </div>
              <div className="text-slate-500 text-xs mt-1.5 space-y-0.5">
                <p>Healthcare &amp; Hospital Consultancy Services</p>
                <p>Cyber City Technology Park, Level 4, Tower B</p>
                <p>Bareilly, Uttar Pradesh - 243001, India</p>
                <p className="font-mono text-slate-700">GSTIN: 09AAACE1234F1Z8 • PAN: AAACE1234F</p>
              </div>
            </div>

            <div className="sm:text-right">
              <div className="text-2xl font-black text-slate-900 tracking-tight font-mono">
                {invoice.invoiceNumber}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                <span className="font-semibold text-slate-700">Issue Date:</span>{' '}
                {formatDate(invoice.issueDate)}
              </div>
              <div className="text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Payment Due:</span>{' '}
                {formatDate(invoice.dueDate)}
              </div>

              {/* Stamp Badge */}
              <div className="mt-3 inline-block">
                {isPaid ? (
                  <div className="border-2 border-emerald-600 bg-emerald-50 text-emerald-800 px-3 py-1 rounded-lg text-xs font-black tracking-wider uppercase flex items-center gap-1.5 rotate-[-2deg]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    PAID & SETTLED
                  </div>
                ) : isOverdue ? (
                  <div className="border-2 border-red-600 bg-red-50 text-red-800 px-3 py-1 rounded-lg text-xs font-black tracking-wider uppercase">
                    OVERDUE PAYMENT
                  </div>
                ) : (
                  <div className="border-2 border-blue-600 bg-blue-50 text-blue-800 px-3 py-1 rounded-lg text-xs font-black tracking-wider uppercase">
                    PAYMENT PENDING
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Billed To Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Billed To (Client Account)
              </span>
              <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-600" />
                {invoice.organization.name}
              </div>
              <div className="text-slate-600 mt-1">
                {invoice.organization.city ? `${invoice.organization.city}, ` : ''}
                {invoice.organization.country || 'India'}
              </div>
              {invoice.organization.domain && (
                <div className="text-slate-500 text-[11px] font-mono mt-0.5">
                  Web: {invoice.organization.domain}
                </div>
              )}
            </div>

            <div className="sm:text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Billing Cycle & Terms
              </span>
              <div className="font-semibold text-slate-800">
                Frequency: {invoice.recurringFrequency}
              </div>
              <div className="text-slate-600 mt-0.5">
                Terms: Net 30 Days from invoice issuance
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">
                Payment Channel: Online / NEFT / IMPS / Stripe
              </div>
            </div>
          </div>

          {/* Itemized Deliverables Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Description of Service / Deliverable</th>
                  <th className="py-2.5 px-4 text-center">Qty</th>
                  <th className="py-2.5 px-4 text-right">Unit Rate (₹)</th>
                  <th className="py-2.5 px-4 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {items.map((it, idx) => (
                  <tr key={it.id || idx} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-mono text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{it.description}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        HSN / SAC: 998314 (Information Technology Software Services)
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-medium">{it.quantity || 1}</td>
                    <td className="py-3 px-4 text-right font-mono">
                      {formatCurrency(it.unitPrice || it.amount || invoice.subtotal || invoice.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                      {formatCurrency(it.amount || invoice.subtotal || invoice.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Calculation */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-2">
            <div className="text-xs text-slate-500 space-y-1 sm:max-w-xs">
              <span className="font-bold text-slate-700 block">Payment Notes & Bank Coordinates:</span>
              <p>Bank: HDFC Bank Ltd • Current A/C: 50200012345678</p>
              <p>IFSC Code: HDFC0001234 • Branch: Bareilly Civil Lines</p>
              <p>UPI ID: enterprisecrm@hdfcbank</p>
            </div>

            <div className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(invoice.subtotal || invoice.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 border-b border-slate-100">
                <span>Integrated GST (18%):</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(invoice.taxAmount || Math.round((invoice.subtotal || invoice.totalAmount) * 0.18))}
                </span>
              </div>
              <div className="flex justify-between py-2 text-base font-black text-slate-900 border-b border-slate-200">
                <span>Total Invoice Value:</span>
                <span className="text-emerald-700 font-mono">
                  {formatCurrency(invoice.totalAmount)}
                </span>
              </div>

              {/* Settlement Confirmation if Paid */}
              {isPaid && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 mt-2 space-y-1">
                  <div className="flex justify-between font-bold text-emerald-800">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Amount Paid:
                    </span>
                    <span className="font-mono">{formatCurrency(invoice.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-emerald-700">
                    <span>Balance Due:</span>
                    <span className="font-mono font-bold">₹0</span>
                  </div>
                  {payment && (
                    <div className="text-[10px] text-emerald-700/80 pt-1 border-t border-emerald-200/60 font-mono">
                      Ref: {payment.transactionRef || `tx_${invoice.id.substring(0, 8)}`} • Method:{' '}
                      {payment.paymentMethod}
                    </div>
                  )}
                  {invoice.paidAt && (
                    <div className="text-[10px] text-emerald-700/80 font-mono">
                      Settled Date: {formatDate(invoice.paidAt)}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Authorized Signatory Footer */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Electronically generated tax invoice under Indian Information Technology Act, 2000.</span>
            </div>
            <div className="text-center sm:text-right">
              <div className="font-serif italic font-bold text-slate-800 text-sm">Harvesh / Auth Signatory</div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Authorized Officer</div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Close Button - Hidden during print */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-100 print:hidden">
          <button
            onClick={handlePrint}
            className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Save / Print PDF</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            Close Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
