'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FEATURES } from '@/lib/features';
import { ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Modal } from '@/components/ui/Modal';
import { validateWorkflowForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import {
  Zap,
  Plus,
  Play,
  CheckCircle2,
  PauseCircle,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  Edit3,
  Activity,
} from 'lucide-react';

export interface WorkflowRuleData {
  id: string;
  name: string;
  triggerEvent: string;
  conditionJson: string | null;
  actionType: string;
  actionPayload: string | null;
  isActive: boolean;
}

interface WorkflowsClientProps {
  initialRules: WorkflowRuleData[];
  initialRunsCount: number;
}

const TRIGGER_LABELS: Record<string, string> = {
  DEAL_WON: 'When Deal is Won',
  DEAL_CREATED: 'When Deal is Created',
  INVOICE_OVERDUE: 'When Invoice is Overdue',
  LEAD_INGESTED: 'When Lead is Added',
  TICKET_CREATED: 'When Ticket is Created',
};

const ACTION_LABELS: Record<string, string> = {
  CREATE_PROJECT: 'Auto-Create Project',
  LOG_ACTIVITY: 'Log Activity Note',
  SEND_EMAIL: 'Send Automated Email',
  NOTIFY_SLACK: 'Send Team Notification',
};

export function WorkflowsClient({ initialRules, initialRunsCount }: WorkflowsClientProps) {
  const router = useRouter();
  const visibleInitial = initialRules.filter((r) =>
    FEATURES.tickets ? true : r.triggerEvent !== 'TICKET_CREATED'
  );

  const [rules, setRules] = useState<WorkflowRuleData[]>(visibleInitial);
  const [runsCount, setRunsCount] = useState(initialRunsCount);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<WorkflowRuleData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [triggerEvent, setTriggerEvent] = useState('DEAL_WON');
  const [actionType, setActionType] = useState('CREATE_PROJECT');
  const [isActive, setIsActive] = useState(true);
  const [formErrors, setFormErrors] = useState<FieldErrors<'name' | 'triggerEvent' | 'actionType'>>({});

  const showNotice = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const openCreateModal = () => {
    setEditingRule(null);
    setName('');
    setTriggerEvent('DEAL_WON');
    setActionType('CREATE_PROJECT');
    setIsActive(true);
    setShowModal(true);
  };

  const openEditModal = (rule: WorkflowRuleData) => {
    setEditingRule(rule);
    setName(rule.name);
    setTriggerEvent(rule.triggerEvent);
    setActionType(rule.actionType);
    setIsActive(rule.isActive);
    setShowModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateWorkflowForm({ name, triggerEvent, actionType });
    setFormErrors(errs);
    if (hasErrors(errs)) return;
    setSubmitting(true);

    try {
      const payloadObj =
        actionType === 'CREATE_PROJECT' ? { defaultBudgetPercent: 0.7, assignToManager: true } : null;

      if (editingRule) {
        const res = await fetch('/api/workflows', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingRule.id,
            name: name.trim(),
            triggerEvent,
            actionType,
            actionPayload: payloadObj,
            isActive,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update rule');

        setRules((prev) => prev.map((r) => (r.id === editingRule.id ? data.rule : r)));
        showNotice('success', `Updated rule "${data.rule.name}".`);
      } else {
        const res = await fetch('/api/workflows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            triggerEvent,
            actionType,
            actionPayload: payloadObj,
            isActive,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create rule');

        setRules((prev) => [data.rule, ...prev]);
        showNotice('success', `Created automation rule "${data.rule.name}".`);
      }

      setShowModal(false);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error saving workflow rule');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (rule: WorkflowRuleData) => {
    setBusyId(rule.id);
    try {
      const res = await fetch('/api/workflows', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: rule.id, isActive: !rule.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      setRules((prev) => prev.map((r) => (r.id === rule.id ? data.rule : r)));
      showNotice(
        'success',
        `Rule "${data.rule.name}" is now ${data.rule.isActive ? 'Active' : 'Paused'}.`
      );
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error toggling rule');
    } finally {
      setBusyId(null);
    }
  };

  const handleTestRun = async (rule: WorkflowRuleData) => {
    setBusyId(rule.id);
    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'TEST_RUN', ruleId: rule.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Test run failed');

      setRunsCount((c) => c + 1);
      showNotice('success', data.message);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error running test');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRule = async (rule: WorkflowRuleData) => {
    if (!confirm(`Delete automation rule "${rule.name}"?`)) return;
    setBusyId(rule.id);
    try {
      const res = await fetch(`/api/workflows?id=${rule.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete rule');

      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      showNotice('success', `Deleted rule "${rule.name}".`);
      router.refresh();
    } catch (err: any) {
      showNotice('error', err.message || 'Error deleting rule');
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = rules.filter((r) => r.isActive).length;
  const pausedCount = rules.length - activeCount;

  const workflowExportColumns: ExportColumn<WorkflowRuleData>[] = useMemo(
    () => [
      { header: 'Rule Name', accessor: (r) => r.name, widthWeight: 2.2 },
      { header: 'Trigger Event', accessor: (r) => TRIGGER_LABELS[r.triggerEvent] || r.triggerEvent, widthWeight: 1.6 },
      { header: 'Action', accessor: (r) => ACTION_LABELS[r.actionType] || r.actionType, widthWeight: 1.6 },
      { header: 'Status', accessor: (r) => (r.isActive ? 'Active' : 'Paused'), widthWeight: 0.9 },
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
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            Automations & Workflow Rules
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automatically create projects when deals are won, log follow-ups, and trigger notifications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportRecordsMenu
            filename="workflow-rules-records"
            title="Automations & Workflow Rules"
            subtitle="Active & Paused Automation Rules"
            columns={workflowExportColumns}
            rows={rules}
          />
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Rule
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Rules</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{rules.length}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Active</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{activeCount}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Paused</span>
            <PauseCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-900">{pausedCount}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Recorded Runs</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{runsCount}</div>
        </div>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {rules.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-400">
            <Zap className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No automation rules configured</p>
            <p className="text-xs text-slate-400 mt-1">Click &ldquo;New Rule&rdquo; to automate your CRM workflows.</p>
          </div>
        ) : (
          rules.map((wf) => (
            <div
              key={wf.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    wf.isActive ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{wf.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                    <span className="bg-slate-100 text-slate-700 font-medium px-2.5 py-0.5 rounded-lg">
                      {TRIGGER_LABELS[wf.triggerEvent] || wf.triggerEvent}
                    </span>
                    <span className="text-slate-400">→</span>
                    <span className="bg-blue-50 text-blue-700 font-medium px-2.5 py-0.5 rounded-lg">
                      {ACTION_LABELS[wf.actionType] || wf.actionType}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === wf.id}
                  onClick={() => handleToggleActive(wf)}
                  aria-label={`Toggle ${wf.name}`}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    wf.isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {wf.isActive ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      Paused
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={busyId === wf.id}
                  onClick={() => handleTestRun(wf)}
                  className="text-xs font-semibold text-slate-700 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 px-3 py-1.5 rounded-xl inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Test Run
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(wf)}
                  title="Edit rule"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteRule(wf)}
                  title="Delete rule"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Rule Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        ariaLabel={editingRule ? 'Edit Automation Rule' : 'Create Automation Rule'}
        panelClassName="max-w-md p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {editingRule ? 'Edit Automation Rule' : 'Create Automation Rule'}
                  </h2>
                  <p className="text-[11px] text-slate-500">Define a trigger event and automatic action</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSaveRule} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Rule Name <RequiredMark />
                </label>
                <input
                  type="text"
                  placeholder="e.g. Auto-Create Project on Deal Won"
                  value={name}
                  aria-invalid={Boolean(formErrors.name)}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={`w-full px-3.5 py-2 border rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 ${
                    formErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-amber-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.name} />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Trigger Event</label>
                <select
                  value={triggerEvent}
                  onChange={(e) => setTriggerEvent(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                >
                  <option value="DEAL_WON">When a Deal is Won (Live Execution)</option>
                  <option value="DEAL_CREATED">When a Deal is Created</option>
                  <option value="INVOICE_OVERDUE">When an Invoice is Overdue</option>
                  <option value="LEAD_INGESTED">When a Lead is Added</option>
                  {FEATURES.tickets && <option value="TICKET_CREATED">When a Ticket is Created</option>}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Automatic Action</label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl bg-slate-50 font-medium"
                >
                  <option value="CREATE_PROJECT">Auto-Create Client Project</option>
                  <option value="LOG_ACTIVITY">Log Activity Note</option>
                  <option value="SEND_EMAIL">Send Automated Email</option>
                  <option value="NOTIFY_SLACK">Send Team Notification</option>
                </select>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="font-semibold text-slate-700">Enable rule immediately</span>
              </label>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-amber-500 hover:bg-amber-600 text-white font-semibold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingRule ? 'Save Changes' : 'Create Rule'}
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
