import React from 'react';
import { prisma } from '@/lib/prisma';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Users2, Target, Filter, Star, User } from 'lucide-react';

export const revalidate = 0;

export default async function LeadsPage() {
  const leads = await prisma.lead.findMany({
    include: { assignedTo: true },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Target className="w-6 h-6 text-blue-600" />
            Lead Qualification & Ingestion
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated scoring, intake webhooks, and round-robin rep assignment
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Lead Title / Opportunity</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Assigned Rep</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No open leads at this moment.
                  </td>
                </tr>
              ) : (
                leads.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{l.title}</td>
                    <td className="py-3 px-4 text-slate-800">{l.company}</td>
                    <td className="py-3 px-4 text-slate-600">{l.contactName} ({l.email})</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">{l.source}</td>
                    <td className="py-3 px-4 font-bold text-blue-600">{l.score}/100</td>
                    <td className="py-3 px-4 text-slate-600">{l.assignedTo?.name || 'Unassigned'}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{l.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
