'use client';

import React, { useMemo } from 'react';
import { formatDate } from '@/lib/utils';
import { formatExportDate, ExportColumn } from '@/lib/export';
import { ExportRecordsMenu } from '@/components/ui/ExportRecordsMenu';
import { History } from 'lucide-react';

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string | null;
  createdAt: string | Date;
  user: { name: string } | null;
}

interface AuditClientProps {
  auditLogs: AuditLogItem[];
}

export function AuditClient({ auditLogs }: AuditClientProps) {
  const auditExportColumns: ExportColumn<AuditLogItem>[] = useMemo(
    () => [
      { header: 'Timestamp', accessor: (l) => formatExportDate(l.createdAt), widthWeight: 1.1 },
      { header: 'User', accessor: (l) => l.user?.name || 'System Core', widthWeight: 1.2 },
      { header: 'Action', accessor: (l) => l.action, widthWeight: 1.2 },
      {
        header: 'Target Entity',
        accessor: (l) => `${l.entityType} (${l.entityId})`,
        widthWeight: 1.6,
      },
      { header: 'Audit Details', accessor: (l) => l.details || '-', widthWeight: 2.5 },
    ],
    []
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-slate-700" />
            Security &amp; Compliance Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Immutable log of system modifications, logins, financial edits, and RBAC events
          </p>
        </div>

        <ExportRecordsMenu
          filename="audit-trail-records"
          title="Security & Compliance Audit Trail"
          subtitle="Immutable CRM Activity & RBAC Log"
          columns={auditExportColumns}
          rows={auditLogs}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target Entity</th>
                <th className="py-3 px-4">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {auditLogs.map((log) => (
                <tr key={log.id} className="crm-row-hover">
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {log.user ? log.user.name : 'System Core'}
                  </td>
                  <td className="py-3 px-4">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[10px] text-blue-600">
                    {log.entityType} ({log.entityId})
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
