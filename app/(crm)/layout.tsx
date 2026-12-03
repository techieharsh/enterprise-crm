import { redirect } from 'next/navigation';
import { CRMShell } from '@/components/layout/CRMShell';
import { getCurrentSession } from '@/lib/auth';
import { getDynamicPermissionsMap } from '@/lib/permissions-server';

export default async function CRMLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  // If a client logs in and tries to access staff CRM, redirect to Client Portal
  if (session.role === 'CLIENT_USER') {
    redirect('/portal');
  }

  const permissionsMap = getDynamicPermissionsMap();
  const allowedRoutes = permissionsMap[session.role] || [];

  return (
    <CRMShell
      currentUserId={session.id}
      currentRole={session.role}
      currentUserName={session.name}
      currentUserEmail={session.email}
      currentUserTitle={session.title || undefined}
      allowedRoutes={allowedRoutes}
    >
      {children}
    </CRMShell>
  );
}
