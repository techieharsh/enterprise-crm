import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { ContractsClient } from '@/components/contracts/ContractsClient';

export const revalidate = 0;

export default async function ContractsPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/contracts')) {
    return <PermissionDenied role={session.role} moduleName="Contracts & E-Signatures" />;
  }

  const [contracts, organizations] = await Promise.all([
    prisma.contract.findMany({
      include: {
        organization: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <ContractsClient initialContracts={contracts as any} organizations={organizations} />;
}
