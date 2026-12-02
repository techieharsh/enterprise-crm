import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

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
      openDealsCount={openDeals.length}
      totalPipelineValue={totalPipelineValue}
      totalWonValue={totalWonValue}
      totalBilled={totalBilled}
      overdueInvoicesCount={overdueInvoicesCount}
      activeProjectsCount={activeProjects.length}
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
