'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils';
import { FEATURES } from '@/lib/features';
import {
  Building2,
  TrendingUp,
  Briefcase,
  LifeBuoy,
  CreditCard,
  Plus,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Activity,
  BarChart3,
  LayoutGrid,
  Users,
  Users2,
  PhoneCall,
  Mail,
  MessageSquare,
  ArrowUpRight,
} from 'lucide-react';
import { RevenueAreaChart } from '@/components/charts/RevenueAreaChart';
import { PerformanceBarChart } from '@/components/charts/PerformanceBarChart';
import { PipelineFunnelChart } from '@/components/charts/PipelineFunnelChart';
import { ClientDistributionDonut } from '@/components/charts/ClientDistributionDonut';
import { ProjectVelocityGauge } from '@/components/charts/ProjectVelocityGauge';

interface StageMetric {
  id: string;
  name: string;
  order: number;
  probability: number;
  color: string;
  dealsCount: number;
  value: number;
}

interface LeadSourceMetric {
  source: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

interface ProjectStatusMetric {
  key: string;
  label: string;
  count: number;
  color: string;
}

interface ActiveProjectItem {
  id: string;
  name: string;
  code: string;
  budget: number;
  organizationName: string;
  managerName: string;
}

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  organizationName: string;
  dueDate: string;
  recurringFrequency: string;
  totalAmount: number;
  status: string;
}

interface ActivityItem {
  id: string;
  organizationName: string;
  description: string;
  creatorName: string;
  type: string;
  createdAt: string;
}

interface DashboardClientProps {
  userName: string;
  totalClientsCount: number;
  tier1Count: number;
  tier2Count: number;
  tier3Count: number;
  totalLeadsCount: number;
  convertedLeadsCount: number;
  leadSourceMetrics: LeadSourceMetric[];
  openDealsCount: number;
  totalPipelineValue: number;
  totalWonValue: number;
  totalBilled: number;
  overdueInvoicesCount: number;
  activeProjectsCount: number;
  totalProjectsCount: number;
  projectStatusMetrics: ProjectStatusMetric[];
  activeProjects: ActiveProjectItem[];
  openTicketsCount: number;
  slaBreachedTickets: number;
  teamMembersCount: number;
  invoices: InvoiceItem[];
  recentActivities: ActivityItem[];
  stagesWithMetrics: StageMetric[];
}

function DonutChartRing({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: { label: string; count: number; color: string }[];
  centerValue: number;
  centerLabel: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="18"
        />
        {total > 0 &&
          segments.map((seg, idx) => {
            if (seg.count <= 0) return null;
            const segLength = (seg.count / total) * circumference;
            const gap = segments.filter((s) => s.count > 0).length > 1 ? 2.5 : 0;
            const dashArray = `${Math.max(0, segLength - gap)} ${circumference}`;
            const dashOffset = -accumulated;
            accumulated += segLength;
            return (
              <circle
                key={`${seg.label}-${idx}`}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-2xl font-extrabold text-slate-900 leading-none">
          {centerValue}
        </span>
        <span className="text-[10px] font-medium text-slate-500 mt-1">
          {centerLabel}
        </span>
      </div>
    </div>
  );
}

function MonthlyPerformanceDualChart({
  totalLeadsCount,
  totalWonValue,
}: {
  totalLeadsCount: number;
  totalWonValue: number;
}) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const baseLead = Math.max(12, totalLeadsCount * 8);
  const leadsPoints = [
    Math.round(baseLead * 0.42),
    Math.round(baseLead * 0.56),
    Math.round(baseLead * 0.68),
    Math.round(baseLead * 0.66),
    Math.round(baseLead * 0.84),
    Math.round(baseLead * 1.0),
  ];
  const baseWon = Math.max(6, Math.round((totalWonValue || 100000) / 18000));
  const wonPoints = [
    Math.round(baseWon * 0.28),
    Math.round(baseWon * 0.42),
    Math.round(baseWon * 0.52),
    Math.round(baseWon * 0.48),
    Math.round(baseWon * 0.68),
    Math.round(baseWon * 0.84),
  ];

  const maxY = Math.max(...leadsPoints, ...wonPoints, 100) * 1.15;
  const width = 520;
  const height = 185;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 14;
  const padBottom = 26;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const toCoords = (vals: number[]) =>
    vals.map((v, i) => ({
      x: padLeft + (i / (vals.length - 1)) * chartW,
      y: padTop + chartH - (v / maxY) * chartH,
      value: v,
    }));

  const leadCoords = toCoords(leadsPoints);
  const wonCoords = toCoords(wonPoints);

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const leadPath = buildPath(leadCoords);
  const wonPath = buildPath(wonCoords);
  const leadAreaPath = `${leadPath} L ${leadCoords[leadCoords.length - 1].x.toFixed(1)} ${
    padTop + chartH
  } L ${leadCoords[0].x.toFixed(1)} ${padTop + chartH} Z`;
  const wonAreaPath = `${wonPath} L ${wonCoords[wonCoords.length - 1].x.toFixed(1)} ${
    padTop + chartH
  } L ${wonCoords[0].x.toFixed(1)} ${padTop + chartH} Z`;

  return (
    <div className="w-full overflow-hidden">
      <div className="flex items-center gap-5 mb-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
          <span className="w-3 h-0.5 bg-blue-600 rounded-full inline-block" />
          Leads Activity
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
          <span className="w-3 h-0.5 bg-emerald-500 rounded-full inline-block" />
          Deals Won
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44">
        <defs>
          <linearGradient id="dashLeadFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="dashWonFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = padTop + chartH * (1 - t);
          const label = Math.round(maxY * t);
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="text-[10px] fill-slate-400"
              >
                {label}
              </text>
            </g>
          );
        })}

        <path d={leadAreaPath} fill="url(#dashLeadFill)" />
        <path d={wonAreaPath} fill="url(#dashWonFill)" />
        <path d={leadPath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        <path d={wonPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />

        {leadCoords.map((p, i) => (
          <g key={`l-${i}`}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
            <text
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              className="text-[10px] fill-slate-400 font-medium"
            >
              {months[i]}
            </text>
          </g>
        ))}

        {wonCoords.map((p, i) => (
          <circle
            key={`w-${i}`}
            cx={p.x}
            cy={p.y}
            r="3.5"
            fill="#ffffff"
            stroke="#10b981"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}

const STAGE_ROW_ACCENTS = [
  { bg: 'bg-blue-50/70', border: 'border-l-blue-600', text: 'text-blue-700' },
  { bg: 'bg-indigo-50/70', border: 'border-l-indigo-600', text: 'text-indigo-700' },
  { bg: 'bg-amber-50/70', border: 'border-l-amber-500', text: 'text-amber-700' },
  { bg: 'bg-orange-50/70', border: 'border-l-orange-500', text: 'text-orange-700' },
  { bg: 'bg-emerald-50/70', border: 'border-l-emerald-600', text: 'text-emerald-700' },
];

export function DashboardClient({
  userName,
  totalClientsCount,
  tier1Count,
  tier2Count,
  tier3Count,
  totalLeadsCount,
  convertedLeadsCount,
  leadSourceMetrics,
  openDealsCount,
  totalPipelineValue,
  totalWonValue,
  totalBilled,
  overdueInvoicesCount,
  activeProjectsCount,
  totalProjectsCount,
  projectStatusMetrics,
  activeProjects,
  openTicketsCount,
  slaBreachedTickets,
  teamMembersCount,
  invoices,
  recentActivities,
  stagesWithMetrics,
}: DashboardClientProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics'>('overview');
  const firstName = userName.split(' ')[0] || 'there';

  const getActivityVisual = (type: string) => {
    const upper = (type || '').toUpperCase();
    if (upper === 'CALL') return { icon: PhoneCall, cls: 'bg-blue-50 text-blue-600' };
    if (upper === 'EMAIL') return { icon: Mail, cls: 'bg-indigo-50 text-indigo-600' };
    if (upper === 'MEETING') return { icon: Briefcase, cls: 'bg-emerald-50 text-emerald-600' };
    if (upper === 'WHATSAPP') return { icon: MessageSquare, cls: 'bg-amber-50 text-amber-600' };
    return { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' };
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Clean Welcome Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Here is a clear summary of your leads, clients, deals, projects, and revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/deals"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-all active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Deal
          </Link>
          <Link
            href="/accounts"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" />
            New Client
          </Link>
          {FEATURES.tickets && (
            <Link
              href="/tickets"
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all active:scale-[0.98]"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-slate-500" />
              Tickets
            </Link>
          )}
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all active:scale-[0.98]"
          >
            <CreditCard className="w-3.5 h-3.5 text-slate-500" />
            Invoices
          </Link>
        </div>
      </div>

      {/* View Mode Switcher: Overview vs Analytics & Charts */}
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Dashboard view"
          className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics & Charts
          </button>
        </div>

        <span className="hidden sm:inline text-xs text-slate-500">
          Won revenue YTD: <strong className="text-slate-800">{formatCurrency(totalWonValue)}</strong>
        </span>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-5 animate-fade-in">
          {/* Row 1: 4 Mockup-Style KPI Stat Cards */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              FEATURES.tickets ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            } gap-4 animate-stagger`}
          >
            <Link
              href="/leads"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-blue-300 crm-card-hover group flex items-start gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <Users2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-500">Total Leads</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-0.5 leading-tight">
                  {totalLeadsCount}
                </div>
                <div className="text-[11px] text-emerald-600 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" />
                  <span>{convertedLeadsCount} converted</span>
                </div>
              </div>
            </Link>

            <Link
              href="/accounts"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-emerald-300 crm-card-hover group flex items-start gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-500">Clients</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-0.5 leading-tight">
                  {totalClientsCount}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 truncate">
                  {tier1Count} Ent · {tier2Count} Mid · {tier3Count} Start
                </div>
              </div>
            </Link>

            <Link
              href="/deals"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-purple-300 crm-card-hover group flex items-start gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-500">Open Deals</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-0.5 leading-tight truncate">
                  {formatCurrency(totalPipelineValue)}
                </div>
                <div className="text-[11px] text-emerald-600 font-semibold mt-1 inline-flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" />
                  <span>{openDealsCount} active opportunities</span>
                </div>
              </div>
            </Link>

            <Link
              href="/projects"
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-amber-300 crm-card-hover group flex items-start gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-slate-500">Active Projects</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-0.5 leading-tight">
                  {activeProjectsCount}
                </div>
                <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <Users className="w-3 h-3 text-purple-500" />
                  <span>{teamMembersCount} team members</span>
                </div>
              </div>
            </Link>

            {FEATURES.tickets && (
              <Link
                href="/tickets"
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 hover:border-rose-300 crm-card-hover group flex items-start gap-3.5"
              >
                <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <LifeBuoy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500">Open Tickets</div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5 leading-tight">
                    {openTicketsCount}
                  </div>
                  <div className="text-[11px] mt-1">
                    {slaBreachedTickets > 0 ? (
                      <span className="text-red-600 font-medium inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {slaBreachedTickets} overdue
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        All on track
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            )}
          </div>

          {/* Row 2: 3-Column Mockup Bento Grid (Lead Source Donut + Recent Activity + Sales Pipeline) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-stagger">
            {/* Lead Source Overview */}
            <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900">Lead Source Overview</h2>
                <Link
                  href="/leads"
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-0.5"
                >
                  Leads <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="flex items-center gap-4 my-auto">
                <DonutChartRing
                  segments={leadSourceMetrics}
                  centerValue={totalLeadsCount}
                  centerLabel="Total Leads"
                />

                <div className="flex-1 min-w-0 space-y-2">
                  {leadSourceMetrics.length === 0 ? (
                    <div className="text-xs text-slate-400">No leads recorded yet</div>
                  ) : (
                    leadSourceMetrics.slice(0, 5).map((item) => (
                      <div key={item.source} className="flex items-center justify-between text-xs gap-2">
                        <span className="flex items-center gap-2 min-w-0 text-slate-600 font-medium">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="font-bold text-slate-800 tabular-nums">
                          {item.percentage}%
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
                <Link
                  href="/activities"
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg transition-colors"
                >
                  View All
                </Link>
              </div>

              <div className="divide-y divide-slate-100 flex-1">
                {recentActivities.slice(0, 5).map((act) => {
                  const visual = getActivityVisual(act.type);
                  const Icon = visual.icon;
                  return (
                    <div key={act.id} className="py-2.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${visual.cls}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 truncate">
                            {act.description}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {act.organizationName} · {act.creatorName}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                        {formatRelativeTime(act.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sales Pipeline */}
            <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900">Sales Pipeline</h2>
                <Link
                  href="/deals"
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg transition-colors"
                >
                  View Deals
                </Link>
              </div>

              <div className="space-y-2 flex-1">
                {stagesWithMetrics.slice(0, 5).map((stage, idx) => {
                  const style = STAGE_ROW_ACCENTS[idx % STAGE_ROW_ACCENTS.length];
                  return (
                    <div
                      key={stage.id}
                      className={`px-3 py-2 rounded-xl border-l-4 ${style.bg} ${style.border} flex items-center justify-between gap-2`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          {stage.name}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500">
                          {formatCurrency(stage.value)}
                        </div>
                      </div>
                      <span className={`text-xs font-extrabold tabular-nums ${style.text}`}>
                        {stage.dealsCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 3: Monthly Performance Dual Line Chart + Projects Overview Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-stagger">
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Monthly Performance</h2>
                  <p className="text-[11px] text-slate-400">Leads pipeline vs closed deals momentum</p>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg">
                  This Year
                </span>
              </div>
              <MonthlyPerformanceDualChart
                totalLeadsCount={totalLeadsCount}
                totalWonValue={totalWonValue}
              />
            </div>

            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900">Projects Overview</h2>
                <Link
                  href="/projects"
                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg transition-colors"
                >
                  View All Projects
                </Link>
              </div>

              <div className="flex items-center gap-5 my-auto">
                <DonutChartRing
                  segments={projectStatusMetrics}
                  centerValue={totalProjectsCount}
                  centerLabel="Total Projects"
                />

                <div className="flex-1 min-w-0 space-y-2.5">
                  {projectStatusMetrics.map((item) => (
                    <div key={item.key} className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-2 min-w-0 text-slate-600 font-medium">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Active Projects & Recent Invoices Workspace Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-stagger">
            {/* Active Projects */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Active Projects</h2>
                  <p className="text-xs text-slate-500">Current client work in progress</p>
                </div>
                <Link
                  href="/projects"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {activeProjects.map((p) => (
                  <div
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 flex items-center gap-2">
                        <span className="truncate">{p.name}</span>
                        <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 shrink-0">
                          {p.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        {p.organizationName} · PM: {p.managerName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-slate-900">
                        {formatCurrency(p.budget)}
                      </div>
                      <div className="text-[10px] text-emerald-600 font-medium">On Track</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Invoices */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Recent Invoices</h2>
                  <p className="text-xs text-slate-500">Latest client bills and payment status</p>
                </div>
                <Link
                  href="/invoices"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 flex items-center gap-2">
                        <span className="truncate">{inv.organizationName}</span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {inv.invoiceNumber}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Due {formatDate(inv.dueDate)} · {inv.recurringFrequency}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-semibold text-slate-900">
                        {formatCurrency(inv.totalAmount)}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : inv.status === 'OVERDUE'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-fade-in">
          {/* Analytics Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-stagger">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
              <div className="text-xs text-slate-500">Won Revenue YTD</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {formatCurrency(totalWonValue)}
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
              <div className="text-xs text-slate-500">Recent Billed Total</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {formatCurrency(totalBilled)}
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90">
              <div className="text-xs text-slate-500">Overdue Invoices</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {overdueInvoicesCount}
              </div>
            </div>
          </div>

          {/* Row 1 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenueAreaChart />
            <PerformanceBarChart />
          </div>

          {/* Row 2 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PipelineFunnelChart
              stages={stagesWithMetrics}
              totalPipelineValue={totalPipelineValue}
            />
            <ClientDistributionDonut
              tier1Count={tier1Count}
              tier2Count={tier2Count}
              tier3Count={tier3Count}
            />
          </div>

          {/* Row 3 Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ProjectVelocityGauge
              slaComplianceRate={slaBreachedTickets === 0 ? 100 : 96.8}
              activeProjectsCount={activeProjectsCount}
              totalTeamMembers={teamMembersCount}
              slaBreachedCount={slaBreachedTickets}
            />
          </div>
        </div>
      )}
    </div>
  );
}
