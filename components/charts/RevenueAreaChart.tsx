'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp, ArrowUpRight, Calendar, Sparkles } from 'lucide-react';

interface DataPoint {
  month: string;
  revenue: number;
  target: number;
  dealsCount: number;
}

const defaultMonthlyData: DataPoint[] = [
  { month: 'Jun', revenue: 420000, target: 380000, dealsCount: 8 },
  { month: 'Jul', revenue: 560000, target: 450000, dealsCount: 11 },
  { month: 'Aug', revenue: 510000, target: 480000, dealsCount: 9 },
  { month: 'Sep', revenue: 680000, target: 550000, dealsCount: 14 },
  { month: 'Oct', revenue: 790000, target: 620000, dealsCount: 17 },
  { month: 'Nov', revenue: 945000, target: 700000, dealsCount: 22 },
];

const yearlyData: DataPoint[] = [
  { month: 'Q1 2025', revenue: 1450000, target: 1200000, dealsCount: 28 },
  { month: 'Q2 2025', revenue: 1820000, target: 1500000, dealsCount: 34 },
  { month: 'Q3 2025', revenue: 2150000, target: 1900000, dealsCount: 41 },
  { month: 'Q4 2025', revenue: 2780000, target: 2300000, dealsCount: 52 },
  { month: 'Q1 2026', revenue: 3120000, target: 2700000, dealsCount: 59 },
  { month: 'Q2 2026', revenue: 3890000, target: 3200000, dealsCount: 68 },
];

export function RevenueAreaChart() {
  const [timeframe, setTimeframe] = useState<'6M' | 'YEARLY'>('6M');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const data = timeframe === '6M' ? defaultMonthlyData : yearlyData;

  const maxVal = Math.max(...data.map((d) => Math.max(d.revenue, d.target))) * 1.15;
  const chartHeight = 220;
  const chartWidth = 560;
  const paddingX = 40;
  const paddingY = 25;

  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;

  const points = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * innerWidth;
    const y = chartHeight - paddingY - (d.revenue / maxVal) * innerHeight;
    return { x, y, ...d };
  });

  const targetPoints = data.map((d, i) => {
    const x = paddingX + (i / (data.length - 1)) * innerWidth;
    const y = chartHeight - paddingY - (d.target / maxVal) * innerHeight;
    return { x, y };
  });

  // Spline smoothing helper
  const createSplinePath = (pts: { x: number; y: number }[]) => {
    return pts.reduce((acc, pt, i, arr) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = arr[i - 1];
      const cpX1 = prev.x + (pt.x - prev.x) * 0.45;
      const cpY1 = prev.y;
      const cpX2 = prev.x + (pt.x - prev.x) * 0.55;
      const cpY2 = pt.y;
      return `${acc} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${pt.x} ${pt.y}`;
    }, '');
  };

  const revenuePath = createSplinePath(points);
  const targetPath = createSplinePath(targetPoints);
  const revenueArea = `${revenuePath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const activeGrowth = ((activePoint.revenue - activePoint.target) / activePoint.target) * 100;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover flex flex-col justify-between">
      {/* Background soft ambient glow */}
      <div className="absolute -top-16 -right-16 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header with Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Revenue Trajectory & Forecast</h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              +28.4% QoQ
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            ARR and closed-won contracts pacing against annual targets
          </p>
        </div>

        {/* Timeframe pill selector */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600 self-start sm:self-auto border border-slate-200/80">
          <button
            type="button"
            onClick={() => setTimeframe('6M')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              timeframe === '6M'
                ? 'bg-white text-blue-600 shadow-xs font-extrabold'
                : 'hover:text-slate-900'
            }`}
          >
            Last 6 Months
          </button>
          <button
            type="button"
            onClick={() => setTimeframe('YEARLY')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              timeframe === 'YEARLY'
                ? 'bg-white text-blue-600 shadow-xs font-extrabold'
                : 'hover:text-slate-900'
            }`}
          >
            Quarterly YTD
          </button>
        </div>
      </div>

      {/* Highlight Stats Bar */}
      <div className="grid grid-cols-3 gap-3 mb-5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
        <div>
          <div className="text-[11px] font-bold text-slate-500">Current Velocity</div>
          <div className="text-lg font-black text-slate-900 mt-0.5">
            {formatCurrency(activePoint.revenue)}
          </div>
          <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-0.5 mt-0.5">
            <ArrowUpRight className="w-3 h-3" />
            +{activeGrowth.toFixed(1)}% vs quota
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold text-slate-500">Target Benchmark</div>
          <div className="text-lg font-black text-slate-800 mt-0.5">
            {formatCurrency(activePoint.target)}
          </div>
          <div className="text-[10px] text-slate-600 font-semibold mt-0.5">Pacing for +115% target</div>
        </div>
        <div>
          <div className="text-[11px] font-bold text-slate-500">Closed Enterprise Deals</div>
          <div className="text-lg font-black text-indigo-600 mt-0.5">
            {activePoint.dealsCount} Deals
          </div>
          <div className="text-[10px] text-indigo-600 font-bold mt-0.5">Period: {activePoint.month}</div>
        </div>
      </div>

      {/* SVG Interactive Chart */}
      <div className="w-full relative">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            <linearGradient id="revenue-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#6366f1" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
            <filter id="glow-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#3b82f6" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Grid lines */}
          {[0.25, 0.5, 0.75, 1.0].map((ratio, idx) => {
            const y = chartHeight - paddingY - ratio * innerHeight;
            return (
              <g key={idx}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="#cbd5e1"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={paddingX - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[10px] fill-slate-500 font-mono font-bold"
                >
                  {formatCurrency(maxVal * ratio).split('.')[0]}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <path d={revenueArea} fill="url(#revenue-gradient)" />

          {/* Target Quota Line (Dashed) */}
          <path
            d={targetPath}
            fill="none"
            stroke="#64748b"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />

          {/* Main Revenue Path with Glow */}
          <path
            d={revenuePath}
            fill="none"
            stroke="#2563eb"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow-shadow)"
          />

          {/* Hover Column Guide */}
          {hoveredIdx !== null && (
            <line
              x1={points[hoveredIdx].x}
              y1={paddingY}
              x2={points[hoveredIdx].x}
              y2={chartHeight - paddingY}
              stroke="#3b82f6"
              strokeWidth="1.5"
              strokeDasharray="2 2"
              opacity="0.8"
            />
          )}

          {/* Interactive Data Points */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Hit area for easy mouse hover */}
                <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />

                {/* Point styling */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill="#ffffff"
                  stroke="#2563eb"
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-200"
                />
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="12"
                    fill="#3b82f6"
                    opacity="0.25"
                    className="animate-pulse"
                  />
                )}

                {/* X-axis Label */}
                <text
                  x={pt.x}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className={`text-[11px] font-bold transition-colors ${
                    isHovered ? 'fill-blue-600' : 'fill-slate-600'
                  }`}
                >
                  {pt.month}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="flex items-center justify-between text-xs text-slate-600 mt-2 px-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-1 bg-blue-600 rounded-full"></span>
              <span className="font-bold text-slate-800">Actual Revenue Closed</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-500"></span>
              <span className="font-bold text-slate-600">Board Quota Target</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Hover points to inspect period metrics
          </div>
        </div>
      </div>
    </div>
  );
}
