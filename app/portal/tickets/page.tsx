import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { ClientTicketsList } from '@/components/portal/ClientTicketsList';

export const revalidate = 0;

export default async function ClientTicketsPage({
  searchParams,
}: {
  searchParams?: { orgId?: string };
}) {
  if (!FEATURES.tickets) {
    redirect('/portal');
  }

  const session = await getCurrentSession();
  const effectiveOrgId = session.role === 'CLIENT_USER'
    ? (session.organizationId || undefined)
    : (searchParams?.orgId || session.organizationId || undefined);

  const clientOrg = await prisma.organization.findFirst({
    where: effectiveOrgId ? { id: effectiveOrgId } : undefined,
    include: {
      tickets: {
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!clientOrg) return <div>No client account found.</div>;

  return (
    <ClientTicketsList
      initialTickets={clientOrg.tickets as any}
      organizationId={clientOrg.id}
      orgName={clientOrg.name}
    />
  );
}
