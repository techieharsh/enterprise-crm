'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { DigitalSignaturePad } from './DigitalSignaturePad';
import { SignedCertificateModal } from './SignedCertificateModal';
import { Modal } from '@/components/ui/Modal';
import { validateContractForm, validateSignContractForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { 
  FileText, 
  Plus, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  PenTool, 
  X, 
  Loader2, 
  ShieldCheck,
  Award,
  Filter,
  Eye,
  FileCheck2
} from 'lucide-react';

interface Contract {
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

interface ContractsClientProps {
  initialContracts: Contract[];
  organizations: ClientOption[];
}

export function ContractsClient({ initialContracts, organizations }: ContractsClientProps) {
  const router = useRouter();
  const [contracts, setContracts] = useState<Contract[]>(initialContracts);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [signingDoc, setSigningDoc] = useState<Contract | null>(null);
  const [viewingDoc, setViewingDoc] = useState<Contract | null>(null);

  // Signing State
  const [signerName, setSignerName] = useState('Alex Vance');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [legalAgreementChecked, setLegalAgreementChecked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create Form State
  const [docType, setDocType] = useState<'PROPOSAL' | 'NOC' | 'MSA' | 'SOW'>('PROPOSAL');
  const [title, setTitle] = useState('Enterprise Cloud Migration Proposal');
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [value, setValue] = useState('65000');
  const [content, setContent] = useState(
    'Scope of Work Proposal detailing deliverables, technical milestones, architecture review, and payment schedule.'
  );
  const [createErrors, setCreateErrors] = useState<FieldErrors<'docType' | 'value' | 'organizationId' | 'title' | 'content'>>({});
  const [createServerError, setCreateServerError] = useState<string | null>(null);
  const [signErrors, setSignErrors] = useState<FieldErrors<'signerName' | 'legalAgreementChecked'>>({});
  const [signServerError, setSignServerError] = useState<string | null>(null);

  const openCreateModal = (type: 'PROPOSAL' | 'NOC' | 'MSA') => {
    setCreateErrors({});
    setCreateServerError(null);
    setDocType(type);
    if (type === 'PROPOSAL') {
      setTitle('Strategic Scope of Work & Commercial Proposal');
      setValue('75000');
      setContent('Commercial Scope of Work Proposal outlining technical deliverables, investment schedule, and acceptance criteria.');
    } else if (type === 'NOC') {
      setTitle('Certificate of No Objection & Complete Clearance');
      setValue('0');
      setContent('This No Objection Certificate (NOC) formally certifies that all financial, contractual, and operational requirements have been fully satisfied with zero outstanding liabilities.');
    } else {
      setTitle('Master Services Agreement & SLA');
      setValue('120000');
      setContent('Standard Master Services Agreement covering intellectual property covenants, warranty, and indemnification.');
    }
    setShowCreateModal(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateServerError(null);
    const errs = validateContractForm({ docType, value, organizationId: orgId, title, content });
    setCreateErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          organizationId: orgId,
          contractType: docType,
          value: parseFloat(value) || 0,
          content: content.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create document');

      setContracts((prev) => [data.contract, ...prev]);
      setShowCreateModal(false);
      setCreateErrors({});
      setCreateServerError(null);
      setToast(`Drafted ${data.contract.contractType} (${data.contract.contractNumber}) successfully!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setCreateServerError(err.message || 'Error creating document');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signingDoc) return;
    setSignServerError(null);
    const errs = validateSignContractForm({ signerName, legalAgreementChecked });
    setSignErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: signingDoc.id,
          action: 'SIGN',
          signerName: signerName.trim(),
          signatureDataUrl: signatureDataUrl || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sign document');

      setContracts((prev) =>
        prev.map((c) => (c.id === signingDoc.id ? data.contract : c))
      );
      setSigningDoc(null);
      setSignErrors({});
      setSignServerError(null);
      setToast(`${data.contract.contractType} ${data.contract.contractNumber} digitally signed & executed!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setSignServerError(err.message || 'Error executing digital signature');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, num: string) => {
    if (!confirm(`Delete document ${num}?`)) return;

    try {
      const res = await fetch(`/api/contracts?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');

      setContracts((prev) => prev.filter((c) => c.id !== id));
      setToast(`Deleted document ${num}`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting');
    }
  };

  const filteredContracts = contracts.filter((c) => {
    if (filterType === 'ALL') return true;
    if (filterType === 'PROPOSAL') return c.contractType === 'PROPOSAL';
    if (filterType === 'NOC') return c.contractType === 'NOC';
    if (filterType === 'AGREEMENT') return c.contractType !== 'PROPOSAL' && c.contractType !== 'NOC';
    return true;
  });

  const contractExportColumns: ExportColumn<Contract>[] = useMemo(
    () => [
      { header: 'Doc #', accessor: (c) => c.contractNumber, widthWeight: 1.2 },
      { header: 'Type', accessor: (c) => c.contractType, widthWeight: 1.0 },
      { header: 'Title', accessor: (c) => c.title, widthWeight: 2.2 },
      { header: 'Client Organization', accessor: (c) => c.organization?.name || '-', widthWeight: 1.7 },
      {
        header: 'Value',
        accessor: (c) => (c.value > 0 ? formatExportCurrency(c.value) : 'N/A'),
        widthWeight: 1.1,
        align: 'right',
      },
      { header: 'Status', accessor: (c) => c.status, widthWeight: 1.0 },
      { header: 'Signed By', accessor: (c) => c.signedByName || '-', widthWeight: 1.3 },
      {
        header: 'Effective / Signed Date',
        accessor: (c) => formatExportDate(c.signedAt || c.effectiveDate),
        widthWeight: 1.2,
      },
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
          <span className="text-[10px] text-emerald-600">Saved to Database & Audit Trail</span>
        </div>
      )}

      {/* Header and Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            Proposals, NOCs & Digital E-Signatures
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create proposals, issue No Objection Certificates (NOC), and execute legally-binding digital signatures
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExportRecordsMenu
            filename="contracts-proposals-records"
            title="Proposals, NOCs & Contracts"
            subtitle={`Filter: ${filterType}`}
            columns={contractExportColumns}
            rows={filteredContracts}
          />
          <button
            onClick={() => openCreateModal('PROPOSAL')}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>+ Draft Proposal</span>
          </button>

          <button
            onClick={() => openCreateModal('NOC')}
            className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Award className="w-4 h-4" />
            <span>+ Issue NOC Certificate</span>
          </button>

          <button
            onClick={() => openCreateModal('MSA')}
            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Agreement (MSA)</span>
          </button>
        </div>
      </div>

      {/* Document Type Tabs Filter */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-xs flex items-center gap-1 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setFilterType('ALL')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            filterType === 'ALL'
              ? 'bg-indigo-50 text-indigo-700 font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Documents ({contracts.length})
        </button>

        <button
          onClick={() => setFilterType('PROPOSAL')}
          className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
            filterType === 'PROPOSAL'
              ? 'bg-blue-50 text-blue-700 font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          Proposals ({contracts.filter((c) => c.contractType === 'PROPOSAL').length})
        </button>

        <button
          onClick={() => setFilterType('NOC')}
          className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
            filterType === 'NOC'
              ? 'bg-purple-50 text-purple-700 font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          NOC Certificates ({contracts.filter((c) => c.contractType === 'NOC').length})
        </button>

        <button
          onClick={() => setFilterType('AGREEMENT')}
          className={`px-3 py-1.5 rounded-lg transition-all ${
            filterType === 'AGREEMENT'
              ? 'bg-slate-100 text-slate-800 font-bold'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          Contracts & MSAs ({contracts.filter((c) => c.contractType !== 'PROPOSAL' && c.contractType !== 'NOC').length})
        </button>
      </div>

      {/* Documents Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Document Type</th>
                <th className="py-3 px-4">Title & Reference #</th>
                <th className="py-3 px-4">Client Organization</th>
                <th className="py-3 px-4">Value</th>
                <th className="py-3 px-4">Effective Date</th>
                <th className="py-3 px-4">Signature Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No documents matching selected filter.
                  </td>
                </tr>
              ) : (
                filteredContracts.map((c) => {
                  const isSigned = c.status === 'SIGNED';
                  const isNoc = c.contractType === 'NOC';
                  const isProposal = c.contractType === 'PROPOSAL';

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                            isNoc
                              ? 'bg-purple-100 text-purple-700'
                              : isProposal
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {c.contractType}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.title}</div>
                        <div className="text-[10px] font-mono text-slate-400">{c.contractNumber}</div>
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-900">
                        {c.organization.name}
                      </td>

                      <td className="py-3 px-4 font-bold text-slate-900">
                        {c.value > 0 ? formatCurrency(c.value) : <span className="text-slate-400 font-normal">N/A</span>}
                      </td>

                      <td className="py-3 px-4 text-slate-500">
                        {formatDate(c.signedAt || c.effectiveDate)}
                      </td>

                      {/* Signature Column */}
                      <td className="py-3 px-4">
                        {isSigned ? (
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-700 font-medium flex items-center gap-1 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Signed by {c.signedByName || 'Authorized Signer'}
                            </span>
                            <button
                              onClick={() => setViewingDoc(c)}
                              className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              View Cert
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setSigningDoc(c);
                              setSignerName('Alex Vance');
                              setSignatureDataUrl('');
                            }}
                            className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5 text-amber-600" />
                            {isProposal ? 'Sign Proposal' : isNoc ? 'Sign & Issue NOC' : 'Review & E-Sign'}
                          </button>
                        )}
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isSigned
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {c.status}
                          </span>
                          <button
                            onClick={() => handleDelete(c.id, c.contractNumber)}
                            title="Delete document"
                            className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE PROPOSAL / NOC MODAL */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabel="Draft New Document"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>Draft New {docType === 'NOC' ? 'No Objection Certificate (NOC)' : docType === 'PROPOSAL' ? 'Commercial Proposal' : 'Contract'}</span>
              </h2>
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-3 text-xs">
              {createServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {createServerError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Document Type
                    <RequiredMark />
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  >
                    <option value="PROPOSAL">Commercial Proposal</option>
                    <option value="NOC">No Objection Certificate (NOC)</option>
                    <option value="MSA">Master Services Agreement (MSA)</option>
                    <option value="SOW">Statement of Work (SOW)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {docType === 'NOC' ? 'Reference Fee / Value (₹)' : 'Proposal Value (₹)'}
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={value}
                    aria-invalid={Boolean(createErrors.value)}
                    onChange={(e) => {
                      setValue(e.target.value);
                      if (createErrors.value) setCreateErrors((p) => ({ ...p, value: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 font-semibold ${
                      createErrors.value ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={createErrors.value} />
                </div>
              </div>

              {/* Searchable Client Selector */}
              <div>
                <SearchableClientSelect
                  label="Target Client Organization"
                  clients={organizations}
                  value={orgId}
                  onChange={(id) => {
                    setOrgId(id);
                    if (createErrors.organizationId) setCreateErrors((p) => ({ ...p, organizationId: undefined }));
                  }}
                  required
                />
                <FormFieldError message={createErrors.organizationId} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Document Title
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={title}
                  aria-invalid={Boolean(createErrors.title)}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (createErrors.title) setCreateErrors((p) => ({ ...p, title: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white ${
                    createErrors.title ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={createErrors.title} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {docType === 'NOC' ? 'Certification & Clearance Declaration' : 'Proposal Scope & Acceptance Terms'}
                  <RequiredMark />
                </label>
                <textarea
                  rows={4}
                  value={content}
                  aria-invalid={Boolean(createErrors.content)}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (createErrors.content) setCreateErrors((p) => ({ ...p, content: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-slate-800 bg-slate-50 focus:bg-white leading-relaxed ${
                    createErrors.content ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={createErrors.content} />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save & Issue Document
                </button>
              </div>
            </form>
      </Modal>

      {/* DIGITAL SIGNATURE CANVAS EXECUTION MODAL */}
      <Modal
        isOpen={Boolean(signingDoc)}
        onClose={() => setSigningDoc(null)}
        ariaLabel="Digital Signature Execution"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
        {signingDoc && (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <PenTool className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900">
                    Digital Signature Execution
                  </h2>
                  <p className="text-[11px] text-slate-500 truncate">
                    {signingDoc.contractType}: {signingDoc.contractNumber} • {signingDoc.organization.name}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setSigningDoc(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Document Summary Card */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs text-slate-700 space-y-1.5">
              <div className="font-bold text-slate-900 text-sm">{signingDoc.title}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-wrap max-h-28 overflow-y-auto pr-1">
                {signingDoc.content}
              </p>
              {signingDoc.value > 0 && (
                <div className="font-bold text-emerald-700 pt-1">
                  Total Financial Value: {formatCurrency(signingDoc.value)}
                </div>
              )}
            </div>

            <form noValidate onSubmit={handleSignDocument} className="space-y-4 text-xs">
              {signServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {signServerError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Signer Legal Name
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={signerName}
                  aria-invalid={Boolean(signErrors.signerName)}
                  onChange={(e) => {
                    setSignerName(e.target.value);
                    if (signErrors.signerName) setSignErrors((p) => ({ ...p, signerName: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-slate-900 font-semibold bg-white focus:outline-none focus:ring-2 ${
                    signErrors.signerName ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-emerald-500/20'
                  }`}
                />
                <FormFieldError message={signErrors.signerName} />
              </div>

              {/* Real Interactive Drawing Canvas */}
              <DigitalSignaturePad
                signerName={signerName}
                onSignerNameChange={setSignerName}
                onSignatureCapture={setSignatureDataUrl}
              />

              {/* Legal Confirmation Checkbox */}
              <div>
                <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
                  <input
                    type="checkbox"
                    id="legalConfirm"
                    checked={legalAgreementChecked}
                    onChange={(e) => {
                      setLegalAgreementChecked(e.target.checked);
                      if (signErrors.legalAgreementChecked) {
                        setSignErrors((p) => ({ ...p, legalAgreementChecked: undefined }));
                      }
                    }}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="legalConfirm" className="cursor-pointer">
                    I certify that I am authorized to digitally sign and execute this{' '}
                    <span className="font-bold text-slate-800">{signingDoc.contractType}</span> with full legal enforceability under electronic signature regulations.
                    <RequiredMark />
                  </label>
                </div>
                <FormFieldError message={signErrors.legalAgreementChecked} />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSigningDoc(null)}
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
                  <span>Sign & Execute Document</span>
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      {/* VIEW SIGNED CERTIFICATE MODAL */}
      {viewingDoc && (
        <SignedCertificateModal
          document={viewingDoc as any}
          onClose={() => setViewingDoc(null)}
        />
      )}
    </div>
  );
}
