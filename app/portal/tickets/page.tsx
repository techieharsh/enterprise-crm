import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { ClientTicketsList } from '@/components/portal/ClientTicketsList';

export const revalidate = 0;

export default async function ClientTicketsPage({
  searchParams,
}: {
  searchParams?: { orgId?: string };
}) {
  const session = await getCurrentSession();
  const effectiveOrgId = searchParams?.orgId || session.organizationId;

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
