'use client';

import React from 'react';

interface MiniSparklineProps {
  data: number[];
  color?: 'emerald' | 'blue' | 'indigo' | 'purple' | 'amber' | 'rose';
  width?: number;
  height?: number;
}

export function MiniSparkline({
  data,
  color = 'blue',
  width = 96,
  height = 36,
}: MiniSparklineProps) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const padding = 3;

  // Build points
  const points = data.map((val, idx) => {
    const x = padding + (idx / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((val - min) / range) * (height - padding * 2);
    return { x, y };
  });

  // Construct smooth curve path
  const pathD = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cpX1 = prev.x + (pt.x - prev.x) / 2;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (pt.x - prev.x) / 2;
    const cpY2 = pt.y;
    return `${acc} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${pt.x} ${pt.y}`;
  }, '');

  // Fill area path
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const colorStyles = {
    emerald: { stroke: '#10b981', fill: 'url(#spark-emerald)' },
    blue: { stroke: '#3b82f6', fill: 'url(#spark-blue)' },
    indigo: { stroke: '#6366f1', fill: 'url(#spark-indigo)' },
    purple: { stroke: '#a855f7', fill: 'url(#spark-purple)' },
    amber: { stroke: '#f59e0b', fill: 'url(#spark-amber)' },
    rose: { stroke: '#f43f5e', fill: 'url(#spark-rose)' },
  };

  const style = colorStyles[color] || colorStyles.blue;
  const lastPoint = points[points.length - 1];

  return (
    <div className="relative inline-block overflow-hidden">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="spark-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="spark-blue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="spark-indigo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="spark-purple" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="spark-amber" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="spark-rose" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gradient Fill */}
        <path d={areaD} fill={style.fill} />

        {/* Main Smooth Line */}
        <path
          d={pathD}
          fill="none"
          stroke={style.stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Animated End Dot */}
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="3"
          fill={style.stroke}
          className="transition-transform duration-300"
        />
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="6"
          fill={style.stroke}
          opacity="0.3"
          className="animate-ping"
        />
      </svg>
    </div>
  );
}
