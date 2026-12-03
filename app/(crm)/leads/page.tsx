import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { isRouteAllowedDynamic } from '@/lib/permissions-server';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { LeadsClient } from '@/components/leads/LeadsClient';

export const revalidate = 0;

export default async function LeadsPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowedDynamic(session.role, '/leads')) {
    return <PermissionDenied role={session.role} moduleName="Lead Qualification & Ingestion" />;
  }

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return <LeadsClient initialLeads={leads} />;
}
