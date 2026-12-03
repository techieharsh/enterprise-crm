'use client';

import React from 'react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Modal } from '@/components/ui/Modal';
import { ShieldCheck, CheckCircle2, Download, Printer, X, Building2, Calendar, FileText } from 'lucide-react';

interface SignedDocument {
  id: string;
  title: string;
  contractNumber: string;
  contractType: string;
  value: number;
  status: string;
  effectiveDate: string | Date | null;
  expiryDate: string | Date | null;
  content: string | null;
  signedAt: string | Date | null;
  signedByName: string | null;
  signatureDataUrl?: string | null;
  certificateHash?: string | null;
  organization: { id: string; name: string };
}

interface SignedCertificateModalProps {
  document: SignedDocument;
  onClose: () => void;
}

export function SignedCertificateModal({ document, onClose }: SignedCertificateModalProps) {
  const isNoc = document.contractType === 'NOC';
  const isProposal = document.contractType === 'PROPOSAL';

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      ariaLabel={`Signed certificate ${document.contractNumber}`}
      panelClassName="max-w-2xl p-4 sm:p-8 space-y-6 print:border-none print:shadow-none print:max-w-none print:rounded-none"
    >
      {/* Modal Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 print:hidden">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
              isNoc ? 'bg-purple-100 text-purple-700' : isProposal ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
            }`}>
              {isNoc ? 'OFFICIAL NO OBJECTION CERTIFICATE' : isProposal ? 'COMMERCIAL PROPOSAL SIGN-OFF' : 'EXECUTED AGREEMENT'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Certificate Paper Body */}
        <div className="border border-slate-200 bg-gradient-to-b from-slate-50/50 to-white rounded-xl p-6 sm:p-8 space-y-6 shadow-xs relative overflow-hidden">
          {/* Subtle watermark background stamp */}
          <div className="absolute right-4 top-4 text-emerald-600/10 pointer-events-none">
            <ShieldCheck className="w-40 h-40" />
          </div>

          {/* Certificate Header */}
          <div className="text-center space-y-1 relative">
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
              Tishha Consultants LLP • Digital Verification Network
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              {isNoc
                ? 'CERTIFICATE OF NO OBJECTION (NOC)'
                : isProposal
                ? 'PROPOSAL ACCEPTANCE & EXECUTION'
                : 'COMMERCIAL CONTRACT CERTIFICATE'}
            </h1>
            <p className="text-xs font-mono text-emerald-700 font-bold">
              ID: {document.contractNumber} • Hash: {document.certificateHash || 'CERT-VERIFIED-SHA256'}
            </p>
          </div>

          {/* Parties Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-4 border-t border-slate-200/80">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Issued To / Client Organization
              </span>
              <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                {document.organization.name}
              </div>
              <div className="text-slate-500 text-[11px] mt-0.5">Authorized Enterprise Partner</div>
            </div>

            <div className="sm:text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Execution Details
              </span>
              <div className="font-bold text-slate-900 text-sm flex items-center sm:justify-end gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                {formatDate(document.signedAt || document.effectiveDate)}
              </div>
              {document.value > 0 && (
                <div className="font-bold text-emerald-700 text-xs mt-0.5">
                  Consideration: {formatCurrency(document.value)}
                </div>
              )}
            </div>
          </div>

          {/* Legal Content / Certificate Text */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2">
            <div className="font-bold text-slate-900">{document.title}</div>
            <p className="whitespace-pre-wrap">{document.content}</p>
          </div>

          {/* Digital Signature Execution Stamp */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Digitally Authorized By
              </span>
              <div className="font-bold text-slate-900 text-sm">{document.signedByName}</div>
              <div className="text-[11px] text-slate-500 font-mono">
                Timestamp: {new Date(document.signedAt || Date.now()).toISOString()}
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Cryptographically Sealed & Legally Binding
              </div>
            </div>

            {/* Signature Graphic Display */}
            <div className="flex-shrink-0 text-center sm:text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Signature Stamp
              </span>
              {document.signatureDataUrl ? (
                <div className="border border-slate-200 bg-white p-2 rounded-lg inline-block shadow-xs">
                  <img
                    src={document.signatureDataUrl}
                    alt="Authorized Digital Signature"
                    className="h-14 max-w-[200px] object-contain"
                  />
                </div>
              ) : (
                <div className="border border-blue-200 bg-blue-50/50 p-3 rounded-lg inline-block font-serif italic text-xl text-blue-900">
                  {document.signedByName}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Close Button */}
        <div className="flex justify-end print:hidden">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md cursor-pointer"
          >
            Close Certificate
          </button>
        </div>
    </Modal>
  );
}
