import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { ClientInvoicesList } from '@/components/portal/ClientInvoicesList';

export const revalidate = 0;

export default async function ClientInvoicesPage() {
  const session = await getCurrentSession();

  const clientOrg = await prisma.organization.findFirst({
    where: session.organizationId ? { id: session.organizationId } : undefined,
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
