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
  Plus
} from 'lucide-react';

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

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full text-xs font-medium mb-3 border border-indigo-400/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Operational Hub • Live Production Data
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Executive BI & Command Center</h1>
          <p className="text-slate-300 text-sm mt-1">
            Monitoring 50 cross-functional team members, 105 active client accounts, and active revenue pipelines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/deals"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            New Deal
          </Link>
          <Link
            href="/invoices"
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all border border-white/10"
          >
            <CreditCard className="w-4 h-4" />
            Billing Center
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Clients */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Client Accounts</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{totalClientsCount} Active</div>
          <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
            <span className="text-emerald-600 font-semibold">{tier1Count} Enterprise</span>
            <span>•</span>
            <span>{tier2Count} Mid-Market</span>
            <span>•</span>
            <span>{tier3Count} Startup</span>
          </div>
        </div>

        {/* Pipeline Value */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Active Sales Pipeline</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{formatCurrency(totalPipelineValue)}</div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-emerald-600 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{openDeals.length} active opportunities</span>
          </div>
        </div>

        {/* Delivery & Team Capacity */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Team & Service Delivery</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{activeProjects.length} Projects Live</div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500">
            <Users className="w-3.5 h-3.5 text-purple-600" />
            <span>{teamMembersCount} Staff Members Allocated</span>
          </div>
        </div>

        {/* Helpdesk & SLA Health */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Helpdesk & SLA Health</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <LifeBuoy className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">{openTickets} Open Tickets</div>
          <div className="flex items-center gap-1.5 mt-2 text-[11px]">
            {slaBreachedTickets > 0 ? (
              <span className="text-red-600 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {slaBreachedTickets} Breached SLA
              </span>
            ) : (
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                100% SLA Compliance
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Visual Sales Pipeline Stages Bar */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pipeline Velocity & Funnel</h2>
            <p className="text-xs text-slate-500">Distribution of active deals across commercial pipeline stages</p>
          </div>
          <Link href="/deals" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Open Kanban Board <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stages.map((stage) => {
            const stageDeals = openDeals.filter(d => d.stageId === stage.id);
            const stageValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
            return (
              <div key={stage.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-600 truncate">{stage.name}</span>
                  <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-1.5 py-0.5 rounded-full">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-900">{formatCurrency(stageValue)}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{stage.probability}% Win Probability</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Section: Active Projects & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Client Delivery Projects */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Active Client Projects</h2>
              <p className="text-xs text-slate-500">Implementation & retainer deliveries</p>
            </div>
            <Link href="/projects" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {activeProjects.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-xs text-slate-900 flex items-center gap-2">
                    {p.name}
                    <span className="text-[10px] font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                      {p.code}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Client: <span className="font-medium text-slate-700">{p.organization.name}</span> • PM: {p.manager?.name || 'Unassigned'}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-900">{formatCurrency(p.budget)}</span>
                  <div className="text-[10px] text-emerald-600 font-medium">On Track</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Billing & Retainer Invoices */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Invoices & Retainers</h2>
              <p className="text-xs text-slate-500">Cash collection and subscription tracking</p>
            </div>
            <Link href="/invoices" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Billing Center <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {invoices.map((inv) => (
              <div key={inv.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-xs text-slate-900 flex items-center gap-2">
                    {inv.organization.name}
                    <span className="text-[10px] font-mono text-slate-400">{inv.invoiceNumber}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Due: {formatDate(inv.dueDate)} • {inv.recurringFrequency}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      inv.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-700'
                        : inv.status === 'OVERDUE'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-blue-100 text-blue-700'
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
  );
}
