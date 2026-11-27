import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { UserRole, ROLE_CONFIGS } from '@/lib/permissions';

interface PermissionDeniedProps {
  role: UserRole;
  moduleName: string;
}

export function PermissionDenied({ role, moduleName }: PermissionDeniedProps) {
  const config = ROLE_CONFIGS[role] || ROLE_CONFIGS.SALES_REP;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-200 shadow-sm">
        <ShieldAlert className="w-8 h-8" />
      </div>

      <span className="text-[11px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-3 py-1 rounded-full mb-3">
        Role-Based Access Control Block
      </span>

      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
        Access Restricted to {moduleName}
      </h1>

      <p className="text-sm text-slate-500 max-w-md mt-2">
        Your current active role <span className="font-semibold text-slate-800">({config.label})</span> does not have authorization to view or modify this module.
      </p>

      <div className="mt-4 p-4 rounded-xl bg-slate-100/80 border border-slate-200 text-left text-xs max-w-md w-full space-y-1.5">
        <div className="font-bold text-slate-700 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-slate-400" />
          Configured Role Permissions:
        </div>
        <p className="text-slate-500 leading-relaxed">
          {config.description}
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-md transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Authorized Dashboard
        </Link>
      </div>
    </div>
  );
}
