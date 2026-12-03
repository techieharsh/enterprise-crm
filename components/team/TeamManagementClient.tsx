'use client';

import React, { useState } from 'react';
import { 
  Users2, 
  ShieldCheck, 
  Building2, 
  Lock, 
  Briefcase, 
  Sparkles,
  Users,
  Shield,
  Layers,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import { TeamMember, TeamRosterClient } from './TeamRosterClient';
import { InteractivePermissionMatrix } from './InteractivePermissionMatrix';
import { ROLE_CONFIGS, UserRole } from '@/lib/permissions';

interface TeamManagementClientProps {
  initialMembers: TeamMember[];
  initialPermissions: Record<string, string[]>;
  currentUserRole: string;
}

export function TeamManagementClient({
  initialMembers,
  initialPermissions,
  currentUserRole,
}: TeamManagementClientProps) {
  const [activeTab, setActiveTab] = useState<'roster' | 'permissions'>('roster');

  // Compute summary metrics
  const totalEmployees = initialMembers.length;
  const uniqueDepartments = new Set(initialMembers.map((m) => m.department).filter(Boolean)).size;
  const superAdminCount = initialMembers.filter((m) => m.role === 'SUPER_ADMIN').length;
  const managerCount = initialMembers.filter((m) => m.role === 'SALES_MANAGER' || m.role === 'PROJECT_MANAGER').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-glow-blue">
              <Users2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Team Governance & Access Control
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Enterprise staff roster, multi-department team management & interactive role-based access control (RBAC)
          </p>
        </div>

        {/* Live Security Badge */}
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 shadow-2xs w-fit">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Dynamic RBAC Guard Active</span>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium crm-card-hover">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Total Team Members</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{totalEmployees} Staff</div>
          <div className="text-[10px] text-blue-600 font-bold mt-1">
            Across 5 Core Divisions
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Operational Departments</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{uniqueDepartments} Departments</div>
          <div className="text-[10px] text-indigo-600 font-bold mt-1">
            Sales, Delivery, Support & Ops
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Leadership & PMs</span>
            <Briefcase className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-xl font-black text-slate-900">{superAdminCount + managerCount} Leaders</div>
          <div className="text-[10px] text-purple-600 font-bold mt-1">
            {superAdminCount} C-Suite • {managerCount} Delivery/Sales Leads
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-premium">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>Security Framework</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900">6 RBAC Roles</div>
          <div className="text-[10px] text-emerald-600 font-bold mt-1">
            12 CRM Module Route Guards
          </div>
        </div>
      </div>

      {/* Modern Tabs Navigation Bar */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-premium flex items-center gap-1.5">
        <button
          onClick={() => setActiveTab('roster')}
          className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTab === 'roster'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-glow-blue'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Directory & Roster</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'roster'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {totalEmployees}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('permissions')}
          className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTab === 'permissions'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-glow-blue'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Role-Based Access Control (RBAC) Matrix</span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'permissions'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            12 Modules
          </span>
        </button>
      </div>

      {/* Tab 1: Staff Directory & Roster */}
      {activeTab === 'roster' && (
        <div className="space-y-4">
          <TeamRosterClient
            initialMembers={initialMembers}
            currentUserRole={currentUserRole}
          />
        </div>
      )}

      {/* Tab 2: RBAC Permission Matrix & Governance */}
      {activeTab === 'permissions' && (
        <div className="space-y-6">
          <InteractivePermissionMatrix
            initialPermissions={initialPermissions}
            currentUserRole={currentUserRole}
          />

          {/* Role Governance Reference Grid */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Sliders className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Role Capabilities & Authorization Reference
                </h3>
                <p className="text-[11px] text-slate-500">
                  Overview of privileges and route guard behaviors enforced across staff sessions
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(Object.keys(ROLE_CONFIGS) as UserRole[])
                .filter((r) => r !== 'CLIENT_USER')
                .map((roleKey) => {
                  const cfg = ROLE_CONFIGS[roleKey];
                  const allowedCount = (initialPermissions[roleKey] || cfg.allowedRoutes).length;

                  return (
                    <div
                      key={roleKey}
                      className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-900">
                          {cfg.label.split('/')[0]}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          {allowedCount} / 12 Routes
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {cfg.description}
                      </p>
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-400">
                        <span>Role ID: <span className="font-mono">{roleKey}</span></span>
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Enforced
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
