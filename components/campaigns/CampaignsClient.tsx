'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Modal } from '@/components/ui/Modal';
import { validateCampaignForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import {
  MailCheck,
  Plus,
  Send,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Search,
  Users,
  MousePointerClick,
  Eye,
  Clock,
} from 'lucide-react';

export interface DripStepData {
  id: string;
  campaignId: string;
  stepNumber: number;
  delayDays: number;
  subject: string;
  bodyTemplate: string;
}

export interface CampaignData {
  id: string;
  name: string;
  type: string;
  status: string;
  targetSegment: string;
  audienceCount: number;
  sentCount: number;
  openCount: number;
  clickCount: number;
  creator: { id: string; name: string } | null;
  dripSteps: DripStepData[];
}

interface CampaignsClientProps {
  initialCampaigns: CampaignData[];
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
  PAUSED: 'bg-amber-50 text-amber-700 border-amber-200',
  COMPLETED: 'bg-blue-50 text-blue-700 border-blue-200',
};

const SEGMENT_LABELS: Record<string, string> = {
  ALL_CLIENTS: 'All Clients',
  ENTERPRISE_CLIENTS: 'Enterprise Clients',
  MIDMARKET_CLIENTS: 'Mid-Market Clients',
  STARTUP_CLIENTS: 'Startup Clients',
};

export function CampaignsClient({ initialCampaigns }: CampaignsClientProps) {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<CampaignData[]>(initialCampaigns);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('EMAIL_SEQUENCE');
  const [targetSegment, setTargetSegment] = useState('ALL_CLIENTS');
  const [initialStatus, setInitialStatus] = useState('DRAFT');
  const [firstStepSubject, setFirstStepSubject] = useState('');
  const [firstStepDelay, setFirstStepDelay] = useState('0');
  const [firstStepBody, setFirstStepBody] = useState(
    'Hi {{contact.firstName}}, we wanted to share an update about your workspace.'
  );
  const [formErrors, setFormErrors] = useState<FieldErrors<'name' | 'firstStepDelay'>>({});

  // Add Drip Step Inline State
  const [addingStepFor, setAddingStepFor] = useState<string | null>(null);
  const [stepSubject, setStepSubject] = useState('');
  const [stepDelay, setStepDelay] = useState('3');
  const [stepBody, setStepBody] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const filteredCampaigns = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return campaigns.filter((c) => {
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.targetSegment.toLowerCase().includes(q) ||
        c.dripSteps.some((s) => s.subject.toLowerCase().includes(q));
      return matchesStatus && matchesSearch;
    });
  }, [campaigns, statusFilter, searchTerm]);

  const activeCount = campaigns.filter((c) => c.status === 'ACTIVE').length;
  const totalSent = campaigns.reduce((sum, c) => sum + c.sentCount, 0);
  const totalOpens = campaigns.reduce((sum, c) => sum + c.openCount, 0);
  const avgOpenRate = totalSent > 0 ? Math.round((totalOpens / totalSent) * 100) : 0;

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateCampaignForm({ name, firstStepDelay });
    setFormErrors(errs);
    if (hasErrors(errs)) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          type,
          targetSegment,
          status: initialStatus,
          firstStepSubject: firstStepSubject.trim(),
          firstStepDelay,
          firstStepBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create campaign');

      setCampaigns((prev) => [data.campaign, ...prev]);
      setShowCreateModal(false);
      setName('');
      setFirstStepSubject('');
      showNotice('success', `Created campaign "${data.campaign.name}".`);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error creating campaign');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (campaignId: string, nextStatus: string) => {
    setBusyId(campaignId);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: campaignId, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? data.campaign : c)));
      showNotice('success', `Campaign status set to ${nextStatus}.`);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error updating status');
    } finally {
      setBusyId(null);
    }
  };

  const handleLaunchBatch = async (campaignId: string) => {
    setBusyId(campaignId);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'LAUNCH_BATCH', campaignId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to launch campaign');

      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? data.campaign : c)));
      showNotice(
        'success',
        `Campaign launched to ${data.campaign.audienceCount} client accounts!`
      );
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error launching campaign');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddStep = async (campaignId: string) => {
    if (!stepSubject.trim()) return;
    setBusyId(campaignId);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADD_STEP',
          campaignId,
          delayDays: stepDelay,
          subject: stepSubject.trim(),
          bodyTemplate: stepBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add sequence step');

      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId ? { ...c, dripSteps: [...c.dripSteps, data.step] } : c
        )
      );
      setAddingStepFor(null);
      setStepSubject('');
      setStepBody('');
      showNotice('success', `Added Step ${data.step.stepNumber} to sequence.`);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error adding drip step');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteStep = async (campaignId: string, stepId: string) => {
    setBusyId(stepId);
    try {
      const res = await fetch(`/api/campaigns?stepId=${stepId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to remove step');

      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId
            ? { ...c, dripSteps: c.dripSteps.filter((s) => s.id !== stepId) }
            : c
        )
      );
      showNotice('success', 'Removed sequence step.');
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error deleting step');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCampaign = async (id: string, campaignName: string) => {
    if (!confirm(`Delete campaign "${campaignName}"?`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/campaigns?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete campaign');

      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      showNotice('success', `Deleted campaign "${campaignName}".`);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error deleting campaign');
    } finally {
      setBusyId(null);
    }
  };

  const campaignExportColumns: ExportColumn<CampaignData>[] = useMemo(
    () => [
      { header: 'Campaign Name', accessor: (c) => c.name, widthWeight: 2.0 },
      { header: 'Type', accessor: (c) => c.type, widthWeight: 1.2 },
      { header: 'Target Segment', accessor: (c) => SEGMENT_LABELS[c.targetSegment] || c.targetSegment, widthWeight: 1.4 },
      { header: 'Status', accessor: (c) => c.status, widthWeight: 1.0 },
      { header: 'Audience', accessor: (c) => c.audienceCount, widthWeight: 0.9, align: 'right' },
      { header: 'Sent', accessor: (c) => c.sentCount, widthWeight: 0.8, align: 'right' },
      { header: 'Opens', accessor: (c) => c.openCount, widthWeight: 0.8, align: 'right' },
      { header: 'Clicks', accessor: (c) => c.clickCount, widthWeight: 0.8, align: 'right' },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {toast && (
        <div
          className={`border text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-sm ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <MailCheck className="w-5 h-5" />
            </div>
            Campaigns & Drip Sequences
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create email sequences, manage multi-day drip steps, and launch batches to client segments
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportRecordsMenu
            filename="campaigns-records"
            title="Campaigns & Drip Sequences"
            subtitle={`Status Filter: ${statusFilter}`}
            columns={campaignExportColumns}
            rows={filteredCampaigns}
          />
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Campaigns</span>
            <MailCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{campaigns.length}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Active Sequences</span>
            <Send className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{activeCount}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Messages Sent</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{totalSent}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Avg Open Rate</span>
            <Eye className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{avgOpenRate}%</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['ALL', 'ACTIVE', 'DRAFT', 'PAUSED', 'COMPLETED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {status === 'ALL' ? `All (${campaigns.length})` : status}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search campaigns"
            placeholder="Search campaigns or email subjects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Campaigns List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredCampaigns.map((c) => {
          const openRate = c.sentCount > 0 ? Math.round((c.openCount / c.sentCount) * 100) : 0;
          const ctr = c.openCount > 0 ? Math.round((c.clickCount / c.openCount) * 100) : 0;

          return (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Status for campaign ${c.name}`}
                        value={c.status}
                        disabled={busyId === c.id}
                        onChange={(e) => handleStatusChange(c.id, e.target.value)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${
                          STATUS_STYLES[c.status] || STATUS_STYLES.DRAFT
                        }`}
                      >
                        <option value="DRAFT">DRAFT</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="PAUSED">PAUSED</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>

                      <span className="font-mono text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        {c.type.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mt-2">{c.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Audience: <strong className="text-slate-700">{SEGMENT_LABELS[c.targetSegment] || c.targetSegment}</strong>
                      {c.creator?.name ? ` · Owner: ${c.creator.name}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleLaunchBatch(c.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                      title="Send campaign batch to target segment"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send Batch
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(c.id, c.name)}
                      title="Delete campaign"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl text-center border border-slate-100">
                  <div>
                    <div className="text-[10px] text-slate-400">Sent / Audience</div>
                    <div className="text-sm font-bold text-slate-800">
                      {c.sentCount} / {c.audienceCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Open Rate</div>
                    <div className="text-sm font-bold text-blue-600">{openRate}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                      <MousePointerClick className="w-3 h-3" />
                      CTR
                    </div>
                    <div className="text-sm font-bold text-emerald-600">{ctr}%</div>
                  </div>
                </div>

                {/* Drip Sequence Steps */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Drip Sequence Steps ({c.dripSteps.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingStepFor(c.id);
                        setStepSubject('');
                        setStepDelay('3');
                        setStepBody('');
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Step
                    </button>
                  </div>

                  {c.dripSteps.length === 0 ? (
                    <div className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200 text-center">
                      No sequence emails added yet. Click &ldquo;Add Step&rdquo; to build this drip series.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {c.dripSteps.map((s) => (
                        <div
                          key={s.id}
                          className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800">
                              Step {s.stepNumber}: {s.subject}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {s.bodyTemplate}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-slate-500 font-mono inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-slate-200">
                              <Clock className="w-3 h-3" />
                              Day +{s.delayDays}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteStep(c.id, s.id)}
                              title="Remove step"
                              className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {addingStepFor === c.id && (
                    <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2 text-xs">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Email subject..."
                          value={stepSubject}
                          onChange={(e) => setStepSubject(e.target.value)}
                          className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Delay days"
                          value={stepDelay}
                          onChange={(e) => setStepDelay(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Email message template..."
                        value={stepBody}
                        onChange={(e) => setStepBody(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingStepFor(null)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddStep(c.id)}
                          className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                        >
                          Save Step
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCampaigns.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-400">
          <MailCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No campaigns found</p>
          <p className="text-xs text-slate-400 mt-1">Create a new campaign or adjust your filter.</p>
        </div>
      )}

      {/* Create Campaign Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        ariaLabel="Create Marketing Campaign"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <MailCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Create Marketing Campaign</h2>
                  <p className="text-[11px] text-slate-500">Target a client segment and configure Step 1</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateCampaign} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Campaign Name <RequiredMark />
                </label>
                <input
                  type="text"
                  placeholder="e.g. Client Onboarding & Quarterly Check-in"
                  value={name}
                  aria-invalid={Boolean(formErrors.name)}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={`w-full px-3.5 py-2 border rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 ${
                    formErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.name} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                  >
                    <option value="EMAIL_SEQUENCE">Email Sequence</option>
                    <option value="NEWSLETTER">Newsletter</option>
                    <option value="PRODUCT_UPDATE">Product Update</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Audience</label>
                  <select
                    value={targetSegment}
                    onChange={(e) => setTargetSegment(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                  >
                    <option value="ALL_CLIENTS">All Clients</option>
                    <option value="ENTERPRISE_CLIENTS">Enterprise</option>
                    <option value="MIDMARKET_CLIENTS">Mid-Market</option>
                    <option value="STARTUP_CLIENTS">Startup</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="ACTIVE">Active (Send)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  First Email Step (Optional)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Email subject line"
                    value={firstStepSubject}
                    onChange={(e) => setFirstStepSubject(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Delay (days)"
                    value={firstStepDelay}
                    onChange={(e) => setFirstStepDelay(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={firstStepBody}
                  onChange={(e) => setFirstStepBody(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Campaign
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
