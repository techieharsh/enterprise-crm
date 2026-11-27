import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { AccountsListClient } from '@/components/accounts/AccountsListClient';

export const revalidate = 0;

export default async function AccountsPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/accounts')) {
    return <PermissionDenied role={session.role} moduleName="Client Accounts Directory" />;
  }

  const accounts = await prisma.organization.findMany({
    include: {
      contacts: true,
      projects: { select: { id: true } },
      invoices: { select: { totalAmount: true } },
      accountManager: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return <AccountsListClient initialAccounts={accounts as any} />;
}
