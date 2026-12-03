import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { AuditClient } from '@/components/audit/AuditClient';

export const revalidate = 0;

export default async function AuditPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/audit')) {
    return <PermissionDenied role={session.role} moduleName="Security & Compliance Audit Trail" />;
  }

  const auditLogs = await prisma.auditLog.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return <AuditClient auditLogs={auditLogs} />;
}
