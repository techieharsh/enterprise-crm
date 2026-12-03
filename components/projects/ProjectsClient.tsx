'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { formatExportCurrency, formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { SearchableClientSelect, ClientOption } from '@/components/ui/SearchableClientSelect';
import { SearchableManagerSelect } from '@/components/ui/SearchableManagerSelect';
import { Modal } from '@/components/ui/Modal';
import { validateProjectForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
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
  Search,
  CheckSquare,
  DollarSign,
  Building2,
  ChevronDown,
  ChevronRight,
  List,
  LayoutGrid,
  FolderKanban,
  RotateCcw,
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

type ViewMode = 'GROUPED' | 'LIST' | 'CARDS';
type StatusTab = 'ALL' | 'IN_PROGRESS' | 'COMPLETED' | 'RETAINER';

const STATUS_BADGE_CLASSES: Record<string, string> = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
  PLANNING: 'bg-amber-50 text-amber-700 border-amber-200',
  ON_HOLD: 'bg-slate-100 text-slate-700 border-slate-200',
};

const MILESTONE_BADGE_CLASSES: Record<string, string> = {
  COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 border-amber-300',
  PENDING: 'bg-slate-100 text-slate-700 border-slate-300',
};

export function ProjectsClient({ initialProjects, organizations, managers }: ProjectsClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectData[]>(initialProjects);

  // Filters & View State
  const [viewMode, setViewMode] = useState<ViewMode>('GROUPED');
  const [activeTab, setActiveTab] = useState<StatusTab>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('ALL');
  const [selectedManagerId, setSelectedManagerId] = useState<string>('ALL');

  // Expanded milestones state (first project expanded by default for quick editing)
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>(() =>
    initialProjects[0]?.id ? { [initialProjects[0].id]: true } : {}
  );
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});

  // Modals & Inline Editing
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
  const [formErrors, setFormErrors] = useState<FieldErrors<'organizationId' | 'name' | 'billableType' | 'budget' | 'managerId' | 'targetDate'>>({});

  // Client options with project counts for the client filter dropdown
  const clientsWithCounts = useMemo(() => {
    const counts = new Map<string, { id: string; name: string; count: number }>();
    for (const p of projects) {
      const existing = counts.get(p.organization.id);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(p.organization.id, {
          id: p.organization.id,
          name: p.organization.name,
          count: 1,
        });
      }
    }
    return Array.from(counts.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [projects]);

  // Unique managers present in projects
  const managersWithCounts = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const p of projects) {
      if (!p.manager) continue;
      const existing = map.get(p.manager.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.manager.id, { id: p.manager.id, name: p.manager.name, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [projects]);

  // Combined filter logic: status tab + client filter + manager filter + text search
  const filteredProjects = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return projects.filter((p) => {
      const matchesTab =
        activeTab === 'ALL'
          ? true
          : activeTab === 'IN_PROGRESS'
          ? p.status === 'IN_PROGRESS' || p.status === 'PLANNING'
          : activeTab === 'COMPLETED'
          ? p.status === 'COMPLETED'
          : p.billableType === 'MONTHLY_RETAINER';

      const matchesClient = selectedClientId === 'ALL' || p.organization.id === selectedClientId;
      const matchesManager = selectedManagerId === 'ALL' || p.manager?.id === selectedManagerId;

      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.organization.name.toLowerCase().includes(q) ||
        (p.manager?.name || '').toLowerCase().includes(q) ||
        p.billableType.replace(/_/g, ' ').toLowerCase().includes(q);

      return matchesTab && matchesClient && matchesManager && matchesSearch;
    });
  }, [projects, activeTab, selectedClientId, selectedManagerId, searchTerm]);

  // Group filtered projects by Client Organization
  const groupedByClient = useMemo(() => {
    const groups = new Map<
      string,
      { clientId: string; clientName: string; totalBudget: number; projects: ProjectData[] }
    >();
    for (const proj of filteredProjects) {
      const cid = proj.organization.id;
      const existing = groups.get(cid);
      if (existing) {
        existing.projects.push(proj);
        existing.totalBudget += proj.budget;
      } else {
        groups.set(cid, {
          clientId: cid,
          clientName: proj.organization.name,
          totalBudget: proj.budget,
          projects: [proj],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) => a.clientName.localeCompare(b.clientName));
  }, [filteredProjects]);

  const hasActiveFilters =
    activeTab !== 'ALL' ||
    selectedClientId !== 'ALL' ||
    selectedManagerId !== 'ALL' ||
    searchTerm.trim() !== '';

  const resetFilters = () => {
    setActiveTab('ALL');
    setSelectedClientId('ALL');
    setSelectedManagerId('ALL');
    setSearchTerm('');
  };

  const openNewProjectModal = (preselectedClientId?: string) => {
    setModalError(null);
    setFormErrors({});
    if (preselectedClientId) {
      setOrgId(preselectedClientId);
    } else if (selectedClientId !== 'ALL') {
      setOrgId(selectedClientId);
    }
    setShowModal(true);
  };

  const toggleProjectMilestones = (projectId: string) => {
    setExpandedMilestones((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const toggleClientGroup = (clientId: string) => {
    setCollapsedClients((prev) => ({ ...prev, [clientId]: !prev[clientId] }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const errs = validateProjectForm({
      organizationId: orgId,
      name: projectName,
      billableType,
      budget,
      managerId,
      targetDate,
    });
    setFormErrors(errs);
    if (hasErrors(errs)) {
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
      setExpandedMilestones((prev) => ({ ...prev, [data.project.id]: true }));
      setShowModal(false);
      setProjectName('');
      setModalError(null);
      setToast({
        type: 'success',
        title: 'Project Created',
        message: `Created project ${data.project.code} for ${data.project.organization.name}.`,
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
        message: `Milestone marked as ${nextStatus.replace('_', ' ')}.`,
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
        message: `Added milestone "${data.milestone.title}".`,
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
        title: 'Status Updated',
        message: `Project changed to ${newStatus.replace('_', ' ')}.`,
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
    if (!confirm(`Delete project ${code}? This will remove all associated milestones.`)) return;

    try {
      const res = await fetch(`/api/projects?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete project');

      setProjects((prev) => prev.filter((p) => p.id !== id));
      setToast({
        type: 'success',
        title: 'Project Removed',
        message: `Deleted project ${code}.`,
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
  const retainerProjects = projects.filter((p) => p.billableType === 'MONTHLY_RETAINER');

  const renderMilestonesPanel = (proj: ProjectData) => (
    <div className="bg-slate-50/80 border-t border-slate-100 px-4 py-3 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <span>Milestones ({proj.milestones.length})</span>
        <span className="text-[10px] font-normal text-slate-400">Change status from dropdown</span>
      </div>

      <div className="space-y-1.5">
        {proj.milestones.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between gap-2 text-xs bg-white px-3 py-2 rounded-xl border border-slate-200/70"
          >
            <span className="font-medium text-slate-700 truncate flex items-center gap-2">
              <CheckSquare
                className={`w-3.5 h-3.5 shrink-0 ${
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
              aria-label={`Status for milestone ${m.title}`}
              value={m.status}
              onChange={(e) => handleSetMilestoneStatus(proj.id, m.id, e.target.value)}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-lg cursor-pointer border focus:outline-none shrink-0 ${
                MILESTONE_BADGE_CLASSES[m.status] || MILESTONE_BADGE_CLASSES.PENDING
              }`}
            >
              <option value="PENDING">PENDING</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>
        ))}
      </div>

      {addingMilestoneFor === proj.id ? (
        <div className="pt-1 flex items-center gap-1.5">
          <input
            type="text"
            autoFocus
            placeholder="Enter milestone title..."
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
            type="button"
            onClick={() => handleAddMilestone(proj.id)}
            className="px-3 py-1.5 text-[11px] font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-xl cursor-pointer"
          >
            Add
          </button>
          <button
            type="button"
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
          type="button"
          onClick={() => {
            setAddingMilestoneFor(proj.id);
            setNewMilestoneTitle('');
          }}
          className="text-[11px] font-semibold text-purple-600 hover:text-purple-800 inline-flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-purple-50 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Milestone</span>
        </button>
      )}
    </div>
  );

  const projectExportColumns: ExportColumn<ProjectData>[] = useMemo(
    () => [
      { header: 'Code', accessor: (p) => p.code, widthWeight: 1.0 },
      { header: 'Project Name', accessor: (p) => p.name, widthWeight: 2.0 },
      { header: 'Client', accessor: (p) => p.organization?.name || '-', widthWeight: 1.6 },
      { header: 'Manager', accessor: (p) => p.manager?.name || 'Unassigned', widthWeight: 1.3 },
      { header: 'Billable Type', accessor: (p) => p.billableType.replace(/_/g, ' '), widthWeight: 1.3 },
      { header: 'Status', accessor: (p) => p.status.replace(/_/g, ' '), widthWeight: 1.1 },
      {
        header: 'Budget',
        accessor: (p) => formatExportCurrency(p.budget),
        widthWeight: 1.1,
        align: 'right',
      },
      {
        header: 'Milestones',
        accessor: (p) => {
          const done = p.milestones.filter((m) => m.status === 'COMPLETED').length;
          return `${done}/${p.milestones.length} completed`;
        },
        widthWeight: 1.2,
      },
      {
        header: 'Target End',
        accessor: (p) => formatExportDate(p.targetEndDate),
        widthWeight: 1.1,
      },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast Notification */}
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
            <span>
              {toast.title && <strong className="mr-1">{toast.title}:</strong>}
              {toast.message}
            </span>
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

      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            Projects
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {projects.length} projects across {clientsWithCounts.length} clients
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <ExportRecordsMenu
            filename="projects-records"
            title="Projects & Delivery Portfolio"
            subtitle={`Tab: ${activeTab}`}
            columns={projectExportColumns}
            rows={filteredProjects}
          />
          <button
            type="button"
            onClick={() => openNewProjectModal()}
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all active:scale-[0.98] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Compact 4-Card Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-stagger">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 crm-card-hover">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Total Budget</span>
            <DollarSign className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{formatCurrency(totalCommittedBudget)}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>In Progress</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{inProgressProjects.length} Active</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{completedProjects.length} Delivered</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Clients</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{clientsWithCounts.length} Accounts</div>
        </div>
      </div>

      {/* Filter, Search & View Mode Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {(
              [
                { key: 'ALL', label: `All (${projects.length})` },
                { key: 'IN_PROGRESS', label: `In Progress (${inProgressProjects.length})` },
                { key: 'COMPLETED', label: `Completed (${completedProjects.length})` },
                { key: 'RETAINER', label: `Retainers (${retainerProjects.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* View Mode Switcher */}
          <div
            role="group"
            aria-label="Project list layout"
            className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70 self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode('GROUPED')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'GROUPED' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              By Client
            </button>
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'LIST' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('CARDS')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                viewMode === 'CARDS' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
          </div>
        </div>

        {/* Search + Client Filter + Manager Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative lg:col-span-5">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search projects"
              placeholder="Search by client name, project name, code, or PM..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 bg-slate-50 focus:bg-white"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Clear project search"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by client"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
            >
              <option value="ALL">All Clients ({clientsWithCounts.length})</option>
              {clientsWithCounts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by project manager"
              value={selectedManagerId}
              onChange={(e) => setSelectedManagerId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer"
            >
              <option value="ALL">All Managers</option>
              {managersWithCounts.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-center justify-end">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="w-full lg:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {filteredProjects.length} shown
              </span>
            )}
          </div>
        </div>
      </div>

      {/* VIEW 1: GROUPED BY CLIENT (Shows Client <-> Project relationship clearly) */}
      {viewMode === 'GROUPED' && (
        <div className="space-y-4">
          {groupedByClient.map((group) => {
            const isGroupCollapsed = Boolean(collapsedClients[group.clientId]);
            return (
              <div
                key={group.clientId}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden"
              >
                {/* Client Group Header */}
                <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleClientGroup(group.clientId)}
                    className="flex items-center gap-2.5 text-left cursor-pointer group"
                  >
                    {isGroupCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                        {group.clientName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {group.projects.length} {group.projects.length === 1 ? 'project' : 'projects'} ·{' '}
                        {formatCurrency(group.totalBudget)} total
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openNewProjectModal(group.clientId)}
                      className="text-xs font-semibold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-xl inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Project
                    </button>
                  </div>
                </div>

                {/* Client's Linked Projects */}
                {!isGroupCollapsed && (
                  <div className="divide-y divide-slate-100">
                    {group.projects.map((proj) => {
                      const totalM = proj.milestones.length;
                      const doneM = proj.milestones.filter((m) => m.status === 'COMPLETED').length;
                      const pct = totalM > 0 ? Math.round((doneM / totalM) * 100) : 0;
                      const isExpanded = Boolean(expandedMilestones[proj.id]);

                      return (
                        <div key={proj.id}>
                          <div className="px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
                            {/* Left: Project Name & Code */}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-md border border-purple-200/60">
                                  {proj.code}
                                </span>
                                <span className="text-sm font-bold text-slate-900 truncate">
                                  {proj.name}
                                </span>
                                <span className="text-[10px] text-slate-400 uppercase font-medium">
                                  {proj.billableType.replace(/_/g, ' ')}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  {proj.manager?.name || 'Unassigned'}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  {formatDate(proj.targetEndDate)}
                                </span>
                              </div>
                            </div>

                            {/* Right: Progress, Status, Budget, Actions */}
                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                              <div className="w-28">
                                <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                                  <span>Progress</span>
                                  <span className="font-semibold text-slate-700">
                                    {doneM}/{totalM} ({pct}%)
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      pct === 100 ? 'bg-emerald-500' : 'bg-purple-600'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>

                              <select
                                aria-label={`Status for project ${proj.name}`}
                                value={proj.status}
                                onChange={(e) => handleUpdateProjectStatus(proj.id, e.target.value)}
                                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                                  STATUS_BADGE_CLASSES[proj.status] || STATUS_BADGE_CLASSES.PLANNING
                                }`}
                              >
                                <option value="PLANNING">PLANNING</option>
                                <option value="IN_PROGRESS">IN PROGRESS</option>
                                <option value="ON_HOLD">ON HOLD</option>
                                <option value="COMPLETED">COMPLETED</option>
                              </select>

                              <div className="text-sm font-bold text-slate-900 min-w-[80px] text-right">
                                {formatCurrency(proj.budget)}
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleProjectMilestones(proj.id)}
                                aria-expanded={isExpanded}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-purple-700 bg-slate-100 hover:bg-purple-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                              >
                                <span>Milestones ({totalM})</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteProject(proj.id, proj.code)}
                                title="Delete project"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && renderMilestonesPanel(proj)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: COMPACT LIST / TABLE VIEW */}
      {viewMode === 'LIST' && filteredProjects.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Milestones</th>
                  <th className="py-3 px-4">Manager</th>
                  <th className="py-3 px-4">Target Date</th>
                  <th className="py-3 px-4 text-right">Budget</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProjects.map((proj) => {
                  const totalM = proj.milestones.length;
                  const doneM = proj.milestones.filter((m) => m.status === 'COMPLETED').length;
                  const isExpanded = Boolean(expandedMilestones[proj.id]);

                  return (
                    <React.Fragment key={proj.id}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{proj.name}</div>
                          <div className="text-[10px] font-mono text-purple-700 mt-0.5">{proj.code}</div>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setSelectedClientId(proj.organization.id)}
                            className="font-semibold text-emerald-700 hover:underline text-left cursor-pointer"
                            title="Filter projects for this client"
                          >
                            {proj.organization.name}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Status for project ${proj.name}`}
                            value={proj.status}
                            onChange={(e) => handleUpdateProjectStatus(proj.id, e.target.value)}
                            className={`text-[10px] font-bold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer ${
                              STATUS_BADGE_CLASSES[proj.status] || STATUS_BADGE_CLASSES.PLANNING
                            }`}
                          >
                            <option value="PLANNING">PLANNING</option>
                            <option value="IN_PROGRESS">IN PROGRESS</option>
                            <option value="ON_HOLD">ON HOLD</option>
                            <option value="COMPLETED">COMPLETED</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => toggleProjectMilestones(proj.id)}
                            className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-purple-700 bg-slate-100 hover:bg-purple-50 px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            <span>
                              {doneM}/{totalM} done
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{proj.manager?.name || 'Unassigned'}</td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {formatDate(proj.targetEndDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                          {formatCurrency(proj.budget)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj.id, proj.code)}
                            title="Delete project"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={8} className="p-0">
                            {renderMilestonesPanel(proj)}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: CLEAN CARDS VIEW */}
      {viewMode === 'CARDS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((proj) => {
            const totalM = proj.milestones.length;
            const doneM = proj.milestones.filter((m) => m.status === 'COMPLETED').length;
            const pct = totalM > 0 ? Math.round((doneM / totalM) * 100) : 0;
            const isExpanded = Boolean(expandedMilestones[proj.id]);

            return (
              <div
                key={proj.id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-md border border-purple-200/60">
                          {proj.code}
                        </span>
                        <select
                          aria-label={`Status for project ${proj.name}`}
                          value={proj.status}
                          onChange={(e) => handleUpdateProjectStatus(proj.id, e.target.value)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border focus:outline-none cursor-pointer ${
                            STATUS_BADGE_CLASSES[proj.status] || STATUS_BADGE_CLASSES.PLANNING
                          }`}
                        >
                          <option value="PLANNING">PLANNING</option>
                          <option value="IN_PROGRESS">IN PROGRESS</option>
                          <option value="ON_HOLD">ON HOLD</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 mt-2">{proj.name}</h3>
                      <button
                        type="button"
                        onClick={() => setSelectedClientId(proj.organization.id)}
                        className="text-xs font-semibold text-emerald-700 hover:underline mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {proj.organization.name}
                      </button>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-bold text-slate-900">{formatCurrency(proj.budget)}</div>
                      <div className="text-[10px] uppercase text-slate-400 font-medium mt-0.5">
                        {proj.billableType.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Progress</span>
                      <span className="font-semibold text-slate-800">
                        {pct}% ({doneM}/{totalM} done)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct === 100 ? 'bg-emerald-500' : 'bg-purple-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-purple-600" />
                      {proj.manager?.name || 'Unassigned'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(proj.targetEndDate)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleProjectMilestones(proj.id)}
                        className="text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg cursor-pointer"
                      >
                        Milestones ({totalM})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id, proj.code)}
                        title="Delete project"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && renderMilestonesPanel(proj)}
              </div>
            );
          })}
        </div>
      )}

      {filteredProjects.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center text-slate-400">
          <Briefcase className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">No matching projects found</p>
          <p className="text-xs text-slate-400 mt-1">
            Try clearing your search or filter selections, or create a new project.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All Filters
            </button>
          )}
        </div>
      )}

      {/* CREATE NEW PROJECT MODAL */}
      <Modal
        isOpen={showModal}
        onClose={() => {
          setModalError(null);
          setShowModal(false);
        }}
        ariaLabel="Create New Project"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Create New Project</h3>
                  <p className="text-[11px] text-slate-500">Link a new project to a client account</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setShowModal(false);
                }}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleCreate} className="space-y-4 text-xs">
              {modalError && (
                <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-start justify-between gap-2 text-xs">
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

              <div>
                <SearchableClientSelect
                  label="Client Organization"
                  clients={organizations}
                  value={orgId}
                  onChange={(id) => {
                    setOrgId(id);
                    if (formErrors.organizationId) setFormErrors((p) => ({ ...p, organizationId: undefined }));
                  }}
                  required
                />
                <FormFieldError message={formErrors.organizationId} />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Project Name
                  <RequiredMark />
                </label>
                <input
                  type="text"
                  placeholder="e.g. Core System Implementation"
                  value={projectName}
                  aria-invalid={Boolean(formErrors.name)}
                  onChange={(e) => {
                    setProjectName(e.target.value);
                    if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium focus:ring-2 ${
                    formErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-purple-500/20'
                  }`}
                />
                <FormFieldError message={formErrors.name} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Billing Type
                    <RequiredMark />
                  </label>
                  <select
                    value={billableType}
                    onChange={(e) => setBillableType(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-semibold"
                  >
                    <option value="FIXED_PRICE">Fixed Price</option>
                    <option value="MONTHLY_RETAINER">Monthly Retainer</option>
                    <option value="TIME_AND_MATERIALS">Time & Materials</option>
                    <option value="SAAS_ONBOARDING">SaaS Onboarding</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Budget (₹)
                    <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={budget}
                    aria-invalid={Boolean(formErrors.budget)}
                    onChange={(e) => {
                      setBudget(e.target.value);
                      if (formErrors.budget) setFormErrors((p) => ({ ...p, budget: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 font-semibold ${
                      formErrors.budget ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={formErrors.budget} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <SearchableManagerSelect
                    label="Project Manager"
                    managers={managers}
                    value={managerId}
                    onChange={(id) => {
                      setManagerId(id);
                      if (formErrors.managerId) setFormErrors((p) => ({ ...p, managerId: undefined }));
                    }}
                    required
                  />
                  <FormFieldError message={formErrors.managerId} />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Target Date
                    <RequiredMark />
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    aria-invalid={Boolean(formErrors.targetDate)}
                    onChange={(e) => {
                      setTargetDate(e.target.value);
                      if (formErrors.targetDate) setFormErrors((p) => ({ ...p, targetDate: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 font-semibold ${
                      formErrors.targetDate ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={formErrors.targetDate} />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalError(null);
                    setShowModal(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create Project
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
