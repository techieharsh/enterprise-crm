'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { 
  KanbanSquare, 
  Plus, 
  IndianRupee, 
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
  DollarSign
} from 'lucide-react';
import { MiniSparkline } from '@/components/charts/MiniSparkline';

interface Stage {
  id: string;
  name: string;
  order: number;
  probability: number;
  color: string;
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
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newOrgId, setNewOrgId] = useState(organizations[0]?.id || '');
  const [newStageId, setNewStageId] = useState(stages[0]?.id || '');
  const [newValue, setNewValue] = useState('50000');
  const [newType, setNewType] = useState('HYBRID_RETAINER');

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newOrgId || !newStageId) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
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
      setToast(`Created deal "${data.deal.title}" successfully!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating deal');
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
        prev.map((d) => (d.id === dealId ? { ...d, stageId: newStageId } : d))
      );
      setToast('Deal stage updated in real time!');
      setTimeout(() => setToast(null), 3000);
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

  const totalValue = deals.reduce((acc, d) => acc + d.value, 0);
  const weightedValue = deals.reduce((acc, d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    const prob = stage ? stage.probability / 100 : 0.5;
    return acc + d.value * prob;
  }, 0);
  const avgDealSize = deals.length > 0 ? totalValue / deals.length : 0;
  const highProbabilityDeals = deals.filter((d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    return stage && stage.probability >= 70;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-premium animate-slide-down">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600 font-mono font-bold bg-white px-2 py-0.5 rounded-full border border-emerald-200">
            Database Synchronized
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
            Real-time drag, stage progression & weighted revenue forecast across active deals
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-glow-blue hover:shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>New Deal Opportunity</span>
        </button>
      </div>

      {/* Pipeline Analytics KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Total Pipeline Value</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(totalValue)}</div>
          <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
            <ArrowUpRight className="w-3 h-3" />
            {deals.length} active opportunities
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

      {/* Kanban Board Columns */}
      <div className="flex gap-4 overflow-x-auto pb-6">
        {stages.map((stage) => {
          const stageDeals = deals.filter((d) => d.stageId === stage.id);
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
                  stageDeals.map((deal) => (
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
                        <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                          {deal.title}
                        </span>
                        <button
                          onClick={() => handleDeleteDeal(deal.id, deal.title)}
                          title="Delete deal"
                          className="text-slate-300 hover:text-red-500 p-1 rounded transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <Building2 className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                        <span className="truncate font-medium">{deal.organization.name}</span>
                      </div>

                      {/* Stage Dropdown & Value */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-900 text-xs">
                          {formatCurrency(deal.value)}
                        </span>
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
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE DEAL MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Create New Opportunity Deal
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDeal} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deal Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Enterprise Cloud Migration Retainer"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {/* Searchable Client Dropdown */}
              <SearchableClientSelect
                label="Client Organization (Search 100+ Clients)"
                clients={organizations}
                value={newOrgId}
                onChange={(id) => setNewOrgId(id)}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pipeline Stage</label>
                  <select
                    value={newStageId}
                    onChange={(e) => setNewStageId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Deal Value (₹)</label>
                  <input
                    type="number"
                    required
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deal Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium"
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
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-glow-blue flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
