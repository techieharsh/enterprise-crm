'use client';

import React, { useState } from 'react';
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
  Sparkles
} from 'lucide-react';
import { UserRole } from '@/lib/permissions';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  title: string | null;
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
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('SALES_REP');
  const [department, setDepartment] = useState('Sales & Commercial');
  const [title, setTitle] = useState('');
  const [phone, setPhone] = useState('');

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

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      (m.department && m.department.toLowerCase().includes(q)) ||
      (m.title && m.title.toLowerCase().includes(q)) ||
      m.role.toLowerCase().includes(q)
    );
  });

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      alert('Please provide employee name and email.');
      return;
    }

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
      setToastMessage(
        `Onboarded ${data.employee.name} (${data.employee.role})! They can now log in at /login with their email.`
      );
      setTimeout(() => setToastMessage(null), 5000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error creating employee');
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

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            {toastMessage}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Database Synced</span>
        </div>
      )}

      {/* Main Roster Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Top Control Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-700">
              Active Staff Roster (<span className="font-bold text-slate-900">{members.length}</span> Team Members)
              <span className="text-slate-400 font-normal ml-2">
                (Dynamic live database-backed permissions)
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Super Administrators can onboard new employees, assign roles, and configure module access
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search Input */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search staff by name, email..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Onboard Employee Button */}
            {currentUserRole === 'SUPER_ADMIN' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer flex-shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Onboard Employee</span>
              </button>
            )}
          </div>
        </div>

        {/* Members Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Member Name & Email</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Assigned Role & RBAC</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Active Workloads</th>
                <th className="py-3 px-4 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">
                        {member.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{member.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{member.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{member.department || 'General'}</div>
                    <div className="text-[10px] text-slate-400">{member.team?.name || 'Enterprise Staff'}</div>
                  </td>
                  <td className="py-3 px-4">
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
                  <td className="py-3 px-4 text-slate-600 font-medium">
                    {member.title || 'Staff Specialist'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 text-[10px]">
                      {member._count.assignedDeals > 0 && (
                        <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                          {member._count.assignedDeals} Deals
                        </span>
                      )}
                      {member._count.managedProjects > 0 && (
                        <span className="bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded font-medium">
                          {member._count.managedProjects} Projects
                        </span>
                      )}
                      {member._count.assignedTickets > 0 && (
                        <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                          {member._count.assignedTickets} Tickets
                        </span>
                      )}
                      {member._count.assignedDeals === 0 &&
                        member._count.managedProjects === 0 &&
                        member._count.assignedTickets === 0 && (
                          <span className="text-slate-400 text-[10px] italic">Ready for assignment</span>
                        )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleImpersonate(member.email)}
                        title={`Login as ${member.name} to view CRM through their permissions`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                      >
                        <span>Login As</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>

                      {currentUserRole === 'SUPER_ADMIN' && (
                        <button
                          onClick={() => handleDeleteEmployee(member.id, member.name)}
                          title={`Offboard ${member.name}`}
                          className="p-1 rounded text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ONBOARD NEW EMPLOYEE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Onboard New Employee</h3>
                  <p className="text-[11px] text-slate-500">Create employee profile, assign department & role</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddEmployee} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Employee Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Work Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. rahul.sharma@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-[11px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold"
                  >
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 font-semibold text-indigo-700"
                  >
                    {availableRoles.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Job Title / Designation</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Cloud Solutions Architect"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-slate-800 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Login Info Card */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                  <span>How the new employee logs in:</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  1. Visit <span className="font-mono text-indigo-600 font-semibold">/login</span> and enter their work email: <span className="font-mono text-slate-800 font-semibold">{email || 'employee-email@company.com'}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  2. Default temporary password: <span className="font-mono font-bold text-slate-800">demo123</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  3. The dynamic RBAC engine automatically unlocks only the modules permitted for their role ({role}).
                </p>
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Onboard & Save Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
