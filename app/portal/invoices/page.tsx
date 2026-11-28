import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { ClientInvoicesList } from '@/components/portal/ClientInvoicesList';

export const revalidate = 0;

export default async function ClientInvoicesPage({
  searchParams,
}: {
  searchParams?: { orgId?: string };
}) {
  const session = await getCurrentSession();
  const effectiveOrgId = session.role === 'CLIENT_USER'
    ? (session.organizationId || undefined)
    : (searchParams?.orgId || session.organizationId || undefined);

  const clientOrg = await prisma.organization.findFirst({
    where: effectiveOrgId ? { id: effectiveOrgId } : undefined,
    include: {
      invoices: {
        include: {
          items: true,
          payments: true,
          organization: true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!clientOrg) return <div>No client account found.</div>;

  return (
    <ClientInvoicesList
      initialInvoices={clientOrg.invoices as any}
      orgName={clientOrg.name}
    />
  );
}
