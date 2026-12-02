import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { TicketsClient } from '@/components/tickets/TicketsClient';

export const revalidate = 0;

export default async function TicketsPage() {
  if (!FEATURES.tickets) {
    redirect('/');
  }

  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/tickets')) {
    return <PermissionDenied role={session.role} moduleName="Helpdesk & SLA Tickets" />;
  }

  const [tickets, organizations] = await Promise.all([
    prisma.ticket.findMany({
      include: {
        organization: { select: { id: true, name: true } },
        assignedTo: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <TicketsClient initialTickets={tickets as any} organizations={organizations} />;
}
