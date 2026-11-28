import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { PortalHeaderNav } from '@/components/portal/PortalHeaderNav';

export default async function ClientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  // Fetch client organizations for switching client view in portal
  const organizations = await prisma.organization.findMany({
    select: { id: true, name: true, tier: true },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/70">
      <PortalHeaderNav
        organizations={organizations}
        sessionName={session.name}
        sessionRole={session.role}
        defaultOrgId={session.organizationId || organizations[0]?.id}
      />

      <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
