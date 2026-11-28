'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { BarChart3, TrendingUp, CheckCircle2 } from 'lucide-react';

interface MonthlyPerformance {
  month: string;
  actual: number;
  quota: number;
  achievedPercent: number;
}

const defaultPerformanceData: MonthlyPerformance[] = [
  { month: 'Jul', actual: 480000, quota: 420000, achievedPercent: 114 },
  { month: 'Aug', actual: 510000, quota: 450000, achievedPercent: 113 },
  { month: 'Sep', actual: 640000, quota: 500000, achievedPercent: 128 },
  { month: 'Oct', actual: 720000, quota: 600000, achievedPercent: 120 },
  { month: 'Nov', actual: 890000, quota: 700000, achievedPercent: 127 },
  { month: 'Dec (Est)', actual: 950000, quota: 750000, achievedPercent: 126 },
];

export function PerformanceBarChart() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(...defaultPerformanceData.map((d) => Math.max(d.actual, d.quota))) * 1.15;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover flex flex-col justify-between">
      {/* Title */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Sales Performance vs Quota</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              Avg 121% Quota
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Commercial performance pacing vs executive board targets</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-blue-600 to-indigo-500 shadow-2xs"></span>
            <span className="text-slate-800 font-bold">Actual Won</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-300"></span>
            <span className="text-slate-500 font-medium">Quota Target</span>
          </div>
        </div>
      </div>

      {/* Bar Chart Container */}
      <div className="h-48 flex items-end justify-between gap-3 sm:gap-6 pt-4 border-b border-slate-100 my-auto">
        {defaultPerformanceData.map((item, idx) => {
          const isHovered = hoveredIdx === idx;
          const actualHeight = (item.actual / maxVal) * 100;
          const quotaHeight = (item.quota / maxVal) * 100;

          return (
            <div
              key={item.month}
              className="flex-1 flex flex-col items-center h-full justify-end relative cursor-pointer group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Tooltip on hover */}
              {isHovered && (
                <div className="absolute -top-14 bg-slate-900 text-white text-[11px] py-1.5 px-3 rounded-xl shadow-xl z-20 pointer-events-none whitespace-nowrap animate-slide-down border border-slate-700">
                  <div className="font-extrabold">{item.month}: {formatCurrency(item.actual)}</div>
                  <div className="text-slate-300 text-[10px] font-medium">
                    Quota: {formatCurrency(item.quota)} ({item.achievedPercent}%)
                  </div>
                </div>
              )}

              {/* Bars side by side */}
              <div className="w-full flex items-end justify-center gap-1.5 h-full">
                {/* Quota Bar */}
                <div
                  className="w-1/2 max-w-[20px] bg-slate-200 rounded-t-md transition-all duration-300 group-hover:bg-slate-300"
                  style={{ height: `${quotaHeight}%` }}
                />

                {/* Actual Bar with gradient */}
                <div
                  className={`w-1/2 max-w-[20px] rounded-t-md transition-all duration-500 bg-gradient-to-t from-blue-600 via-indigo-600 to-indigo-400 ${
                    isHovered ? 'shadow-glow-blue scale-y-[1.03]' : ''
                  }`}
                  style={{ height: `${actualHeight}%` }}
                />
              </div>

              {/* Month label */}
              <div className="mt-2 text-center">
                <span
                  className={`text-[11px] block transition-colors ${
                    isHovered ? 'text-blue-600 font-extrabold' : 'text-slate-700 font-bold'
                  }`}
                >
                  {item.month}
                </span>
                <span className="text-[10px] font-extrabold text-emerald-700 block mt-0.5">
                  {item.achievedPercent}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
