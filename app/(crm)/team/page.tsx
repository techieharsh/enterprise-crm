import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { getDynamicPermissionsMap } from '@/lib/permissions-server';
import { TeamRosterClient } from '@/components/team/TeamRosterClient';
import { InteractivePermissionMatrix } from '@/components/team/InteractivePermissionMatrix';
import { Users2 } from 'lucide-react';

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
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users2 className="w-6 h-6 text-indigo-600" />
            {teamMembers.length} Team Members & Dynamic Permission Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure module permissions interactively, reassign employee roles, and enforce route guards
          </p>
        </div>
      </div>

      {/* Interactive Click-to-Toggle Permission Matrix */}
      <InteractivePermissionMatrix
        initialPermissions={permissionsMap}
        currentUserRole={session.role}
      />

      {/* Interactive Team Roster & Role Reassignment */}
      <TeamRosterClient
        initialMembers={teamMembers}
        currentUserRole={session.role}
      />
    </div>
  );
}
