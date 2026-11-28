import { redirect } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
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
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        currentRole={session.role}
        currentUserName={session.name}
        currentUserEmail={session.email}
        currentUserTitle={session.title || undefined}
      />
      <div className="flex flex-1">
        <Sidebar currentRole={session.role} allowedRoutes={allowedRoutes} />
        <main className="flex-1 p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
