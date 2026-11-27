import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { InvoicesClient } from '@/components/invoices/InvoicesClient';

export const revalidate = 0;

export default async function InvoicesPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/invoices')) {
    return <PermissionDenied role={session.role} moduleName="Invoicing & Revenue Operations" />;
  }

  const [invoices, organizations] = await Promise.all([
    prisma.invoice.findMany({
      include: {
        organization: { select: { id: true, name: true, city: true, country: true, domain: true } },
        items: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <InvoicesClient initialInvoices={invoices as any} organizations={organizations} />;
}
