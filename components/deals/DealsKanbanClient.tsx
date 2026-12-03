'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { Modal } from '@/components/ui/Modal';
import { validateCreateDealForm, validateEditDealForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { 
  KanbanSquare, 
  Plus, 
  Calendar, 
  User, 
  Building2, 
  Trash2, 
  Loader2, 
  CheckCircle2, 
  X, 
  TrendingUp, 
  Sparkles, 
  ArrowUpRight, 
  Filter, 
  DollarSign,
  Edit3,
  Receipt,
  FileCheck,
  Search,
  ExternalLink
} from 'lucide-react';

interface Stage {
  id: string;
  name: string;
  order: number;
  probability: number;
  color: string;
}

interface DealInvoice {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  status: string;
}

interface Deal {
  id: string;
  title: string;
  organizationId: string;
  stageId: string;
  value: number;
  currency: string;
  status: string;
  dealType: string;
  expectedCloseDate: string | Date | null;
  organization: { id: string; name: string };
  assignedTo: { id: string; name: string } | null;
  invoices?: DealInvoice[];
}

interface DealsKanbanClientProps {
  initialStages: Stage[];
  initialDeals: Deal[];
  organizations: ClientOption[];
}

export function DealsKanbanClient({
  initialStages,
  initialDeals,
  organizations,
}: DealsKanbanClientProps) {
  const router = useRouter();
  const [stages] = useState<Stage[]>(initialStages);
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create Form State
  const [newTitle, setNewTitle] = useState('');
  const [newOrgId, setNewOrgId] = useState(organizations[0]?.id || '');
  const [newStageId, setNewStageId] = useState(stages[0]?.id || '');
  const [newValue, setNewValue] = useState('50000');
  const [newType, setNewType] = useState('HYBRID_RETAINER');
  const [createErrors, setCreateErrors] = useState<FieldErrors<'title' | 'organizationId' | 'stageId' | 'value' | 'dealType'>>({});
  const [createServerError, setCreateServerError] = useState<string | null>(null);

  // Edit Form State
  const [editTitle, setEditTitle] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editStageId, setEditStageId] = useState('');
  const [editType, setEditType] = useState('HYBRID_RETAINER');
  const [editCloseDate, setEditCloseDate] = useState('');
  const [editErrors, setEditErrors] = useState<FieldErrors<'title' | 'value' | 'stageId' | 'dealType'>>({});
  const [editServerError, setEditServerError] = useState<string | null>(null);

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateServerError(null);
    const errs = validateCreateDealForm({
      title: newTitle,
      organizationId: newOrgId,
      stageId: newStageId,
      value: newValue,
      dealType: newType,
    });
    setCreateErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          organizationId: newOrgId,
          stageId: newStageId,
          value: parseFloat(newValue) || 0,
          dealType: newType,
          expectedCloseDate: new Date(Date.now() + 30 * 86400000),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create deal');

      setDeals((prev) => [data.deal, ...prev]);
      setShowCreateModal(false);
      setNewTitle('');
      setCreateErrors({});
      setCreateServerError(null);
      setToast(`Created deal "${data.deal.title}" with accurate initial payment value!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setCreateServerError(err.message || 'Error creating deal');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (deal: Deal) => {
    setEditingDeal(deal);
    setEditTitle(deal.title);
    setEditValue(deal.value.toString());
    setEditStageId(deal.stageId);
    setEditType(deal.dealType || 'HYBRID_RETAINER');
    setEditCloseDate(
      deal.expectedCloseDate
        ? new Date(deal.expectedCloseDate).toISOString().split('T')[0]
        : ''
    );
    setEditErrors({});
    setEditServerError(null);
  };

  const handleUpdateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeal) return;
    setEditServerError(null);
    const errs = validateEditDealForm({
      title: editTitle,
      value: editValue,
      stageId: editStageId,
      dealType: editType,
    });
    setEditErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const numVal = parseFloat(editValue) || 0;
      const res = await fetch('/api/deals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingDeal.id,
          title: editTitle.trim(),
          value: numVal,
          stageId: editStageId,
          dealType: editType,
          expectedCloseDate: editCloseDate || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update deal');

      setDeals((prev) =>
        prev.map((d) => (d.id === editingDeal.id ? { ...d, ...data.deal } : d))
      );

      setEditingDeal(null);
      setEditErrors({});
      setEditServerError(null);
      setToast(`Updated payment details & stage for "${editTitle}"!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setEditServerError(err.message || 'Error updating deal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStageChange = async (dealId: string, newStageId: string) => {
    try {
      const res = await fetch('/api/deals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: dealId, stageId: newStageId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to move deal');

      setDeals((prev) =>
        prev.map((d) => (d.id === dealId ? { ...d, ...data.deal } : d))
      );

      const targetStage = stages.find((s) => s.id === newStageId);
      if (newStageId === 'stage-5' || targetStage?.name.toLowerCase().includes('won')) {
        setToast('Deal Won! Commercial invoice and payment records synchronized.');
      } else {
        setToast('Deal stage updated in real time!');
      }
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating deal stage');
    }
  };

  const handleDeleteDeal = async (dealId: string, dealTitle: string) => {
    if (!confirm(`Are you sure you want to delete deal "${dealTitle}"?`)) return;

    try {
      const res = await fetch(`/api/deals?id=${dealId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete deal');

      setDeals((prev) => prev.filter((d) => d.id !== dealId));
      setToast(`Deleted deal "${dealTitle}"`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting deal');
    }
  };

  // Filtered deals
  const filteredDeals = useMemo(() => {
    const q = search.toLowerCase().trim();
    return deals.filter((d) => {
      const matchesSearch =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.organization.name.toLowerCase().includes(q) ||
        d.value.toString().includes(q);

      const matchesType = selectedType === 'ALL' || d.dealType === selectedType;
      return matchesSearch && matchesType;
    });
  }, [deals, search, selectedType]);

  // Overall metrics calculation
  const totalValue = filteredDeals.reduce((acc, d) => acc + d.value, 0);
  const weightedValue = filteredDeals.reduce((acc, d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    const prob = stage ? stage.probability / 100 : 0.5;
    return acc + d.value * prob;
  }, 0);
  const avgDealSize = filteredDeals.length > 0 ? totalValue / filteredDeals.length : 0;
  const highProbabilityDeals = filteredDeals.filter((d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    return stage && stage.probability >= 70;
  });

  const dealExportColumns: ExportColumn<Deal>[] = useMemo(
    () => [
      { header: 'Deal Title', accessor: (d) => d.title, widthWeight: 2.2 },
      { header: 'Client Organization', accessor: (d) => d.organization?.name || '-', widthWeight: 1.7 },
      {
        header: 'Stage',
        accessor: (d) => stages.find((s) => s.id === d.stageId)?.name || '-',
        widthWeight: 1.2,
      },
      {
        header: 'Value',
        accessor: (d) => formatExportCurrency(d.value, d.currency),
        widthWeight: 1.2,
        align: 'right',
      },
      { header: 'Deal Type', accessor: (d) => (d.dealType || '').replace(/_/g, ' '), widthWeight: 1.3 },
      { header: 'Status', accessor: (d) => d.status, widthWeight: 1.0 },
      { header: 'Owner', accessor: (d) => d.assignedTo?.name || 'Unassigned', widthWeight: 1.2 },
      {
        header: 'Expected Close',
        accessor: (d) => formatExportDate(d.expectedCloseDate),
        widthWeight: 1.1,
      },
    ],
    [stages]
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
            Payment & Stage Synced
          </span>
        </div>
      )}

      {/* Header and Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-2xs">
              <KanbanSquare className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Interactive Sales Pipeline & Deals
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time drag, stage progression & weighted revenue forecast across active deals ({deals.length} total opportunities)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportRecordsMenu
            filename="deals-pipeline-records"
            title="Sales Pipeline & Deals"
            subtitle={`Deal Type: ${selectedType}`}
            columns={dealExportColumns}
            rows={filteredDeals}
          />
          <button
            onClick={() => {
              setCreateErrors({});
              setCreateServerError(null);
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-glow-blue hover:shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>New Deal Opportunity</span>
          </button>
        </div>
      </div>

      {/* Pipeline Analytics KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium crm-card-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Total Pipeline Value</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(totalValue)}</div>
          <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
            <ArrowUpRight className="w-3 h-3" />
            {filteredDeals.length} active opportunities
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Weighted Forecast</span>
            <Sparkles className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(weightedValue)}</div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">
            Factoring stage win probabilities
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Average Deal Size</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(avgDealSize)}</div>
          <div className="text-[10px] text-blue-600 font-bold mt-1">
            Enterprise Tier Avg
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>High-Probability Deals</span>
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{highProbabilityDeals.length} Deals</div>
          <div className="text-[10px] text-purple-600 font-bold mt-1">
            ≥70% probability to close
          </div>
        </div>
      </div>

      {/* Search and Deal Type Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-premium space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deals by title, client name, or amount..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white text-slate-800 transition-all font-medium"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 font-bold">Deal Type:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
            >
              <option value="ALL">All Types ({deals.length})</option>
              <option value="HYBRID_RETAINER">Hybrid Retainer</option>
              <option value="SAAS_SUBSCRIPTION">SaaS Subscription</option>
              <option value="SERVICE_PROJECT">Service Delivery Project</option>
            </select>
          </div>
        </div>

        {/* Filter status banner */}
        {(search || selectedType !== 'ALL') && (
          <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl text-slate-600 border border-slate-100">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900">
                Found {filteredDeals.length} opportunity deals
              </span>
              {search && (
                <span className="bg-blue-100 text-blue-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Keyword: "{search}"
                </span>
              )}
              {selectedType !== 'ALL' && (
                <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Type: {selectedType.replace('_', ' ')}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setSearch('');
                setSelectedType('ALL');
              }}
              className="text-blue-600 hover:text-blue-700 font-bold text-[11px] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Kanban Board Columns */}
      <div className="flex gap-4 overflow-x-auto pb-6">
        {stages.map((stage) => {
          const stageDeals = filteredDeals.filter((d) => d.stageId === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);

          return (
            <div
              key={stage.id}
              className="w-80 flex-shrink-0 bg-slate-100/70 rounded-2xl p-3.5 flex flex-col max-h-[calc(100vh-16rem)] border border-slate-200/80 shadow-premium"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/80">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-2xs"
                      style={{ backgroundColor: stage.color }}
                    />
                    <h3 className="font-extrabold text-xs text-slate-900">{stage.name}</h3>
                    <span className="text-[10px] font-bold bg-white text-slate-700 px-2 py-0.5 rounded-full border border-slate-200/80 shadow-2xs">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 mt-1 flex items-center gap-1.5">
                    <span>{formatCurrency(stageTotal)}</span>
                    <span className="text-[10px] font-normal text-slate-400">({stage.probability}% win rate)</span>
                  </div>
                </div>
              </div>

              {/* Deal Cards Container */}
              <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                {stageDeals.length === 0 ? (
                  <div className="h-28 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-[11px] font-medium bg-white/40">
                    No active deals in stage
                  </div>
                ) : (
                  stageDeals.map((deal) => {
                    const hasInvoices = deal.invoices && deal.invoices.length > 0;
                    const isPaid = deal.invoices?.some((i) => i.status === 'PAID');

                    return (
                      <div
                        key={deal.id}
                        className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs hover:shadow-premium hover:-translate-y-0.5 transition-all duration-200 space-y-3 group relative overflow-hidden"
                      >
                        {/* Left accent bar on hover */}
                        <div
                          className="absolute left-0 top-0 bottom-0 w-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: stage.color }}
                        />

                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => openEditModal(deal)}
                            className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug text-left cursor-pointer hover:underline"
                          >
                            {deal.title}
                          </button>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openEditModal(deal)}
                              title="Edit Deal & Payment Details"
                              className="text-slate-400 hover:text-blue-600 p-1 rounded transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteDeal(deal.id, deal.title)}
                              title="Delete deal"
                              className="text-slate-300 hover:text-red-500 p-1 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <Building2 className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                          <span className="truncate font-medium">{deal.organization.name}</span>
                        </div>

                        {/* Payment & Invoice Status Tag */}
                        {hasInvoices && (
                          <div className="flex items-center justify-between text-[10px] px-2 py-1 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-800 font-semibold">
                            <span className="flex items-center gap-1">
                              <Receipt className="w-3 h-3 text-emerald-600" />
                              {deal.invoices![0].invoiceNumber}
                            </span>
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              isPaid ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                            }`}>
                              {isPaid ? 'PAID' : 'SENT'}
                            </span>
                          </div>
                        )}

                        {/* Stage Dropdown & Payment Value */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-slate-900 text-xs block">
                              {formatCurrency(deal.value)}
                            </span>
                            <span className="text-[9px] font-semibold text-slate-400 uppercase">
                              {deal.dealType ? deal.dealType.replace('_', ' ') : 'Retainer'}
                            </span>
                          </div>
                          <select
                            aria-label={`Change stage for ${deal.title}`}
                            value={deal.stageId}
                            onChange={(e) => handleStageChange(deal.id, e.target.value)}
                            className="text-[10px] bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg px-2 py-1 font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer transition-colors"
                          >
                            {stages.map((s) => (
                              <option key={s.id} value={s.id}>
                                → {s.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE DEAL MODAL */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabel="Create New Opportunity Deal"
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Create New Opportunity Deal
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateDeal} className="space-y-4 text-xs">
              {createServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {createServerError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deal Title
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={newTitle}
                  aria-invalid={Boolean(createErrors.title)}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (createErrors.title) setCreateErrors((p) => ({ ...p, title: undefined }));
                  }}
                  placeholder="e.g. Enterprise Cloud Migration Retainer"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                    createErrors.title ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={createErrors.title} />
              </div>

              {/* Searchable Client Dropdown */}
              <div>
                <SearchableClientSelect
                  label="Client Organization (Search 100+ Clients)"
                  clients={organizations}
                  value={newOrgId}
                  onChange={(id) => {
                    setNewOrgId(id);
                    if (createErrors.organizationId) setCreateErrors((p) => ({ ...p, organizationId: undefined }));
                  }}
                  required
                />
                <FormFieldError message={createErrors.organizationId} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pipeline Stage
                    <RequiredMark />
                  </label>
                  <select
                    value={newStageId}
                    onChange={(e) => setNewStageId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium cursor-pointer"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <FormFieldError message={createErrors.stageId} />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Deal / Payment Value (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newValue}
                    aria-invalid={Boolean(createErrors.value)}
                    onChange={(e) => {
                      setNewValue(e.target.value);
                      if (createErrors.value) setCreateErrors((p) => ({ ...p, value: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold ${
                      createErrors.value ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={createErrors.value} />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Commercial Deal Type
                  <RequiredMark />
                </label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium cursor-pointer"
                >
                  <option value="HYBRID_RETAINER">Hybrid Retainer</option>
                  <option value="SAAS_SUBSCRIPTION">SaaS Subscription</option>
                  <option value="SERVICE_PROJECT">Service Delivery Project</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-glow-blue flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Deal
                </button>
              </div>
            </form>
      </Modal>

      {/* EDIT DEAL & PAYMENT DETAILS MODAL */}
      <Modal
        isOpen={Boolean(editingDeal)}
        onClose={() => setEditingDeal(null)}
        ariaLabel="Deal & Payment Governance"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
        {editingDeal && (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                  <KanbanSquare className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Deal & Payment Governance
                  </h2>
                  <p className="text-[10px] text-slate-400 font-mono truncate">
                    Client: {editingDeal.organization.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDeal(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleUpdateDeal} className="space-y-4 text-xs">
              {editServerError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {editServerError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deal Title
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  value={editTitle}
                  aria-invalid={Boolean(editErrors.title)}
                  onChange={(e) => {
                    setEditTitle(e.target.value);
                    if (editErrors.title) setEditErrors((p) => ({ ...p, title: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-bold ${
                    editErrors.title ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={editErrors.title} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Contract / Payment Amount (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editValue}
                    aria-invalid={Boolean(editErrors.value)}
                    onChange={(e) => {
                      setEditValue(e.target.value);
                      if (editErrors.value) setEditErrors((p) => ({ ...p, value: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-black text-sm ${
                      editErrors.value ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={editErrors.value} />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Syncs to invoices upon Closed Won
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pipeline Stage</label>
                  <select
                    value={editStageId}
                    onChange={(e) => setEditStageId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.probability}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Commercial Deal Type</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold cursor-pointer"
                  >
                    <option value="HYBRID_RETAINER">Hybrid Retainer</option>
                    <option value="SAAS_SUBSCRIPTION">SaaS Subscription</option>
                    <option value="SERVICE_PROJECT">Service Delivery Project</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Close Date</label>
                  <input
                    type="date"
                    value={editCloseDate}
                    onChange={(e) => setEditCloseDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium"
                  />
                </div>
              </div>

              {/* Linked Payment & Invoicing Information */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-blue-600" />
                    Associated Invoicing & Payments
                  </span>
                  {editingDeal.invoices && editingDeal.invoices.length > 0 ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {editingDeal.invoices.length} Invoice Linked
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Not Billed Yet</span>
                  )}
                </div>

                {editingDeal.invoices && editingDeal.invoices.length > 0 ? (
                  <div className="space-y-1.5">
                    {editingDeal.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-slate-400">Total: {formatCurrency(inv.totalAmount)}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              inv.status === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {inv.status}
                          </span>
                          <Link
                            href="/invoices"
                            className="p-1 text-slate-400 hover:text-blue-600"
                            title="View Invoices Module"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    When this deal is moved to <span className="font-bold text-emerald-600">Closed Won</span>, an invoice with the exact contract payment amount (₹{(parseFloat(editValue) || 0).toLocaleString()}) and tax details will be automatically generated and linked.
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingDeal(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-glow-blue flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Payment & Deal Details
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
