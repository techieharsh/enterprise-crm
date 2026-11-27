import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { UserRole, AuthSession, ROLE_CONFIGS, isRouteAllowed } from './permissions';

export * from './permissions';

export async function getCurrentSession(): Promise<AuthSession> {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get('auth_session');

    if (sessionCookie && sessionCookie.value) {
      const parsed = JSON.parse(decodeURIComponent(sessionCookie.value));
      const user = await prisma.user.findUnique({
        where: { id: parsed.id },
        include: { clientAccess: { include: { organization: true } } },
      });

      if (user) {
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
          department: user.department,
          title: user.title,
          organizationId: user.clientAccess?.organizationId,
          organizationName: user.clientAccess?.organization?.name,
        };
      }
    }
  } catch (err) {
    // fallback
  }

  // Default to Super Admin Alex Vance if no cookie is set
  const defaultUser = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
    include: { clientAccess: { include: { organization: true } } },
  });

  if (!defaultUser) {
    return {
      id: 'demo-admin',
      name: 'Alex Vance',
      email: 'alex.vance@company.com',
      role: 'SUPER_ADMIN',
      department: 'Executive',
      title: 'CEO & Co-Founder',
    };
  }

  return {
    id: defaultUser.id,
    name: defaultUser.name,
    email: defaultUser.email,
    role: defaultUser.role as UserRole,
    department: defaultUser.department,
    title: defaultUser.title,
    organizationId: defaultUser.clientAccess?.organizationId,
    organizationName: defaultUser.clientAccess?.organization?.name,
  };
}
