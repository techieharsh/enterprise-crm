import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { ProjectsClient } from '@/components/projects/ProjectsClient';

export const revalidate = 0;

export default async function ProjectsPage() {
  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/projects')) {
    return <PermissionDenied role={session.role} moduleName="Client Delivery & Retainer Projects" />;
  }

  const [projects, organizations, managers] = await Promise.all([
    prisma.project.findMany({
      include: {
        organization: { select: { id: true, name: true } },
        manager: { select: { id: true, name: true, email: true } },
        milestones: {
          orderBy: { order: 'asc' },
        },
        tasks: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: {
        role: { in: ['SUPER_ADMIN', 'ENGINEERING_DIRECTOR', 'PROJECT_MANAGER', 'SALES_DIRECTOR'] },
      },
      select: { id: true, name: true, role: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <ProjectsClient
      initialProjects={projects as any}
      organizations={organizations}
      managers={managers}
    />
  );
}
