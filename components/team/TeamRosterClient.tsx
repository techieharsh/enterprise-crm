'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  Shield,
  UserCheck,
  ArrowRight,
  Loader2,
  UserPlus,
  Plus,
  Search,
  Trash2,
  Mail,
  Building2,
  X,
  KeyRound,
  Sparkles,
  Filter,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Users
} from 'lucide-react';
import { UserRole, ROLE_CONFIGS } from '@/lib/permissions';
import { FEATURES } from '@/lib/features';
import { ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { Modal } from '@/components/ui/Modal';
import { validateEmployeeForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  title: string | null;
  phone?: string | null;
  team: { name: string } | null;
  _count: {
    assignedDeals: number;
    managedProjects: number;
    assignedTickets: number;
  };
}

interface TeamRosterClientProps {
  initialMembers: TeamMember[];
  currentUserRole: string;
}

export function TeamRosterClient({ initialMembers, currentUserRole }: TeamRosterClientProps) {
  const router = useRouter();
  const [members, setMembers] = useState<TeamMember[]>(initialMembers);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(15);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('SALES_REP');
  const [department, setDepartment] = useState('Sales & Commercial');
  const [title, setTitle] = useState('');
  const [phone, setPhone] = useState('');
  const [formErrors, setFormErrors] = useState<FieldErrors<'name' | 'email' | 'department' | 'role' | 'phone'>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const availableRoles: { value: UserRole; label: string; desc: string }[] = [
    { value: 'SUPER_ADMIN', label: 'Super Admin', desc: 'Full unrestricted access across all 14 modules' },
    { value: 'SALES_MANAGER', label: 'Sales Manager', desc: 'Leads, Deals Pipeline, Accounts & Campaigns' },
    { value: 'SALES_REP', label: 'Sales Rep', desc: 'Assigned Leads, Kanban Opportunities & Customer Calls' },
    { value: 'PROJECT_MANAGER', label: 'Project Manager', desc: 'Client Delivery Projects, Milestones & Timesheets' },
    { value: 'SUPPORT_AGENT', label: 'Support Agent', desc: 'Helpdesk Tickets, SLA Queue & Customer Portal' },
    { value: 'FINANCE_ADMIN', label: 'Finance Admin', desc: 'Invoices, Cash Collections & E-Sign Contracts' },
  ];

  const departments = [
    'Executive Leadership',
    'Sales & Commercial',
    'Delivery & Engineering',
    'Customer Success & Support',
    'Finance & Billing',
  ];

  // Dynamic filter matching
  const filteredMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return members.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.department && m.department.toLowerCase().includes(q)) ||
        (m.title && m.title.toLowerCase().includes(q)) ||
        m.role.toLowerCase().includes(q);

      const matchesDept =
        selectedDepartment === 'ALL' ||
        (m.department && m.department.toLowerCase() === selectedDepartment.toLowerCase());

      const matchesRole = selectedRole === 'ALL' || m.role === selectedRole;

      return matchesSearch && matchesDept && matchesRole;
    });
  }, [members, searchQuery, selectedDepartment, selectedRole]);

  // Paginated slice
  const totalItems = filteredMembers.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedMembers = useMemo(() => {
    if (pageSize >= 1000) return filteredMembers;
    const startIndex = (currentPage - 1) * pageSize;
    return filteredMembers.slice(startIndex, startIndex + pageSize);
  }, [filteredMembers, currentPage, pageSize]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const errs = validateEmployeeForm({ name, email, department, role, phone });
    setFormErrors(errs);
    if (hasErrors(errs)) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          role,
          department,
          title: title.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to onboard employee');
      }

      setMembers((prev) => [data.employee, ...prev]);
      setShowAddModal(false);
      setName('');
      setEmail('');
      setTitle('');
      setPhone('');
      setFormErrors({});
      setServerError(null);
      setToastMessage(
        `Onboarded ${data.employee.name} (${data.employee.role})! They can now log in at /login with their email.`
      );
      setTimeout(() => setToastMessage(null), 5000);
      router.refresh();
    } catch (err: any) {
      setServerError(err.message || 'Error creating employee');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    try {
      const res = await fetch('/api/team/role', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, newRole }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update role');
      }

      setMembers((prev) =>
        prev.map((m) => (m.id === userId ? { ...m, role: newRole } : m))
      );

      setToastMessage(`Updated ${data.user.name}'s role to ${newRole} in database!`);
      setTimeout(() => setToastMessage(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating role');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteEmployee = async (userId: string, memberName: string) => {
    if (!confirm(`Are you sure you want to offboard employee "${memberName}" from the CRM database?`)) return;

    try {
      const res = await fetch(`/api/team?id=${userId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete employee');

      setMembers((prev) => prev.filter((m) => m.id !== userId));
      setToastMessage(`Offboarded employee "${memberName}" successfully.`);
      setTimeout(() => setToastMessage(null), 3000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error offboarding employee');
    }
  };

  const handleImpersonate = async (targetEmail: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');

      router.push(data.redirectUrl || '/');
      router.refresh();
    } catch (e: any) {
      alert(e.message || 'Failed to switch into user session');
    }
  };

  const teamExportColumns: ExportColumn<TeamMember>[] = useMemo(
    () => [
      { header: 'Name', accessor: (m) => m.name, widthWeight: 1.5 },
      { header: 'Email', accessor: (m) => m.email, widthWeight: 2.0 },
      { header: 'Role', accessor: (m) => ROLE_CONFIGS[m.role as UserRole]?.label || m.role, widthWeight: 1.5 },
      { header: 'Department', accessor: (m) => m.department || 'General', widthWeight: 1.5 },
      { header: 'Title', accessor: (m) => m.title || '-', widthWeight: 1.4 },
      { header: 'Deals', accessor: (m) => m._count.assignedDeals, widthWeight: 0.7, align: 'center' },
      { header: 'Projects', accessor: (m) => m._count.managedProjects, widthWeight: 0.8, align: 'center' },
    ],
    []
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl flex items-center justify-between shadow-premium animate-slide-down">
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            {toastMessage}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold font-mono bg-white px-2 py-0.5 rounded-full border border-emerald-200">
            Database Synced
          </span>
        </div>
      )}

      {/* Control & Filter Ribbon */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search staff by name, email, title, or role..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white font-medium transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Department, Role & Page Size Filters */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {/* Department Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold">Dept:</span>
              <select
                value={selectedDepartment}
                onChange={(e) => {
                  setSelectedDepartment(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold">Role:</span>
              <select
                value={selectedRole}
                onChange={(e) => {
                  setSelectedRole(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <option value="ALL">All Roles</option>
                {availableRoles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Page Size */}
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2.5">
              <span className="text-slate-400 font-bold">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={1000}>All</option>
              </select>
            </div>

            <ExportRecordsMenu
              filename="team-roster-records"
              title="Team Directory & Roster"
              subtitle={`Department: ${selectedDepartment} | Role: ${selectedRole}`}
              columns={teamExportColumns}
              rows={filteredMembers}
            />

            {/* Onboard Employee Action Button */}
            {currentUserRole === 'SUPER_ADMIN' && (
              <button
                onClick={() => {
                  setFormErrors({});
                  setServerError(null);
                  setShowAddModal(true);
                }}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-glow-blue hover:shadow-lg transition-all active:scale-[0.98] flex items-center gap-1.5 cursor-pointer ml-auto sm:ml-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Onboard Employee</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Filters Notification */}
        {(searchQuery || selectedDepartment !== 'ALL' || selectedRole !== 'ALL') && (
          <div className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl text-slate-600 border border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-900">
                Found {totalItems} employee{totalItems === 1 ? '' : 's'}
              </span>
              {searchQuery && (
                <span className="bg-blue-100 text-blue-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Search: "{searchQuery}"
                </span>
              )}
              {selectedDepartment !== 'ALL' && (
                <span className="bg-indigo-100 text-indigo-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Dept: {selectedDepartment}
                </span>
              )}
              {selectedRole !== 'ALL' && (
                <span className="bg-purple-100 text-purple-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  Role: {ROLE_CONFIGS[selectedRole as UserRole]?.label || selectedRole}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDepartment('ALL');
                setSelectedRole('ALL');
                setCurrentPage(1);
              }}
              className="text-blue-600 hover:text-blue-700 font-bold text-[11px] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-5">Member Name & Email</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Assigned Role & RBAC</th>
                <th className="py-3.5 px-4">Job Title</th>
                <th className="py-3.5 px-4">Active Workloads</th>
                <th className="py-3.5 px-5 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No team members match your criteria</p>
                    <p className="text-[11px] text-slate-400 mt-1">Try clearing your filters or search keywords</p>
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-black flex items-center justify-center text-xs flex-shrink-0 shadow-2xs">
                          {member.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{member.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{member.department || 'General'}</div>
                      <div className="text-[10px] text-slate-400">{member.team?.name || 'Enterprise Staff'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {currentUserRole === 'SUPER_ADMIN' ? (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={member.role}
                            disabled={updatingId === member.id}
                            onChange={(e) => handleRoleChange(member.id, e.target.value)}
                            className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer disabled:opacity-50"
                          >
                            {availableRoles.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                          {updatingId === member.id && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {member.role.replace('_', ' ')}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">
                      {member.title || 'Staff Specialist'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-[10px] flex-wrap">
                        {member._count.assignedDeals > 0 && (
                          <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold border border-blue-100">
                            {member._count.assignedDeals} Deals
                          </span>
                        )}
                        {member._count.managedProjects > 0 && (
                          <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-bold border border-purple-100">
                            {member._count.managedProjects} Projects
                          </span>
                        )}
                        {FEATURES.tickets && member._count.assignedTickets > 0 && (
                          <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-bold border border-amber-100">
                            {member._count.assignedTickets} Tickets
                          </span>
                        )}
                        {member._count.assignedDeals === 0 &&
                          member._count.managedProjects === 0 &&
                          (!FEATURES.tickets || member._count.assignedTickets === 0) && (
                            <span className="text-slate-400 text-[10px] italic">Ready for assignment</span>
                          )}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleImpersonate(member.email)}
                          title={`Login as ${member.name} to view CRM through their permissions`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1.5 rounded-lg border border-indigo-200/60 transition-colors cursor-pointer shadow-2xs"
                        >
                          <span>Login As</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        {currentUserRole === 'SUPER_ADMIN' && (
                          <button
                            onClick={() => handleDeleteEmployee(member.id, member.name)}
                            title={`Offboard ${member.name}`}
                            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{(currentPage - 1) * pageSize + 1}</span> to{' '}
              <span className="font-bold text-slate-800">
                {Math.min(currentPage * pageSize, totalItems)}
              </span>{' '}
              of <span className="font-bold text-slate-800">{totalItems}</span> employees
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, idx) => {
                  let pageNumber = idx + 1;
                  if (totalPages > 7 && currentPage > 4) {
                    pageNumber = currentPage - 3 + idx;
                    if (pageNumber > totalPages) return null;
                  }
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                        currentPage === pageNumber
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ONBOARD NEW EMPLOYEE MODAL */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        ariaLabel="Onboard New Employee"
        panelClassName="max-w-lg p-5 sm:p-6 space-y-4"
      >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Onboard New Employee</h3>
                  <p className="text-[11px] text-slate-500">Create employee profile, assign department & role</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form noValidate onSubmit={handleAddEmployee} className="space-y-3.5 text-xs">
              {serverError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 font-semibold">
                  {serverError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Employee Full Name <RequiredMark />
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={name}
                    aria-invalid={Boolean(formErrors.name)}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      formErrors.name ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={formErrors.name} />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Work Email Address <RequiredMark />
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. rahul.sharma@company.com"
                    value={email}
                    aria-invalid={Boolean(formErrors.email)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) setFormErrors((p) => ({ ...p, email: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 font-mono text-[11px] ${
                      formErrors.email ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <FormFieldError message={formErrors.email} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Department <RequiredMark />
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-bold cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Assigned Role <RequiredMark />
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 font-bold text-indigo-700 cursor-pointer"
                  >
                    {availableRoles.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Job Title / Designation</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Cloud Solutions Architect"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={phone}
                    aria-invalid={Boolean(formErrors.phone)}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 border rounded-xl text-slate-800 bg-slate-50 focus:bg-white font-medium ${
                      formErrors.phone ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  <FormFieldError message={formErrors.phone} />
                </div>
              </div>

              {/* Login Info Card */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  <span>How the new employee logs in:</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  1. Visit <span className="font-mono text-blue-600 font-semibold">/login</span> and enter their work email: <span className="font-mono text-slate-800 font-semibold">{email || 'employee-email@company.com'}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  2. Default temporary password: <span className="font-mono font-bold text-slate-800">demo123</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  3. The dynamic RBAC engine automatically unlocks only the modules permitted for their role ({role}).
                </p>
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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
                  Onboard & Save Employee
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
}
