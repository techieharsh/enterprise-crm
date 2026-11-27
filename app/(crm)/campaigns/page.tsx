import React from 'react';
import { prisma } from '@/lib/prisma';
import { formatDate } from '@/lib/utils';
import { MailCheck, Send, Users, MousePointerClick, Eye, ArrowRight } from 'lucide-react';

export const revalidate = 0;

export default async function CampaignsPage() {
  const campaigns = await prisma.campaign.findMany({
    include: {
      creator: true,
      dripSteps: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <MailCheck className="w-6 h-6 text-blue-600" />
            Marketing Campaigns & Drip Sequences
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated email nurture sequences, client onboarding series, and product announcements
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((c) => (
          <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                  {c.status}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-2">{c.name}</h3>
                <p className="text-xs text-slate-500">Target: {c.targetSegment.replace('_', ' ')}</p>
              </div>
              <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-700 px-2 py-1 rounded">
                {c.type.replace('_', ' ')}
              </span>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg text-center">
              <div>
                <div className="text-[10px] text-slate-400">Audience Sent</div>
                <div className="text-sm font-bold text-slate-800">{c.sentCount} / {c.audienceCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Open Rate</div>
                <div className="text-sm font-bold text-blue-600">
                  {c.sentCount > 0 ? Math.round((c.openCount / c.sentCount) * 100) : 0}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">CTR</div>
                <div className="text-sm font-bold text-emerald-600">
                  {c.openCount > 0 ? Math.round((c.clickCount / c.openCount) * 100) : 0}%
                </div>
              </div>
            </div>

            {/* Drip Steps */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Sequence Steps ({c.dripSteps.length})
              </div>
              {c.dripSteps.map((s) => (
                <div key={s.id} className="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
                  <div className="font-medium text-slate-800 flex items-center justify-between">
                    <span>Step {s.stepNumber}: {s.subject}</span>
                    <span className="text-[10px] text-slate-400 font-mono">Day +{s.delayDays}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
