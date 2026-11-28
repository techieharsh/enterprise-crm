'use client';

import React, { useState } from 'react';
import { ShieldCheck, Zap, Rocket } from 'lucide-react';

interface TierData {
  tier: string;
  label: string;
  count: number;
  color: string;
  icon: React.ElementType;
  description: string;
}

interface ClientDistributionDonutProps {
  tier1Count: number;
  tier2Count: number;
  tier3Count: number;
}

export function ClientDistributionDonut({
  tier1Count,
  tier2Count,
  tier3Count,
}: ClientDistributionDonutProps) {
  const total = tier1Count + tier2Count + tier3Count || 1;

  const data: TierData[] = [
    {
      tier: 'TIER_1_ENTERPRISE',
      label: 'Enterprise (Tier 1)',
      count: tier1Count,
      color: '#3b82f6', // blue
      icon: ShieldCheck,
      description: 'Annual Contract > $100k • Dedicated CSM',
    },
    {
      tier: 'TIER_2_MIDMARKET',
      label: 'Mid-Market (Tier 2)',
      count: tier2Count,
      color: '#8b5cf6', // purple
      icon: Zap,
      description: 'Rapid growth • Hybrid retainers',
    },
    {
      tier: 'TIER_3_STARTUP',
      label: 'Startup (Tier 3)',
      count: tier3Count,
      color: '#10b981', // emerald
      icon: Rocket,
      description: 'Seed & Series A • Advisory & support',
    },
  ];

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // SVG Donut calculation
  const size = 150;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const slices = data.map((d) => {
    const fraction = d.count / total;
    const strokeDasharray = `${fraction * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativeOffset;
    cumulativeOffset += fraction * circumference;
    return {
      ...d,
      strokeDasharray,
      strokeDashoffset,
      fraction,
    };
  });

  const activeData = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-premium transition-all duration-300 hover:shadow-premium-hover flex flex-col justify-between">
      {/* Title */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Client Portfolio by Tier</h3>
          <p className="text-xs text-slate-500 mt-0.5">Enterprise, Mid-Market & Startup segmentation</p>
        </div>
        <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full border border-slate-200/60 shrink-0">
          {total} Total Accounts
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
        {/* SVG Donut */}
        <div className="relative flex items-center justify-center shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="transform -rotate-90 overflow-visible"
          >
            {/* Background Circle */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#f1f5f9"
              strokeWidth={strokeWidth}
            />

            {/* Slices */}
            {slices.map((slice, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <circle
                  key={slice.tier}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={slice.strokeDasharray}
                  strokeDashoffset={slice.strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </svg>

          {/* Donut Center Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
            <span className="text-2xl font-black text-slate-900 leading-none">
              {activeData ? activeData.count : total}
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
              {activeData ? activeData.label.split(' ')[0] : 'ACTIVE ORGS'}
            </span>
          </div>
        </div>

        {/* Legend / Breakdown List */}
        <div className="flex-1 w-full min-w-0 space-y-2">
          {data.map((item, idx) => {
            const isHovered = hoveredIdx === idx;
            const percent = ((item.count / total) * 100).toFixed(1);
            const Icon = item.icon;

            return (
              <div
                key={item.tier}
                className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? 'bg-slate-50 border-slate-300 shadow-xs'
                    : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                }`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-2xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.label}</div>
                      <div className="text-[10px] text-slate-500 truncate font-medium mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </div>

                  {/* Guaranteed Visible & Unclipped Stats */}
                  <div className="text-right shrink-0 min-w-[58px] pl-2 border-l border-slate-100">
                    <div className="text-xs font-black text-slate-900 tabular-nums">
                      {item.count}{' '}
                      <span className="text-[10px] font-semibold text-slate-400">orgs</span>
                    </div>
                    <div className="text-[11px] font-extrabold text-blue-600 tabular-nums">
                      {percent}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
