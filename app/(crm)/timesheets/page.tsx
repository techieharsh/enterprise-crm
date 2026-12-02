import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { TimesheetsClient } from '@/components/timesheets/TimesheetsClient';

export const revalidate = 0;

export default async function TimesheetsPage() {
  if (!FEATURES.timesheets) {
    redirect('/');
  }

  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/timesheets')) {
    return <PermissionDenied role={session.role} moduleName="Time Tracking & Billable Hours" />;
  }

  const [timeEntries, tasks, users] = await Promise.all([
    prisma.timeEntry.findMany({
      include: {
        user: { select: { id: true, name: true, department: true } },
        task: {
          include: {
            project: {
              include: {
                organization: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.task.findMany({
      include: {
        project: {
          select: {
            name: true,
            organization: { select: { name: true } },
          },
        },
      },
      take: 100,
    }),
    prisma.user.findMany({
      where: { role: { not: 'CLIENT_USER' } },
      select: { id: true, name: true },
      take: 50,
    }),
  ]);

  const taskOptions = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    projectName: t.project.name,
    clientName: t.project.organization?.name,
  }));

  return (
    <TimesheetsClient
      initialEntries={timeEntries as any}
      tasks={taskOptions}
      users={users}
    />
  );
}
