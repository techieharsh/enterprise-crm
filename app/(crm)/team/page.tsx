import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { getDynamicPermissionsMap } from '@/lib/permissions-server';
import { TeamManagementClient } from '@/components/team/TeamManagementClient';

export const revalidate = 0;

export default async function TeamPage() {
  const session = await getCurrentSession();
  const permissionsMap = getDynamicPermissionsMap();

  const teamMembers = await prisma.user.findMany({
    where: { role: { not: 'CLIENT_USER' } },
    include: {
      team: { select: { name: true } },
      _count: {
        select: {
          assignedDeals: true,
          managedProjects: true,
          assignedTickets: true,
        },
      },
    },
    orderBy: [{ department: 'asc' }, { name: 'asc' }],
  });

  return (
    <TeamManagementClient
      initialMembers={teamMembers as any}
      initialPermissions={permissionsMap}
      currentUserRole={session.role}
    />
  );
}
