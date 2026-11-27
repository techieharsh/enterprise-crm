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
  X
} from 'lucide-react';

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

      {/* Header and New Deal Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <KanbanSquare className="w-6 h-6 text-blue-600" />
            Interactive Sales Pipeline (CRUD Enabled)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create deals, change stages on the fly, edit values, and track revenue ({formatCurrency(totalValue)} pipeline)
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>New Deal</span>
        </button>
      </div>

      {/* Kanban Board Columns */}
      <div className="flex gap-4 overflow-x-auto pb-6">
        {stages.map((stage) => {
          const stageDeals = deals.filter((d) => d.stageId === stage.id);
          const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0);

          return (
            <div
              key={stage.id}
              className="w-80 flex-shrink-0 bg-slate-100/80 rounded-xl p-3 flex flex-col max-h-[calc(100vh-14rem)] border border-slate-200"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: stage.color }}
                    />
                    <h3 className="font-bold text-xs text-slate-800">{stage.name}</h3>
                    <span className="text-[10px] font-semibold bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded-full">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 mt-1">
                    {formatCurrency(stageTotal)}
                  </div>
                </div>
              </div>

              {/* Deal Cards Container */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {stageDeals.length === 0 ? (
                  <div className="h-24 flex items-center justify-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 text-[11px]">
                    No deals in this stage
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="bg-white p-3.5 rounded-lg border border-slate-200/90 shadow-xs hover:shadow-md transition-all space-y-2.5 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                          {deal.title}
                        </span>
                        <button
                          onClick={() => handleDeleteDeal(deal.id, deal.title)}
                          title="Delete deal"
                          className="text-slate-300 hover:text-red-500 p-0.5 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{deal.organization.name}</span>
                      </div>

                      {/* Quick Stage Dropdown (Live Stage Move) */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 text-xs">
                          {formatCurrency(deal.value)}
                        </span>
                        <select
                          aria-label={`Change stage for ${deal.title}`}
                          value={deal.stageId}
                          onChange={(e) => handleStageChange(deal.id, e.target.value)}
                          className="text-[10px] bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Create New Opportunity Deal
              </h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDeal} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Deal Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Enterprise Cloud Migration Retainer"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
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
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Deal Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                >
                  <option value="HYBRID_RETAINER">Hybrid Retainer</option>
                  <option value="SAAS_SUBSCRIPTION">SaaS Subscription</option>
                  <option value="SERVICE_PROJECT">Service Delivery Project</option>
                </select>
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
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm flex items-center gap-1.5"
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
