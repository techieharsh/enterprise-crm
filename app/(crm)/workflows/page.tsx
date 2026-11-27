import React from 'react';
import { prisma } from '@/lib/prisma';
import { formatDate } from '@/lib/utils';
import { Zap, Play, CheckCircle2, Sliders, Bell } from 'lucide-react';

export const revalidate = 0;

export default async function WorkflowsPage() {
  const workflows = await prisma.workflowRule.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" />
            Workflow Automation Rules
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Trigger-condition-action engine automating project provisioning, notifications, and invoicing
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {workflows.map((wf) => (
          <div key={wf.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{wf.name}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span className="font-semibold text-slate-700">Trigger:</span>
                  <span className="bg-slate-100 font-mono text-[10px] px-1.5 py-0.5 rounded text-slate-600">
                    {wf.triggerEvent}
                  </span>
                  <span>→</span>
                  <span className="font-semibold text-slate-700">Action:</span>
                  <span className="bg-blue-50 text-blue-700 font-mono text-[10px] px-1.5 py-0.5 rounded">
                    {wf.actionType}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Active
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
