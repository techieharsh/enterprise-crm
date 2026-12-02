'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatCurrency, formatDate } from '@/lib/utils';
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
  openDealsCount: number;
  totalPipelineValue: number;
  totalWonValue: number;
  totalBilled: number;
  overdueInvoicesCount: number;
  activeProjectsCount: number;
  activeProjects: ActiveProjectItem[];
  openTicketsCount: number;
  slaBreachedTickets: number;
  teamMembersCount: number;
  invoices: InvoiceItem[];
  recentActivities: ActivityItem[];
  stagesWithMetrics: StageMetric[];
}

export function DashboardClient({
  userName,
  totalClientsCount,
  tier1Count,
  tier2Count,
  tier3Count,
  openDealsCount,
  totalPipelineValue,
  totalWonValue,
  totalBilled,
  overdueInvoicesCount,
  activeProjectsCount,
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

  return (
    <div className="space-y-6">
      {/* Clean Welcome Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Here is a clear summary of your clients, deals, projects, and invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/deals"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Deal
          </Link>
          <Link
            href="/accounts"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-slate-500" />
            New Client
          </Link>
          {FEATURES.tickets && (
            <Link
              href="/tickets"
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-slate-500" />
              Tickets
            </Link>
          )}
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors"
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

        <span className="hidden sm:inline text-xs text-slate-400">
          Won revenue YTD: <strong className="text-slate-700">{formatCurrency(totalWonValue)}</strong>
        </span>
      </div>

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          {/* Simple, Clickable Summary Cards */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${FEATURES.tickets ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
            <Link
              href="/accounts"
              className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-blue-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
                <span>Clients</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{totalClientsCount}</div>
              <div className="text-xs text-slate-500 mt-2">
                {tier1Count} Enterprise · {tier2Count} Mid-Market · {tier3Count} Startup
              </div>
            </Link>

            <Link
              href="/deals"
              className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-emerald-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
                <span>Open Deals</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {formatCurrency(totalPipelineValue)}
              </div>
              <div className="text-xs text-emerald-700 font-medium mt-2">
                {openDealsCount} active opportunities
              </div>
            </Link>

            <Link
              href="/projects"
              className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-purple-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
                <span>Active Projects</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{activeProjectsCount}</div>
              <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-purple-500" />
                <span>{teamMembersCount} team members</span>
              </div>
            </Link>

            {FEATURES.tickets && (
              <Link
                href="/tickets"
                className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-amber-300 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-3">
                  <span>Open Tickets</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <LifeBuoy className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900">{openTicketsCount}</div>
                <div className="text-xs mt-2">
                  {slaBreachedTickets > 0 ? (
                    <span className="text-red-600 font-medium inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {slaBreachedTickets} overdue
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      All on track
                    </span>
                  )}
                </div>
              </Link>
            )}
          </div>

          {/* 2-Column Workspace Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Projects */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90">
              <div className="flex items-center justify-between mb-4">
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
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90">
              <div className="flex items-center justify-between mb-4">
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

          {/* Recent Activity Feed */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
                  <p className="text-xs text-slate-500">Latest calls, emails, and updates</p>
                </div>
              </div>
              <Link
                href="/activities"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                View all <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recentActivities.slice(0, 4).map((act) => (
                <div
                  key={act.id}
                  className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-slate-900 truncate">
                      {act.organizationName}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {formatDate(act.createdAt)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 line-clamp-1">{act.description}</div>
                  <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500">
                    <span>By {act.creatorName}</span>
                    <span className="font-semibold text-indigo-600 uppercase">{act.type}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Analytics Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
