import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { WorkflowsClient } from '@/components/workflows/WorkflowsClient';

export const revalidate = 0;

export default async function WorkflowsPage() {
  if (!FEATURES.workflows) {
    redirect('/');
  }

  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/workflows')) {
    return <PermissionDenied role={session.role} moduleName="Workflow Automation Rules" />;
  }

  const [workflows, runsCount] = await Promise.all([
    prisma.workflowRule.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.count({
      where: { entityType: 'WORKFLOW' },
    }),
  ]);

  return <WorkflowsClient initialRules={workflows} initialRunsCount={runsCount} />;
}
