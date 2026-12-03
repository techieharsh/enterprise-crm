import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { LEAD_SOURCE_LABELS, LeadSource } from '@/lib/leads';

export const revalidate = 0; // Dynamic server component

export default async function DashboardPage() {
  const [
    session,
    totalClientsCount,
    tier1Count,
    tier2Count,
    tier3Count,
    openDeals,
    wonDeals,
    activeProjects,
    allProjects,
    allLeads,
    openTickets,
    slaBreachedTickets,
    invoices,
    recentActivities,
    stages,
    teamMembersCount,
  ] = await Promise.all([
    getCurrentSession(),
    prisma.organization.count(),
    prisma.organization.count({ where: { tier: 'TIER_1_ENTERPRISE' } }),
    prisma.organization.count({ where: { tier: 'TIER_2_MIDMARKET' } }),
    prisma.organization.count({ where: { tier: 'TIER_3_STARTUP' } }),
    prisma.deal.findMany({ where: { status: 'OPEN' }, include: { stage: true, organization: true } }),
    prisma.deal.findMany({ where: { status: 'WON' } }),
    prisma.project.findMany({
      where: { status: 'IN_PROGRESS' },
      include: { organization: true, manager: true },
      take: 5,
    }),
    prisma.project.findMany({ select: { status: true } }),
    prisma.lead.findMany({ select: { source: true, status: true, createdAt: true } }),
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
  const overdueInvoicesCount = invoices.filter((i) => i.status === 'OVERDUE').length;

  const totalLeadsCount = allLeads.length;
  const convertedLeadsCount = allLeads.filter((l) => l.status === 'CONVERTED').length;

  const sourceColorMap: Record<string, string> = {
    WEBSITE: '#2563eb',
    SOCIAL_MEDIA: '#ec4899',
    INBOUND: '#3b82f6',
    OUTBOUND: '#6366f1',
    REFERRAL: '#f59e0b',
    CAMPAIGN: '#10b981',
    SOFTWARE: '#8b5cf6',
  };

  const sourceCounts = new Map<string, number>();
  for (const lead of allLeads) {
    const key = lead.source || 'WEBSITE';
    sourceCounts.set(key, (sourceCounts.get(key) || 0) + 1);
  }

  const leadSourceMetrics = Array.from(sourceCounts.entries())
    .map(([source, count]) => ({
      source,
      label: LEAD_SOURCE_LABELS[source as LeadSource] || source,
      count,
      percentage: totalLeadsCount > 0 ? Math.round((count / totalLeadsCount) * 100) : 0,
      color: sourceColorMap[source] || '#94a3b8',
    }))
    .sort((a, b) => b.count - a.count);

  const projectStatusMetrics = [
    {
      key: 'IN_PROGRESS',
      label: 'In Progress',
      count: allProjects.filter((p) => p.status === 'IN_PROGRESS').length,
      color: '#2563eb',
    },
    {
      key: 'PLANNING',
      label: 'Planning',
      count: allProjects.filter((p) => p.status === 'PLANNING').length,
      color: '#f59e0b',
    },
    {
      key: 'COMPLETED',
      label: 'Completed',
      count: allProjects.filter((p) => p.status === 'COMPLETED').length,
      color: '#10b981',
    },
    {
      key: 'ON_HOLD',
      label: 'On Hold',
      count: allProjects.filter((p) => p.status === 'ON_HOLD').length,
      color: '#8b5cf6',
    },
  ];

  const stagesWithMetrics = stages.map((s) => {
    const stageDeals = openDeals.filter((d) => d.stageId === s.id);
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
    <DashboardClient
      userName={session.name}
      totalClientsCount={totalClientsCount}
      tier1Count={tier1Count}
      tier2Count={tier2Count}
      tier3Count={tier3Count}
      totalLeadsCount={totalLeadsCount}
      convertedLeadsCount={convertedLeadsCount}
      leadSourceMetrics={leadSourceMetrics}
      openDealsCount={openDeals.length}
      totalPipelineValue={totalPipelineValue}
      totalWonValue={totalWonValue}
      totalBilled={totalBilled}
      overdueInvoicesCount={overdueInvoicesCount}
      activeProjectsCount={activeProjects.length}
      totalProjectsCount={allProjects.length}
      projectStatusMetrics={projectStatusMetrics}
      activeProjects={activeProjects.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code,
        budget: p.budget,
        organizationName: p.organization.name,
        managerName: p.manager?.name || 'Unassigned',
      }))}
      openTicketsCount={openTickets}
      slaBreachedTickets={slaBreachedTickets}
      teamMembersCount={teamMembersCount}
      invoices={invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        organizationName: inv.organization.name,
        dueDate: inv.dueDate.toISOString(),
        recurringFrequency: inv.recurringFrequency,
        totalAmount: inv.totalAmount,
        status: inv.status,
      }))}
      recentActivities={recentActivities.map((act) => ({
        id: act.id,
        organizationName: act.organization?.name || 'Internal',
        description: act.description || 'Activity logged',
        creatorName: act.creator?.name || 'System',
        type: act.type,
        createdAt: act.createdAt.toISOString(),
      }))}
      stagesWithMetrics={stagesWithMetrics}
    />
  );
}
