import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { ActivitiesClient } from '@/components/activities/ActivitiesClient';

export const revalidate = 0;

export default async function ActivitiesPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/activities')) {
    return <PermissionDenied role={session.role} moduleName="Omnichannel Communications" />;
  }

  const [activities, organizations] = await Promise.all([
    prisma.activity.findMany({
      include: {
        creator: { select: { name: true } },
        organization: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return <ActivitiesClient initialActivities={activities as any} organizations={organizations} />;
}
