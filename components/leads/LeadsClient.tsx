'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Modal } from '@/components/ui/Modal';
import { validateLeadForm, validateConvertLeadForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { LEAD_SOURCES, LEAD_SOURCE_LABELS, LEAD_STATUSES, LeadSource } from '@/lib/leads';
import {
  Target,
  Plus,
  Search,
  ArrowRightCircle,
  Edit3,
  Trash2,
  Loader2,
  CheckCircle2,
  X,
  TrendingUp,
  Award,
  Layers,
  Mail,
  Phone,
} from 'lucide-react';

export interface LeadRecord {
  id: string;
  title: string;
  company: string;
  contactName: string;
  email: string;
  phone: string | null;
  source: string;
  status: string;
  estimatedValue: number;
  notes: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

interface LeadsClientProps {
  initialLeads: LeadRecord[];
}

const STATUS_BADGE_CLASSES: Record<string, string> = {
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONTACTED: 'bg-amber-50 text-amber-700 border-amber-200',
  QUALIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UNQUALIFIED: 'bg-slate-100 text-slate-600 border-slate-200',
  CONVERTED: 'bg-purple-50 text-purple-700 border-purple-200',
};

const SOURCE_BADGE_CLASSES: Record<string, string> = {
  WEBSITE: 'bg-sky-50 text-sky-700 border-sky-200',
  REFERRAL: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INBOUND: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  OUTBOUND: 'bg-orange-50 text-orange-700 border-orange-200',
  CAMPAIGN: 'bg-pink-50 text-pink-700 border-pink-200',
  SOFTWARE: 'bg-violet-50 text-violet-700 border-violet-200',
  SOCIAL_MEDIA: 'bg-teal-50 text-teal-700 border-teal-200',
};

export function LeadsClient({ initialLeads }: LeadsClientProps) {
  const router = useRouter();
  const [leads, setLeads] = useState<LeadRecord[]>(initialLeads);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');

  const [toast, setToast] = useState<{ message: string; linkHref?: string; linkLabel?: string } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSource, setNewSource] = useState<string>('WEBSITE');
  const [newEstimatedValue, setNewEstimatedValue] = useState('150000');
  const [newNotes, setNewNotes] = useState('');

  // Edit modal state
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editContactName, setEditContactName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSource, setEditSource] = useState('WEBSITE');
  const [editStatus, setEditStatus] = useState('NEW');
  const [editEstimatedValue, setEditEstimatedValue] = useState('0');
  const [editNotes, setEditNotes] = useState('');

  // Convert to Deal modal state
  const [convertingLead, setConvertingLead] = useState<LeadRecord | null>(null);
  const [convertDealTitle, setConvertDealTitle] = useState('');
  const [convertOrgName, setConvertOrgName] = useState('');
  const [convertValue, setConvertValue] = useState('0');
  const [convertDealType, setConvertDealType] = useState('HYBRID_RETAINER');

  const [createErrors, setCreateErrors] = useState<FieldErrors<'title' | 'company' | 'contactName' | 'email' | 'phone' | 'source' | 'estimatedValue'>>({});
  const [createServerError, setCreateServerError] = useState<string | null>(null);
  const [editErrors, setEditErrors] = useState<FieldErrors<'title' | 'company' | 'contactName' | 'email' | 'phone' | 'source' | 'status' | 'estimatedValue'>>({});
  const [editServerError, setEditServerError] = useState<string | null>(null);
  const [convertErrors, setConvertErrors] = useState<FieldErrors<'dealTitle' | 'organizationName' | 'value' | 'dealType'>>({});
  const [convertServerError, setConvertServerError] = useState<string | null>(null);

  const showToast = (message: string, linkHref?: string, linkLabel?: string) => {
    setToast({ message, linkHref, linkLabel });
    setTimeout(() => setToast(null), 5000);
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: leads.length };
    for (const s of LEAD_STATUSES) counts[s] = 0;
    for (const lead of leads) {
      counts[lead.status] = (counts[lead.status] || 0) + 1;
    }
    return counts;
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'ALL' && lead.status !== statusFilter) return false;
      if (sourceFilter !== 'ALL' && lead.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        lead.title.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q) ||
        lead.contactName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter, sourceFilter]);

  const kpis = useMemo(() => {
    const openLeads = leads.filter((l) => l.status !== 'CONVERTED' && l.status !== 'UNQUALIFIED');
    const qualifiedCount = leads.filter((l) => l.status === 'QUALIFIED').length;
    const convertedCount = leads.filter((l) => l.status === 'CONVERTED').length;
    const pipelineValue = openLeads.reduce((sum, l) => sum + (l.estimatedValue || 0), 0);
    return {
      total: leads.length,
      openCount: openLeads.length,
      qualifiedCount,
      convertedCount,
      pipelineValue,
    };
  }, [leads]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateServerError(null);
    const errs = validateLeadForm({
      title: newTitle,
      company: newCompany,
      contactName: newContactName,
      email: newEmail,
      phone: newPhone,
      source: newSource,
      estimatedValue: newEstimatedValue,
    });
    setCreateErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          company: newCompany.trim(),
          contactName: newContactName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim() || null,
          source: newSource,
          estimatedValue: Number(newEstimatedValue) || 0,
          notes: newNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create lead');

      setLeads((prev) => [data.lead, ...prev]);
      setShowCreateModal(false);
      setNewTitle('');
      setNewCompany('');
      setNewContactName('');
      setNewEmail('');
      setNewPhone('');
      setNewSource('WEBSITE');
      setNewEstimatedValue('150000');
      setNewNotes('');
      setCreateErrors({});
      setCreateServerError(null);
      showToast(`Lead "${data.lead.title}" added.`);
      router.refresh();
    } catch (err: any) {
      setCreateServerError(err.message || 'Error creating lead');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickPatch = async (leadId: string, payload: Record<string, any>, toastMsg: string) => {
    setBusyId(leadId);
    try {
      const res = await fetch('/api/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leadId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update lead');

      setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l)));
      showToast(toastMsg);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating lead');
    } finally {
      setBusyId(null);
    }
  };

  const openEditModal = (lead: LeadRecord) => {
    setEditingLead(lead);
    setEditTitle(lead.title);
    setEditCompany(lead.company);
    setEditContactName(lead.contactName);
    setEditEmail(lead.email);
    setEditPhone(lead.phone || '');
    setEditSource(lead.source);
    setEditStatus(lead.status);
    setEditEstimatedValue(String(lead.estimatedValue || 0));
    setEditNotes(lead.notes || '');
    setEditErrors({});
    setEditServerError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    setEditServerError(null);
    const errs = validateLeadForm(
      {
        title: editTitle,
        company: editCompany,
        contactName: editContactName,
        email: editEmail,
        phone: editPhone,
        source: editSource,
        status: editStatus,
        estimatedValue: editEstimatedValue,
      },
      true
    );
    setEditErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingLead.id,
          title: editTitle.trim(),
          company: editCompany.trim(),
          contactName: editContactName.trim(),
          email: editEmail.trim(),
          phone: editPhone.trim() || null,
          source: editSource,
          status: editStatus,
          estimatedValue: Number(editEstimatedValue) || 0,
          notes: editNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save changes');

      setLeads((prev) => prev.map((l) => (l.id === editingLead.id ? data.lead : l)));
      setEditingLead(null);
      setEditErrors({});
      setEditServerError(null);
      showToast(`Updated lead "${data.lead.title}".`);
      router.refresh();
    } catch (err: any) {
      setEditServerError(err.message || 'Error updating lead');
    } finally {
      setSubmitting(false);
    }
  };

  const openConvertModal = (lead: LeadRecord) => {
    setConvertingLead(lead);
    setConvertDealTitle(lead.title);
    setConvertOrgName(lead.company);
    setConvertValue(String(lead.estimatedValue || 0));
    setConvertDealType('HYBRID_RETAINER');
    setConvertErrors({});
    setConvertServerError(null);
  };

  const handleConvertLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingLead) return;
    setConvertServerError(null);
    const errs = validateConvertLeadForm({
      dealTitle: convertDealTitle,
      organizationName: convertOrgName,
      value: convertValue,
      dealType: convertDealType,
    });
    setConvertErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/leads/${convertingLead.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dealTitle: convertDealTitle.trim(),
          organizationName: convertOrgName.trim(),
          value: Number(convertValue) || 0,
          dealType: convertDealType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to convert lead');

      setLeads((prev) => prev.map((l) => (l.id === convertingLead.id ? data.lead : l)));
      setConvertingLead(null);
      setConvertErrors({});
      setConvertServerError(null);
      showToast(
        `Converted "${data.deal.title}" into Client Account "${data.organization.name}" & Deal!`,
        '/deals',
        'View in Deals'
      );
      router.refresh();
    } catch (err: any) {
      setConvertServerError(err.message || 'Error converting lead');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLead = async (lead: LeadRecord) => {
    if (!window.confirm(`Delete lead "${lead.title}" (${lead.company})?`)) return;

    setBusyId(lead.id);
    try {
      const res = await fetch(`/api/leads?id=${encodeURIComponent(lead.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete lead');

      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      showToast(`Deleted lead "${lead.title}".`);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting lead');
    } finally {
      setBusyId(null);
    }
  };

  const leadExportColumns: ExportColumn<LeadRecord>[] = useMemo(
    () => [
      { header: 'Lead Title', accessor: (l) => l.title, widthWeight: 2.2 },
      { header: 'Company', accessor: (l) => l.company, widthWeight: 1.6 },
      { header: 'Contact Name', accessor: (l) => l.contactName, widthWeight: 1.4 },
      { header: 'Email', accessor: (l) => l.email, widthWeight: 1.8 },
      { header: 'Phone', accessor: (l) => l.phone || '-', widthWeight: 1.2 },
      {
        header: 'Source',
        accessor: (l) => LEAD_SOURCE_LABELS[l.source as LeadSource] || l.source,
        widthWeight: 1.1,
      },
      { header: 'Status', accessor: (l) => l.status, widthWeight: 1.1 },
      {
        header: 'Est. Value',
        accessor: (l) => formatExportCurrency(l.estimatedValue || 0),
        widthWeight: 1.2,
        align: 'right',
      },
      {
        header: 'Created',
        accessor: (l) => formatExportDate(l.createdAt),
        widthWeight: 1.1,
      },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Target className="w-6 h-6 text-blue-600" />
            Lead Qualification &amp; Ingestion
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Capture, qualify, and convert prospective opportunities into deals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportRecordsMenu
            filename="leads-records"
            title="Lead Qualification & Ingestion"
            subtitle={`Filter: ${statusFilter} | Source: ${sourceFilter}`}
            columns={leadExportColumns}
            rows={filteredLeads}
          />
          <button
            type="button"
            onClick={() => {
              setCreateErrors({});
              setCreateServerError(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Lead
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-3 shadow-xs animate-slide-down">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toast.message}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {toast.linkHref && toast.linkLabel && (
              <Link
                href={toast.linkHref}
                className="text-emerald-700 underline hover:text-emerald-900 font-bold"
              >
                {toast.linkLabel}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs crm-card-hover">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Leads</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{kpis.total}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{kpis.openCount} active in funnel</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs crm-card-hover">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Qualified Leads</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{kpis.qualifiedCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Ready to convert to deals</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs crm-card-hover">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Converted to Deals</span>
            <ArrowRightCircle className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{kpis.convertedCount}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Moved into sales pipeline</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs crm-card-hover">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Open Pipeline Potential</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(kpis.pipelineValue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Estimated active value</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by title, company, contact, or email..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white text-slate-800 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="ALL">All Sources</option>
              {LEAD_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {LEAD_SOURCE_LABELS[src]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          {(['ALL', ...LEAD_STATUSES] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st} ({statusCounts[st] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Lead Title / Opportunity</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    {leads.length === 0
                      ? 'No open leads at this moment. Click "New Lead" to add one.'
                      : 'No leads match your current filters.'}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const isBusy = busyId === lead.id;
                  const isConverted = lead.status === 'CONVERTED';

                  return (
                    <tr key={lead.id} className="crm-row-hover align-top">
                      <td className="py-3 px-4 max-w-[260px]">
                        <div className="font-semibold text-slate-900">{lead.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                          <span className="font-medium text-slate-700">
                            {formatCurrency(lead.estimatedValue || 0)}
                          </span>
                          <span>•</span>
                          <span>{formatDate(lead.createdAt)}</span>
                        </div>
                        {lead.notes && (
                          <div className="text-[10px] text-slate-400 mt-1 line-clamp-1" title={lead.notes}>
                            {lead.notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                        {lead.company}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{lead.contactName}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{lead.email}</span>
                        </div>
                        {lead.phone && (
                          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="w-2.5 h-2.5 shrink-0" />
                            <span>{lead.phone}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            SOURCE_BADGE_CLASSES[lead.source] || 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {LEAD_SOURCE_LABELS[lead.source as LeadSource] || lead.source}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {isConverted ? (
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold border ${STATUS_BADGE_CLASSES.CONVERTED}`}
                          >
                            CONVERTED
                          </span>
                        ) : (
                          <select
                            aria-label={`Status for ${lead.title}`}
                            disabled={isBusy}
                            value={lead.status}
                            onChange={(e) =>
                              handleQuickPatch(
                                lead.id,
                                { status: e.target.value },
                                `Marked "${lead.title}" as ${e.target.value}`
                              )
                            }
                            className={`text-[11px] font-bold rounded-lg px-2 py-1 border focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer ${
                              STATUS_BADGE_CLASSES[lead.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUALIFIED">QUALIFIED</option>
                            <option value="UNQUALIFIED">UNQUALIFIED</option>
                          </select>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isConverted && lead.status !== 'UNQUALIFIED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openConvertModal(lead)}
                              title="Convert lead to Client & Deal"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <ArrowRightCircle className="w-3.5 h-3.5" />
                              Convert
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditModal(lead)}
                            title={`Edit ${lead.title}`}
                            aria-label={`Edit ${lead.title}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteLead(lead)}
                            title={`Delete ${lead.title}`}
                            aria-label={`Delete ${lead.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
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

      {/* Create Lead Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabel="Add New Lead"
        panelClassName="max-w-lg overflow-hidden"
      >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Add New Lead</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateLead} className="p-5 sm:p-6 space-y-4">
              {createServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {createServerError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Lead Title / Opportunity <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    aria-invalid={Boolean(createErrors.title)}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      if (createErrors.title) setCreateErrors((p) => ({ ...p, title: undefined }));
                    }}
                    placeholder="e.g. Enterprise Cloud Migration"
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.title ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.title} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Company <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={newCompany}
                    aria-invalid={Boolean(createErrors.company)}
                    onChange={(e) => {
                      setNewCompany(e.target.value);
                      if (createErrors.company) setCreateErrors((p) => ({ ...p, company: undefined }));
                    }}
                    placeholder="e.g. Horizon Logistics"
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.company ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.company} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Contact Name <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={newContactName}
                    aria-invalid={Boolean(createErrors.contactName)}
                    onChange={(e) => {
                      setNewContactName(e.target.value);
                      if (createErrors.contactName) setCreateErrors((p) => ({ ...p, contactName: undefined }));
                    }}
                    placeholder="e.g. Vikram Mehta"
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.contactName ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.contactName} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Email <RequiredMark />
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    aria-invalid={Boolean(createErrors.email)}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      if (createErrors.email) setCreateErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="vikram@horizonlogistics.com"
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.email ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.email} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    aria-invalid={Boolean(createErrors.phone)}
                    onChange={(e) => {
                      setNewPhone(e.target.value);
                      if (createErrors.phone) setCreateErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="+91 98201 12345"
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.phone ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.phone} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Lead Source <RequiredMark />
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {LEAD_SOURCE_LABELS[src]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Estimated Value (INR) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newEstimatedValue}
                    aria-invalid={Boolean(createErrors.estimatedValue)}
                    onChange={(e) => {
                      setNewEstimatedValue(e.target.value);
                      if (createErrors.estimatedValue) setCreateErrors((p) => ({ ...p, estimatedValue: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white ${
                      createErrors.estimatedValue ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={createErrors.estimatedValue} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Discovery Notes
                  </label>
                  <textarea
                    rows={2}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Initial requirements, timeline, or campaign context..."
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Lead
                </button>
              </div>
            </form>
      </Modal>

      {/* Edit Lead Modal */}
      <Modal
        isOpen={Boolean(editingLead)}
        onClose={() => setEditingLead(null)}
        ariaLabel="Edit Lead"
        panelClassName="max-w-lg overflow-hidden"
      >
        {editingLead && (
          <>
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Edit Lead</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form noValidate onSubmit={handleSaveEdit} className="p-5 sm:p-6 space-y-4">
              {editServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {editServerError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Lead Title <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    aria-invalid={Boolean(editErrors.title)}
                    onChange={(e) => {
                      setEditTitle(e.target.value);
                      if (editErrors.title) setEditErrors((p) => ({ ...p, title: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.title ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.title} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Company <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={editCompany}
                    aria-invalid={Boolean(editErrors.company)}
                    onChange={(e) => {
                      setEditCompany(e.target.value);
                      if (editErrors.company) setEditErrors((p) => ({ ...p, company: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.company ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.company} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Contact Name <RequiredMark />
                  </label>
                  <input
                    type="text"
                    value={editContactName}
                    aria-invalid={Boolean(editErrors.contactName)}
                    onChange={(e) => {
                      setEditContactName(e.target.value);
                      if (editErrors.contactName) setEditErrors((p) => ({ ...p, contactName: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.contactName ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.contactName} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Email <RequiredMark />
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    aria-invalid={Boolean(editErrors.email)}
                    onChange={(e) => {
                      setEditEmail(e.target.value);
                      if (editErrors.email) setEditErrors((p) => ({ ...p, email: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.email ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.email} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    aria-invalid={Boolean(editErrors.phone)}
                    onChange={(e) => {
                      setEditPhone(e.target.value);
                      if (editErrors.phone) setEditErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.phone ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.phone} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Source <RequiredMark />
                  </label>
                  <select
                    value={editSource}
                    onChange={(e) => setEditSource(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {LEAD_SOURCE_LABELS[src]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Status <RequiredMark />
                  </label>
                  <select
                    value={editStatus}
                    disabled={editStatus === 'CONVERTED'}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-60"
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Estimated Value (INR) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editEstimatedValue}
                    aria-invalid={Boolean(editErrors.estimatedValue)}
                    onChange={(e) => {
                      setEditEstimatedValue(e.target.value);
                      if (editErrors.estimatedValue) setEditErrors((p) => ({ ...p, estimatedValue: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      editErrors.estimatedValue ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.estimatedValue} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingLead(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      {/* Convert to Deal Modal */}
      <Modal
        isOpen={Boolean(convertingLead)}
        onClose={() => setConvertingLead(null)}
        ariaLabel="Convert Lead to Deal"
        panelClassName="max-w-md overflow-hidden"
      >
        {convertingLead && (
          <>
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightCircle className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">Convert Lead to Deal</h2>
              </div>
              <button
                type="button"
                onClick={() => setConvertingLead(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form noValidate onSubmit={handleConvertLead} className="p-5 sm:p-6 space-y-4">
              {convertServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {convertServerError}
                </div>
              )}
              <p className="text-xs text-slate-500">
                This creates or links a Client Organization &amp; Contact and opens a new Deal in the{' '}
                <span className="font-semibold text-slate-700">Lead Qualified</span> pipeline stage.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Deal Title <RequiredMark />
                </label>
                <input
                  type="text"
                  value={convertDealTitle}
                  aria-invalid={Boolean(convertErrors.dealTitle)}
                  onChange={(e) => {
                    setConvertDealTitle(e.target.value);
                    if (convertErrors.dealTitle) setConvertErrors((p) => ({ ...p, dealTitle: undefined }));
                  }}
                  className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                    convertErrors.dealTitle ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={convertErrors.dealTitle} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Client Organization <RequiredMark />
                </label>
                <input
                  type="text"
                  value={convertOrgName}
                  aria-invalid={Boolean(convertErrors.organizationName)}
                  onChange={(e) => {
                    setConvertOrgName(e.target.value);
                    if (convertErrors.organizationName) setConvertErrors((p) => ({ ...p, organizationName: undefined }));
                  }}
                  className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                    convertErrors.organizationName ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
                <FormFieldError message={convertErrors.organizationName} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Deal Value (INR) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={convertValue}
                    aria-invalid={Boolean(convertErrors.value)}
                    onChange={(e) => {
                      setConvertValue(e.target.value);
                      if (convertErrors.value) setConvertErrors((p) => ({ ...p, value: undefined }));
                    }}
                    className={`w-full px-3 py-2 text-xs bg-slate-50 border rounded-xl ${
                      convertErrors.value ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={convertErrors.value} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Deal Type <RequiredMark />
                  </label>
                  <select
                    value={convertDealType}
                    onChange={(e) => setConvertDealType(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="HYBRID_RETAINER">Hybrid Retainer</option>
                    <option value="SAAS_SUBSCRIPTION">SaaS Subscription</option>
                    <option value="SERVICE_PROJECT">Service Delivery Project</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConvertingLead(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm Conversion
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
