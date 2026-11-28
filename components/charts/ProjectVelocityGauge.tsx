'use client';

import React from 'react';
import { ShieldCheck, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

interface ProjectVelocityGaugeProps {
  slaComplianceRate?: number; // e.g. 98
  activeProjectsCount: number;
  totalTeamMembers: number;
  slaBreachedCount: number;
}

export function ProjectVelocityGauge({
  slaComplianceRate = 98.4,
  activeProjectsCount,
  totalTeamMembers,
  slaBreachedCount,
}: ProjectVelocityGaugeProps) {
  // SVG circular arc calculation
  const size = 150;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Use a 270 degree arc (leave bottom 90 deg open)
  const arcFraction = 0.75;
  const arcLength = circumference * arcFraction;
  const progressLength = (slaComplianceRate / 100) * arcLength;
  const strokeDashoffset = arcLength - progressLength;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-premium transition-all duration-300 hover:shadow-premium-hover flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Delivery Health & SLA Index</h3>
          <p className="text-xs text-slate-500 mt-0.5">Real-time service reliability and team throughput</p>
        </div>
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Operational
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
        {/* Circular Gauge */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="transform rotate-[135deg] overflow-visible"
          >
            {/* Background Arc */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#f1f5f9"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeLinecap="round"
            />
            {/* Progress Arc with Gradient */}
            <defs>
              <linearGradient id="gauge-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="url(#gauge-gradient)"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Center stats */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
            <span className="text-2xl font-black text-slate-900 leading-none">
              {slaComplianceRate}%
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              SLA Compliance
            </span>
          </div>
        </div>

        {/* Supporting metrics grid */}
        <div className="flex-1 w-full min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5 truncate">
                <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Active Delivery
              </div>
              <div className="text-base font-black text-slate-900 mt-1">
                {activeProjectsCount} Projects
              </div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">On milestone pace</div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                Allocated Staff
              </div>
              <div className="text-base font-black text-slate-900 mt-1">
                {totalTeamMembers} Members
              </div>
              <div className="text-[10px] text-purple-600 font-bold mt-0.5">Cross-functional</div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 ${
                slaBreachedCount > 0 ? 'bg-red-500' : 'bg-emerald-500'
              }`}>
                {slaBreachedCount > 0 ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {slaBreachedCount > 0 ? `${slaBreachedCount} Escalated Incident` : 'Zero Escalations'}
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {slaBreachedCount > 0 ? 'Requires immediate triage' : 'Avg response under 15m'}
                </div>
              </div>
            </div>
            <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
              slaBreachedCount > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
            }`}>
              {slaBreachedCount > 0 ? 'Action Req' : 'Optimal'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
