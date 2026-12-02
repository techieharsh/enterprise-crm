'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Check, X, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { UserRole, ROLE_CONFIGS } from '@/lib/permissions';
import { isFeatureRouteEnabled } from '@/lib/features';

interface ModuleDef {
  name: string;
  route: string;
}

interface InteractivePermissionMatrixProps {
  initialPermissions: Record<string, string[]>;
  currentUserRole: string;
}

const modulesList: ModuleDef[] = [
  { name: 'Core Dashboard', route: '/' },
  { name: 'Deals & Pipeline', route: '/deals' },
  { name: 'Client Accounts (105)', route: '/accounts' },
  { name: 'Lead Ingestion', route: '/leads' },
  { name: 'Client Projects', route: '/projects' },
  { name: 'Billable Timesheets', route: '/timesheets' },
  { name: 'Helpdesk & SLA Tickets', route: '/tickets' },
  { name: 'Contracts & E-Sign', route: '/contracts' },
  { name: 'Invoices & Retainers', route: '/invoices' },
  { name: 'Marketing Drip Campaigns', route: '/campaigns' },
  { name: 'Workflow Event Rules', route: '/workflows' },
  { name: 'Audit Trail & Compliance', route: '/audit' },
].filter((mod) => isFeatureRouteEnabled(mod.route));

const rolesList: UserRole[] = [
  'SUPER_ADMIN',
  'SALES_MANAGER',
  'SALES_REP',
  'PROJECT_MANAGER',
  'SUPPORT_AGENT',
  'FINANCE_ADMIN',
];

export function InteractivePermissionMatrix({
  initialPermissions,
  currentUserRole,
}: InteractivePermissionMatrixProps) {
  const router = useRouter();
  const [permissions, setPermissions] = useState<Record<string, string[]>>(initialPermissions);
  const [loadingCell, setLoadingCell] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';

  const togglePermission = async (role: UserRole, route: string) => {
    if (!isSuperAdmin) return;
    if (role === 'SUPER_ADMIN' && route === '/') return; // Keep dashboard for super admin

    const currentRoutes = permissions[role] || [];
    const isCurrentlyAllowed = currentRoutes.includes(route);
    const newEnabled = !isCurrentlyAllowed;

    const cellKey = `${role}:${route}`;
    setLoadingCell(cellKey);

    try {
      const res = await fetch('/api/permissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          route,
          enabled: newEnabled,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update permission');
      }

      setPermissions((prev) => {
        const updated = { ...prev };
        if (newEnabled) {
          updated[role] = [...(updated[role] || []), route];
        } else {
          updated[role] = (updated[role] || []).filter((r) => r !== route);
        }
        return updated;
      });

      const moduleName = modulesList.find((m) => m.route === route)?.name || route;
      setNotification(`${newEnabled ? 'Unlocked' : 'Locked'} "${moduleName}" for ${ROLE_CONFIGS[role].label.split('/')[0]}!`);
      setTimeout(() => setNotification(null), 4000);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error updating permission');
    } finally {
      setLoadingCell(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-premium p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Interactive Module Permission Control
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isSuperAdmin
              ? 'Click any checkmark or cross below to instantly grant or revoke that module for that role in real time.'
              : 'Viewing role access configuration matrix.'}
          </p>
        </div>

        {isSuperAdmin && (
          <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Click any cell to toggle live
          </div>
        )}
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in">
          <span>{notification}</span>
          <span className="text-[10px] text-emerald-600 font-normal">Saved to Database & Configuration</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider">
              <th className="py-3 px-4">CRM Module / Route</th>
              {rolesList.map((r) => (
                <th key={r} className="py-3 px-3 text-center">
                  <span className="font-bold text-slate-800">{ROLE_CONFIGS[r].label.split('/')[0]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {modulesList.map((mod) => (
              <tr key={mod.route} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                  <span>{mod.name}</span>
                  <span className="font-mono text-[10px] text-slate-400 font-normal">{mod.route}</span>
                </td>

                {rolesList.map((r) => {
                  const allowedRoutes = permissions[r] || [];
                  const isAllowed = allowedRoutes.includes(mod.route);
                  const cellKey = `${r}:${mod.route}`;
                  const isLoading = loadingCell === cellKey;

                  return (
                    <td key={r} className="py-3 px-3 text-center">
                      <button
                        type="button"
                        disabled={!isSuperAdmin || isLoading}
                        onClick={() => togglePermission(r, mod.route)}
                        title={
                          isSuperAdmin
                            ? `Click to ${isAllowed ? 'Revoke' : 'Grant'} access to ${mod.name} for ${r}`
                            : `${isAllowed ? 'Granted' : 'Restricted'}`
                        }
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all ${
                          isSuperAdmin ? 'cursor-pointer hover:scale-110 active:scale-95' : 'cursor-default'
                        } ${
                          isAllowed
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        {isLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                        ) : isAllowed ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : (
                          <X className="w-4 h-4 stroke-[2]" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
