'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import {
  Briefcase,
  Plus,
  Calendar,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Trash2,
  Loader2,
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  CheckSquare
} from 'lucide-react';

export interface MilestoneData {
  id: string;
  title: string;
  status: string;
  order: number;
}

export interface ProjectData {
  id: string;
  name: string;
  code: string;
  budget: number;
  billableType: string;
  status: string;
  targetEndDate: string | Date | null;
  startDate: string | Date | null;
  organization: { id: string; name: string };
  manager: { id: string; name: string; email?: string } | null;
  milestones: MilestoneData[];
  tasks?: any[];
}

interface ManagerOption {
  id: string;
  name: string;
  role: string;
}

interface ProjectsClientProps {
  initialProjects: ProjectData[];
  organizations: ClientOption[];
  managers: ManagerOption[];
}

export function ProjectsClient({ initialProjects, organizations, managers }: ProjectsClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectData[]>(initialProjects);
  const [activeTab, setActiveTab] = useState<'ALL' | 'IN_PROGRESS' | 'COMPLETED' | 'RETAINER'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [addingMilestoneFor, setAddingMilestoneFor] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

  // New Project Form State
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [projectName, setProjectName] = useState('');
  const [budget, setBudget] = useState('150000');
  const [billableType, setBillableType] = useState('FIXED_PRICE');
  const [managerId, setManagerId] = useState(managers[0]?.id || '');
  const [targetDate, setTargetDate] = useState('2027-01-31');

  // Filter logic
  const filteredProjects = projects.filter((p) => {
    const matchesTab =
      activeTab === 'ALL'
        ? true
        : activeTab === 'IN_PROGRESS'
        ? p.status === 'IN_PROGRESS' || p.status === 'PLANNING'
        : activeTab === 'COMPLETED'
        ? p.status === 'COMPLETED'
        : p.billableType === 'MONTHLY_RETAINER';

    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.organization.name.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !projectName) {
      alert('Please select a client and enter project name');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projectName,
          organizationId: orgId,
          budget: parseFloat(budget) || 0,
          billableType,
          managerId: managerId || null,
          targetEndDate: targetDate,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create project');

      setProjects((prev) => [data.project, ...prev]);
      setShowModal(false);
      setProjectName('');
      setToast(`Created project ${data.project.code} for ${data.project.organization.name}!`);
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetMilestoneStatus = async (projectId: string, milestoneId: string, nextStatus: string) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          milestoneId,
          milestoneStatus: nextStatus,
        }),
      });

      if (!res.ok) throw new Error('Failed to update milestone');

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            milestones: p.milestones.map((m) =>
              m.id === milestoneId ? { ...m, status: nextStatus } : m
            ),
          };
        })
      );
      setToast(`Milestone marked as ${nextStatus.replace('_', ' ')}!`);
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Error updating milestone');
    }
  };

  const handleAddMilestone = async (projectId: string) => {
    if (!newMilestoneTitle.trim()) return;

    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADD_MILESTONE',
          projectId,
          title: newMilestoneTitle.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add milestone');

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            milestones: [...p.milestones, data.milestone],
          };
        })
      );
      setNewMilestoneTitle('');
      setAddingMilestoneFor(null);
      setToast(`Added milestone "${data.milestone.title}"!`);
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Error adding milestone');
    }
  };

  const handleUpdateProjectStatus = async (projectId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, status: newStatus }),
      });

      if (!res.ok) throw new Error('Failed to update project status');

      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, status: newStatus } : p))
      );
      setToast(`Project status updated to ${newStatus}`);
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Error updating project status');
    }
  };

  const handleDeleteProject = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete project ${code}? This will remove all associated milestones.`)) return;

    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete project');

      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast(`Deleted project ${code}`);
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting project');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {toast}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Saved</span>
        </div>
      )}

      {/* Header and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-purple-600" />
            Client Delivery & Retainer Projects
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tracking {projects.length} client implementations, milestones, and billable engineering tasks
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Client Project</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'IN_PROGRESS', 'COMPLETED', 'RETAINER'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab === 'ALL'
                ? `All (${projects.length})`
                : tab === 'IN_PROGRESS'
                ? 'In Progress'
                : tab === 'COMPLETED'
                ? 'Completed'
                : 'Retainers'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search projects, client, code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500 bg-slate-50 focus:bg-white"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredProjects.map((proj) => {
          const totalMilestones = proj.milestones.length;
          const completedMilestones = proj.milestones.filter((m) => m.status === 'COMPLETED').length;
          const progressPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

          return (
            <div
              key={proj.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 hover:shadow-md transition-shadow relative group"
            >
              {/* Project Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded">
                      {proj.code}
                    </span>
                    <select
                      value={proj.status}
                      onChange={(e) => handleUpdateProjectStatus(proj.id, e.target.value)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-transparent focus:outline-none cursor-pointer ${
                        proj.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : proj.status === 'IN_PROGRESS'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <option value="PLANNING">PLANNING</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="ON_HOLD">ON HOLD</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-1.5 leading-snug">{proj.name}</h3>
                  <div className="text-xs font-semibold text-emerald-700 mt-0.5">{proj.organization.name}</div>
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="text-sm font-bold text-slate-900">{formatCurrency(proj.budget)}</div>
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    {proj.billableType.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Dynamic Milestone Progress Bar */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span>Milestone Delivery Progress</span>
                  <span className="font-bold text-slate-800">
                    {progressPercent}% ({completedMilestones}/{totalMilestones} done)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      progressPercent === 100 ? 'bg-emerald-500' : 'bg-purple-600'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Interactive Milestones List */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <span>Active Milestones ({totalMilestones})</span>
                  <span className="text-[10px] text-slate-400 lowercase italic font-normal">
                    (click badge to toggle completion)
                  </span>
                </div>

                {proj.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between text-xs bg-slate-50 hover:bg-slate-100/80 p-2 rounded-lg transition-colors group/m"
                  >
                    <span className="font-medium text-slate-700 truncate pr-2 flex items-center gap-1.5">
                      <CheckSquare
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          m.status === 'COMPLETED'
                            ? 'text-emerald-600'
                            : m.status === 'IN_PROGRESS'
                            ? 'text-amber-500'
                            : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{m.title}</span>
                    </span>

                    {/* Direct Milestone Status Dropdown: Pending, In Progress, Completed */}
                    <select
                      value={m.status}
                      onChange={(e) => handleSetMilestoneStatus(proj.id, m.id, e.target.value)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer border transition-colors focus:outline-none ${
                        m.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                          : m.status === 'IN_PROGRESS'
                          ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                          : 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300'
                      }`}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                ))}

                {/* Inline Add Milestone */}
                {addingMilestoneFor === proj.id ? (
                  <div className="pt-1.5 flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      placeholder="e.g. User Acceptance Testing & Security Sign-off"
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddMilestone(proj.id);
                        }
                      }}
                      className="flex-1 px-2.5 py-1 text-xs border border-purple-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                    />
                    <button
                      onClick={() => handleAddMilestone(proj.id)}
                      className="px-2.5 py-1 text-[11px] font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setAddingMilestoneFor(null);
                        setNewMilestoneTitle('');
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setAddingMilestoneFor(proj.id);
                      setNewMilestoneTitle('');
                    }}
                    className="w-full text-left text-[11px] font-semibold text-purple-600 hover:text-purple-800 hover:bg-purple-50/50 py-1 px-2 rounded-md flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Milestone Phase</span>
                  </button>
                )}
              </div>

              {/* Footer info & cross-module actions */}
              <div className="pt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  PM: <span className="font-semibold text-slate-700">{proj.manager?.name || 'Unassigned'}</span>
                </span>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    Target: {formatDate(proj.targetEndDate)}
                  </span>

                  <button
                    onClick={() => handleDeleteProject(proj.id, proj.code)}
                    title="Delete project"
                    className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProjects.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <Briefcase className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold">No client projects found</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting search or create a new client project.</p>
        </div>
      )}

      {/* CREATE NEW CLIENT PROJECT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Create New Client Project</h3>
                  <p className="text-[11px] text-slate-500">Initiate implementation, retainer scope, or SLA onboarding</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              {/* Searchable Client Selector */}
              <SearchableClientSelect
                label="Target Client Organization"
                clients={organizations}
                value={orgId}
                onChange={(id) => setOrgId(id)}
              />

              <div>
                <label className="block font-bold text-slate-700 mb-1">Project Name / Deliverable Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Core System Implementation & Cloud Deployment"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Billing Model</label>
                  <select
                    value={billableType}
                    onChange={(e) => setBillableType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  >
                    <option value="FIXED_PRICE">Fixed Price (Milestone)</option>
                    <option value="MONTHLY_RETAINER">Monthly Retainer</option>
                    <option value="TIME_AND_MATERIALS">Time & Materials</option>
                    <option value="SAAS_ONBOARDING">SaaS Onboarding</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Project Budget (₹)</label>
                  <input
                    type="number"
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Project Manager (PM)</label>
                  <select
                    value={managerId}
                    onChange={(e) => setManagerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  >
                    {managers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Go-Live Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-500 space-y-1">
                <span className="font-bold text-slate-700 block">Initial Milestones Configured:</span>
                <p>1. Discovery & Architecture Blueprint (Completed)</p>
                <p>2. Core Implementation & Custom Integrations (In Progress)</p>
                <p>3. User Acceptance Testing & Go-Live Cutover (Pending)</p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
