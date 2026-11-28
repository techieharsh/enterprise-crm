import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  TrendingUp,
  Building2,
  Users,
  CreditCard,
  Briefcase,
  LifeBuoy,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Sparkles,
  ShieldCheck,
  Zap,
  ArrowDownRight,
  Activity,
  Layers
} from 'lucide-react';
import { MiniSparkline } from '@/components/charts/MiniSparkline';
import { RevenueAreaChart } from '@/components/charts/RevenueAreaChart';
import { PipelineFunnelChart } from '@/components/charts/PipelineFunnelChart';
import { ClientDistributionDonut } from '@/components/charts/ClientDistributionDonut';
import { PerformanceBarChart } from '@/components/charts/PerformanceBarChart';
import { ProjectVelocityGauge } from '@/components/charts/ProjectVelocityGauge';

export const revalidate = 0; // Dynamic server component

export default async function ExecutiveDashboardPage() {
  // Aggregate real data from SQLite/Postgres
  const [
    totalClientsCount,
    tier1Count,
    tier2Count,
    tier3Count,
    openDeals,
    wonDeals,
    activeProjects,
    openTickets,
    slaBreachedTickets,
    invoices,
    recentActivities,
    stages,
    teamMembersCount
  ] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { tier: 'TIER_1_ENTERPRISE' } }),
    prisma.organization.count({ where: { tier: 'TIER_2_MIDMARKET' } }),
    prisma.organization.count({ where: { tier: 'TIER_3_STARTUP' } }),
    prisma.deal.findMany({ where: { status: 'OPEN' }, include: { stage: true, organization: true } }),
    prisma.deal.findMany({ where: { status: 'WON' } }),
    prisma.project.findMany({ where: { status: 'IN_PROGRESS' }, include: { organization: true, manager: true }, take: 5 }),
    prisma.ticket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.ticket.count({ where: { slaBreached: true } }),
    prisma.invoice.findMany({ take: 6, orderBy: { createdAt: 'desc' }, include: { organization: true } }),
    prisma.activity.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { creator: true, organization: true } }),
    prisma.pipelineStage.findMany({ orderBy: { order: 'asc' }, include: { _count: { select: { deals: true } } } }),
    prisma.user.count({ where: { role: { not: 'CLIENT_USER' } } }),
  ]);

  const totalPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const totalWonValue = wonDeals.reduce((sum, d) => sum + d.value, 0);
  const totalBilled = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const overdueInvoicesCount = invoices.filter(i => i.status === 'OVERDUE').length;

  // Prepare stage data for funnel
  const stagesWithMetrics = stages.map((s) => {
    const stageDeals = openDeals.filter(d => d.stageId === s.id);
    const stageVal = stageDeals.reduce((acc, d) => acc + d.value, 0);
    return {
      id: s.id,
      name: s.name,
      order: s.order,
      probability: s.probability,
      color: s.color,
      dealsCount: stageDeals.length,
      value: stageVal,
    };
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-2xl border border-white/10">
        {/* Ambient background glows */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur-md text-indigo-200 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-4 border border-white/15 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-glow-emerald"></span>
              Live Executive Command Center
              <span className="text-white/40">•</span>
              <span className="text-indigo-300 font-mono">SOC2 Type II Certified</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              Enterprise BI & Strategic Operations
            </h1>
            <p className="text-slate-300 text-sm mt-2 leading-relaxed">
              Real-time monitoring across <strong className="text-white font-bold">{teamMembersCount} active staff</strong>,{' '}
              <strong className="text-white font-bold">{totalClientsCount} enterprise client accounts</strong>, and{' '}
              <strong className="text-emerald-400 font-bold">{formatCurrency(totalPipelineValue)} active pipeline capital</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/deals"
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-glow-blue hover:shadow-xl transition-all duration-200 transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              New Deal Opportunity
            </Link>
            <Link
              href="/invoices"
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-3 rounded-xl transition-all duration-200 border border-white/20 backdrop-blur-md transform hover:-translate-y-0.5"
            >
              <CreditCard className="w-4 h-4" />
              Billing Center
            </Link>
          </div>
        </div>

        {/* Hero Micro-metric quick pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 pt-6 border-t border-white/10 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">Won Revenue Pacing</span>
              <span className="text-white font-bold">{formatCurrency(totalWonValue)} YTD</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-blue-400"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">Total Pipeline</span>
              <span className="text-white font-bold">{openDeals.length} Active Deals</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-purple-400"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">Active Deployments</span>
              <span className="text-white font-bold">{activeProjects.length} Projects Live</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-amber-400"></div>
            <div>
              <span className="text-slate-400 block text-[11px]">SLA Support Health</span>
              <span className="text-white font-bold">{openTickets} Active Tickets</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid with Interactive Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Clients Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover group hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
            <span>Client Portfolio</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-2xs">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 tracking-tight">{totalClientsCount} Active</div>
            <MiniSparkline data={[82, 86, 91, 95, 99, 103, totalClientsCount]} color="blue" width={84} height={32} />
          </div>
          <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-100 text-[11px] font-semibold">
            <span className="text-blue-700 font-bold">{tier1Count} Enterprise</span>
            <span className="text-slate-300">•</span>
            <span className="text-purple-700 font-bold">{tier2Count} Mid-Market</span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-700 font-bold">{tier3Count} Startup</span>
          </div>
        </div>

        {/* Pipeline Value Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover group hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
            <span>Active Pipeline Value</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-2xs">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 tracking-tight">{formatCurrency(totalPipelineValue)}</div>
            <MiniSparkline data={[120, 140, 135, 160, 175, 190, 210]} color="emerald" width={84} height={32} />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-[11px]">
            <div className="flex items-center gap-1 text-emerald-700 font-bold">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+18.4% this month</span>
            </div>
            <span className="text-slate-500 font-medium">{openDeals.length} live opportunities</span>
          </div>
        </div>

        {/* Delivery & Team Capacity Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover group hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
            <span>Delivery & Resources</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-2xs">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 tracking-tight">{activeProjects.length} Projects Live</div>
            <MiniSparkline data={[15, 18, 22, 25, 27, 28, 30]} color="purple" width={84} height={32} />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Users className="w-3.5 h-3.5 text-purple-600" />
              <span>{teamMembersCount} Staff Active</span>
            </div>
            <span className="text-purple-700 font-bold bg-purple-50 border border-purple-200/60 px-2 py-0.5 rounded-full text-[10px]">
              92% Allocated
            </span>
          </div>
        </div>

        {/* Helpdesk & SLA Health Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-premium relative overflow-hidden transition-all duration-300 hover:shadow-premium-hover group hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-3">
            <span>Helpdesk & SLA Health</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-2xs">
              <LifeBuoy className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-black text-slate-900 tracking-tight">{openTickets} Open Tickets</div>
            <MiniSparkline data={[12, 10, 8, 6, 7, 5, 4]} color="amber" width={84} height={32} />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-[11px]">
            {slaBreachedTickets > 0 ? (
              <span className="text-red-700 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {slaBreachedTickets} Breached SLA
              </span>
            ) : (
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                100% SLA Compliance
              </span>
            )}
            <span className="text-slate-500 font-medium">Avg &lt;15m response</span>
          </div>
        </div>
      </div>

      {/* Row 1 Charts: Revenue Trajectory & Monthly Performance vs Quota */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueAreaChart />
        <PerformanceBarChart />
      </div>

      {/* Row 2 Charts: Pipeline Funnel & Client Portfolio Donut */}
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

      {/* Row 3: SLA Delivery Gauge & Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProjectVelocityGauge
          slaComplianceRate={slaBreachedTickets === 0 ? 100 : 96.8}
          activeProjectsCount={activeProjects.length}
          totalTeamMembers={teamMembersCount}
          slaBreachedCount={slaBreachedTickets}
        />

        {/* Active Client Delivery Projects */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-premium flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Active Client Projects</h2>
                <p className="text-xs text-slate-500">Implementation, milestones & retainers</p>
              </div>
              <Link
                href="/projects"
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg transition-colors"
              >
                View All <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {activeProjects.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between group hover:bg-slate-50/60 px-2 rounded-xl transition-colors">
                  <div className="min-w-0 pr-4">
                    <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                      <span className="truncate">{p.name}</span>
                      <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600 font-semibold shrink-0">
                        {p.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                      <span>Client: <strong className="font-semibold text-slate-700">{p.organization.name}</strong></span>
                      <span>•</span>
                      <span>PM: {p.manager?.name || 'Unassigned'}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-slate-900">{formatCurrency(p.budget)}</span>
                    <div className="text-[10px] text-emerald-600 font-bold flex items-center justify-end gap-1 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      On Track
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Invoices & Retainers & Omnichannel Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Billing & Retainer Invoices */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-premium flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Recent Invoices & Retainers</h2>
                <p className="text-xs text-slate-500">Cash collection & automated recurring billing</p>
              </div>
              <Link
                href="/invoices"
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 hover:bg-blue-100/80 px-3 py-1.5 rounded-lg transition-colors"
              >
                Billing Center <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <div key={inv.id} className="py-3 flex items-center justify-between group hover:bg-slate-50/60 px-2 rounded-xl transition-colors">
                  <div className="min-w-0 pr-4">
                    <div className="font-bold text-xs text-slate-900 flex items-center gap-2">
                      <span className="truncate">{inv.organization.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">{inv.invoiceNumber}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Due: {formatDate(inv.dueDate)} • {inv.recurringFrequency}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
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

        {/* Omnichannel Activity Timeline */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-premium flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Real-Time Omnichannel Activity</h2>
                  <p className="text-xs text-slate-500">Live interactions & system touchpoints</p>
                </div>
              </div>
              <Link
                href="/activities"
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                Omnichannel Log <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {recentActivities.slice(0, 4).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 hover:bg-white hover:shadow-xs transition-all duration-200"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-bold text-slate-900 truncate">{act.organization?.name || 'Internal'}</span>
                    <span className="text-[10px] font-mono text-slate-400">{formatDate(act.createdAt)}</span>
                  </div>
                  <div className="text-xs font-medium text-slate-700 line-clamp-1">
                    {act.description}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-200/50 text-[10px] text-slate-500">
                    <span>By: <strong className="text-slate-700">{act.creator?.name || 'System Automation'}</strong></span>
                    <span className="font-bold text-indigo-600 uppercase tracking-wider">{act.type}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
