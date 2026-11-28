'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { SearchableManagerSelect } from '@/components/ui/SearchableManagerSelect';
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
  CheckSquare,
  Sparkles,
  TrendingUp,
  DollarSign
} from 'lucide-react';
import { MiniSparkline } from '@/components/charts/MiniSparkline';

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
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string; title?: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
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
    setModalError(null);
    if (!orgId || !projectName.trim()) {
      setModalError('Please select a target client organization and specify a project title.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: projectName.trim(),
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
      setModalError(null);
      setToast({
        type: 'success',
        title: 'Project Initialized',
        message: `Created project ${data.project.code} for ${data.project.organization.name}!`,
      });
      setTimeout(() => setToast(null), 4000);
      router.refresh();
    } catch (err: any) {
      setModalError(err.message || 'Error creating project. Please try again.');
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
      setToast({
        type: 'success',
        title: 'Milestone Updated',
        message: `Milestone marked as ${nextStatus.replace('_', ' ')}!`,
      });
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      setToast({
        type: 'error',
        title: 'Update Error',
        message: err.message || 'Error updating milestone',
      });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleAddMilestone = async (projectId: string) => {
    if (!newMilestoneTitle.trim()) return;

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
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
      setToast({
        type: 'success',
        title: 'Milestone Added',
        message: `Added milestone "${data.milestone.title}"!`,
      });
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      setToast({
        type: 'error',
        title: 'Milestone Error',
        message: err.message || 'Error adding milestone',
      });
      setTimeout(() => setToast(null), 4000);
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
      setToast({
        type: 'success',
        title: 'Project Status Updated',
        message: `Project status changed to ${newStatus.replace('_', ' ')}!`,
      });
      setTimeout(() => setToast(null), 3000);
    } catch (err: any) {
      setToast({
        type: 'error',
        title: 'Status Update Error',
        message: err.message || 'Error updating project status',
      });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleDeleteProject = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete project ${code}? This will remove all associated milestones.`)) return;

    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete project');

      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast({
        type: 'success',
        title: 'Project Removed',
        message: `Deleted project ${code}`,
      });
      setTimeout(() => setToast(null), 3000);
      router.refresh();
    } catch (err: any) {
      setToast({
        type: 'error',
        title: 'Deletion Error',
        message: err.message || 'Error deleting project',
      });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const totalCommittedBudget = projects.reduce((sum, p) => sum + p.budget, 0);
  const inProgressProjects = projects.filter((p) => p.status === 'IN_PROGRESS' || p.status === 'PLANNING');
  const completedProjects = projects.filter((p) => p.status === 'COMPLETED');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Professional Toast Notification */}
      {toast && (
        <div
          className={`border text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-premium animate-slide-down ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2.5">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <div>
              {toast.title && <span className="font-bold mr-1.5">{toast.title}:</span>}
              <span>{toast.message}</span>
            </div>
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono font-bold bg-white px-2 py-0.5 rounded-full border ${
                toast.type === 'error'
                  ? 'text-rose-600 border-rose-200'
                  : 'text-emerald-600 border-emerald-200'
              }`}
            >
              {toast.type === 'error' ? 'Action Required' : 'Delivery Synchronized'}
            </span>
            <button
              onClick={() => setToast(null)}
              className={`p-0.5 rounded hover:bg-black/5 ${
                toast.type === 'error' ? 'text-rose-400 hover:text-rose-700' : 'text-emerald-400 hover:text-emerald-700'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Header and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shadow-2xs">
              <Briefcase className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Client Delivery & Retainer Projects
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tracking {projects.length} client implementations, milestones, and billable engineering tasks
          </p>
        </div>

        <button
          onClick={() => {
            setModalError(null);
            setShowModal(true);
          }}
          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-glow-purple hover:shadow-lg transition-all transform hover:-translate-y-0.5 flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Client Project</span>
        </button>
      </div>

      {/* Project Intelligence Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Committed Budget</span>
            <DollarSign className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{formatCurrency(totalCommittedBudget)}</div>
          <div className="text-[10px] text-purple-600 font-bold mt-1">
            Across {projects.length} accounts
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Active Implementations</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{inProgressProjects.length} Live</div>
          <div className="text-[10px] text-blue-600 font-bold mt-1">
            100% on milestone pace
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Completed Projects</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{completedProjects.length} Delivered</div>
          <div className="text-[10px] text-emerald-600 font-bold mt-1">
            Signed off by clients
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Velocity Index</span>
            <Sparkles className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black text-slate-900">94.8%</div>
          <div className="text-[10px] text-indigo-600 font-bold mt-1">
            On-time delivery SLA
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-premium">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'IN_PROGRESS', 'COMPLETED', 'RETAINER'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-purple-600 text-white shadow-glow-purple'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL'
                ? `All (${projects.length})`
                : tab === 'IN_PROGRESS'
                ? `In Progress (${inProgressProjects.length})`
                : tab === 'COMPLETED'
                ? `Completed (${completedProjects.length})`
                : 'Retainers'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search projects, client, code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-200/80 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 bg-slate-50 focus:bg-white transition-all shadow-2xs font-medium"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredProjects.map((proj) => {
          const totalMilestones = proj.milestones.length;
          const completedMilestones = proj.milestones.filter((m) => m.status === 'COMPLETED').length;
          const progressPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

          return (
            <div
              key={proj.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-premium space-y-4 hover:shadow-premium-hover hover:-translate-y-0.5 transition-all duration-300 relative group overflow-hidden"
            >
              {/* Top Accent Line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 opacity-80" />

              {/* Project Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] bg-purple-50 text-purple-700 font-bold px-2.5 py-0.5 rounded-full border border-purple-200/60">
                      {proj.code}
                    </span>
                    <select
                      value={proj.status}
                      onChange={(e) => handleUpdateProjectStatus(proj.id, e.target.value)}
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-transparent focus:outline-none cursor-pointer transition-colors ${
                        proj.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : proj.status === 'IN_PROGRESS'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      <option value="PLANNING">PLANNING</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="ON_HOLD">ON HOLD</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 mt-2 leading-snug group-hover:text-purple-700 transition-colors">
                    {proj.name}
                  </h3>
                  <div className="text-xs font-bold text-emerald-700 mt-0.5">{proj.organization.name}</div>
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="text-base font-black text-slate-900">{formatCurrency(proj.budget)}</div>
                  <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mt-0.5">
                    {proj.billableType.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Dynamic Milestone Progress Bar */}
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 mb-1.5 font-medium">
                  <span>Delivery Trajectory</span>
                  <span className="font-bold text-slate-800">
                    {progressPercent}% ({completedMilestones}/{totalMilestones} done)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/50">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      progressPercent === 100
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                    }`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Interactive Milestones List */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <span>Milestones & Gates ({totalMilestones})</span>
                  <span className="text-[10px] text-slate-400 lowercase italic font-normal">
                    (click badge to toggle)
                  </span>
                </div>

                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {proj.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs bg-slate-50 hover:bg-slate-100/90 p-2.5 rounded-xl transition-colors group/m border border-slate-100"
                    >
                      <span className="font-semibold text-slate-700 truncate pr-2 flex items-center gap-2">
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

                      <select
                        value={m.status}
                        onChange={(e) => handleSetMilestoneStatus(proj.id, m.id, e.target.value)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-lg cursor-pointer border transition-colors focus:outline-none ${
                          m.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : m.status === 'IN_PROGRESS'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-200 text-slate-700 border-slate-300'
                        }`}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="IN_PROGRESS">IN PROGRESS</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </div>
                  ))}
                </div>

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
                      className="flex-1 px-3 py-1.5 text-xs border border-purple-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                    <button
                      onClick={() => handleAddMilestone(proj.id)}
                      className="px-3 py-1.5 text-[11px] font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setAddingMilestoneFor(null);
                        setNewMilestoneTitle('');
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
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
                    className="w-full text-left text-[11px] font-bold text-purple-600 hover:text-purple-800 hover:bg-purple-50/50 py-1.5 px-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Milestone Phase</span>
                  </button>
                )}
              </div>

              {/* Footer info & cross-module actions */}
              <div className="pt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-600" />
                  PM: <span className="font-bold text-slate-700">{proj.manager?.name || 'Unassigned'}</span>
                </span>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-slate-400 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    Target: {formatDate(proj.targetEndDate)}
                  </span>

                  <button
                    onClick={() => handleDeleteProject(proj.id, proj.code)}
                    title="Delete project"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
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
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-400 shadow-premium">
          <Briefcase className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No client projects found</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting search or create a new client project.</p>
        </div>
      )}

      {/* CREATE NEW CLIENT PROJECT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shadow-2xs">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Create New Client Project</h3>
                  <p className="text-[11px] text-slate-500">Initiate implementation, retainer scope, or SLA onboarding</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setModalError(null);
                  setShowModal(false);
                }}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              {modalError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-start justify-between gap-2 text-xs animate-slide-down">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-rose-900">Project Creation Notice</p>
                      <p className="text-rose-700 text-[11px] mt-0.5">{modalError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalError(null)}
                    className="text-rose-400 hover:text-rose-700 p-0.5 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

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
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium focus:ring-2 focus:ring-purple-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Billing Model</label>
                  <select
                    value={billableType}
                    onChange={(e) => setBillableType(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-bold"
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
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SearchableManagerSelect
                  label="Project Manager (PM)"
                  managers={managers}
                  value={managerId}
                  onChange={(id) => setManagerId(id)}
                  required
                />

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Go-Live Date</label>
                  <input
                    type="date"
                    required
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] text-slate-500 space-y-1">
                <span className="font-bold text-slate-700 block">Initial Milestones Configured:</span>
                <p>1. Discovery & Architecture Blueprint (Completed)</p>
                <p>2. Core Implementation & Custom Integrations (In Progress)</p>
                <p>3. User Acceptance Testing & Go-Live Cutover (Pending)</p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-glow-purple flex items-center gap-1.5"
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
