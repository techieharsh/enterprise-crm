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
  const isClientUser = session.role === 'CLIENT_USER';

  // SECURITY: If user is an actual client user, only fetch & pass their own organization!
  // Never leak the entire list of 100+ client organizations to a client browser.
  const organizations = isClientUser
    ? await prisma.organization.findMany({
        where: { id: session.organizationId || '' },
        select: { id: true, name: true, tier: true },
      })
    : await prisma.organization.findMany({
        select: { id: true, name: true, tier: true },
        orderBy: { name: 'asc' },
      });

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/70">
      <PortalHeaderNav
        organizations={organizations}
        sessionUserId={session.id}
        sessionName={session.name}
        sessionRole={session.role}
        defaultOrgId={isClientUser ? (session.organizationId || undefined) : (session.organizationId || organizations[0]?.id)}
      />

      <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
