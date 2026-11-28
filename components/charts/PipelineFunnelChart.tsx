'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { Layers, ChevronRight, ArrowDownRight, Sparkles } from 'lucide-react';

interface StageData {
  id: string;
  name: string;
  dealsCount: number;
  value: number;
  probability: number;
  color: string;
}

interface PipelineFunnelChartProps {
  stages: {
    id: string;
    name: string;
    order: number;
    probability: number;
    color: string;
    dealsCount?: number;
    value?: number;
  }[];
  totalPipelineValue: number;
}

export function PipelineFunnelChart({
  stages,
  totalPipelineValue,
}: PipelineFunnelChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const maxValue = Math.max(...stages.map((s) => s.value || 100000), 1);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-premium transition-all duration-300 hover:shadow-premium-hover flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Pipeline Conversion & Velocity</h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
              Active Funnel
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time capital distribution & win probability across sales cycle
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <div className="text-xs text-slate-400 font-semibold">Weighted Forecast</div>
          <div className="text-lg font-black text-slate-900">
            {formatCurrency(
              stages.reduce((acc, s) => acc + (s.value || 0) * (s.probability / 100), 0)
            )}
          </div>
        </div>
      </div>

      {/* Funnel Rows */}
      <div className="space-y-3">
        {stages.map((stage, idx) => {
          const val = stage.value || 0;
          const count = stage.dealsCount || 0;
          const percentOfTotal = totalPipelineValue > 0 ? (val / totalPipelineValue) * 100 : 0;
          const barWidthPercent = Math.max(15, Math.min(100, (val / maxValue) * 100));
          const isHovered = hoveredId === stage.id;

          // Compute drop-off or conversion from prior stage
          const prevStage = idx > 0 ? stages[idx - 1] : null;
          const conversionFromPrev = prevStage && (prevStage.dealsCount || 0) > 0
            ? Math.min(100, Math.round((count / (prevStage.dealsCount || 1)) * 100))
            : null;

          return (
            <div
              key={stage.id}
              className={`p-3 rounded-xl transition-all duration-200 cursor-pointer ${
                isHovered
                  ? 'bg-blue-50/70 border border-blue-200 shadow-xs'
                  : 'bg-slate-50/70 border border-slate-100 hover:bg-slate-100/60'
              }`}
              onMouseEnter={() => setHoveredId(stage.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-2xs shrink-0"
                    style={{ backgroundColor: stage.color || '#3b82f6' }}
                  />
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {stage.name}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 shrink-0">
                    {stage.probability}% Win
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <span className="text-xs font-black text-slate-900">
                      {formatCurrency(val)}
                    </span>
                    <span className="text-[10px] text-slate-500 ml-1 font-bold">
                      ({percentOfTotal.toFixed(0)}%)
                    </span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-800 shadow-2xs shrink-0">
                    {count} {count === 1 ? 'deal' : 'deals'}
                  </span>
                </div>
              </div>

              {/* Progress bar representing funnel volume */}
              <div className="w-full bg-slate-200/70 h-2.5 rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out relative"
                  style={{
                    width: `${barWidthPercent}%`,
                    background: `linear-gradient(90deg, ${stage.color || '#3b82f6'}, #6366f1)`,
                  }}
                >
                  {isHovered && (
                    <div className="absolute inset-0 bg-white/20 animate-pulse" />
                  )}
                </div>
              </div>

              {/* Inter-stage conversion indicator */}
              {conversionFromPrev !== null && (
                <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500">
                  <span>Pass-through:</span>
                  <span className="font-bold text-slate-700">{conversionFromPrev}%</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
