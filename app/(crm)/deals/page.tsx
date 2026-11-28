import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { DealsKanbanClient } from '@/components/deals/DealsKanbanClient';

export const revalidate = 0;

export default async function DealsPipelinePage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/deals')) {
    return <PermissionDenied role={session.role} moduleName="Deals & Sales Pipeline" />;
  }

  const [stages, deals, organizations] = await Promise.all([
    prisma.pipelineStage.findMany({ orderBy: { order: 'asc' } }),
    prisma.deal.findMany({
      include: {
        organization: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
        invoices: {
          select: {
            id: true,
            invoiceNumber: true,
            totalAmount: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <DealsKanbanClient
      initialStages={stages}
      initialDeals={deals as any}
      organizations={organizations}
    />
  );
}
