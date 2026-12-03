import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from './prisma';
import { UserRole, AuthSession } from './permissions';
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
  SessionVerifyReason,
} from './session-token';

export * from './permissions';

export interface SessionLookupResult {
  session: AuthSession | null;
  reason?: SessionVerifyReason | 'user_inactive' | 'user_not_found';
}

/**
 * Resolves the authenticated session from the signed `auth_session` cookie
 * without ever falling back to a default/admin user.
 */
export async function getSessionStatus(): Promise<SessionLookupResult> {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

    const verification = await verifySessionToken(sessionCookie?.value);
    if (!verification.valid) {
      return { session: null, reason: verification.reason };
    }

    const user = await prisma.user.findUnique({
      where: { id: verification.payload.id },
      include: { clientAccess: { include: { organization: true } } },
    });

    if (!user) {
      return { session: null, reason: 'user_not_found' };
    }

    if (user.status !== 'ACTIVE') {
      return { session: null, reason: 'user_inactive' };
    }

    return {
      session: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
        department: user.department,
        title: user.title,
        organizationId: user.clientAccess?.organizationId || null,
        organizationName: user.clientAccess?.organization?.name || null,
      },
    };
  } catch {
    return { session: null, reason: 'invalid' };
  }
}

/**
 * Returns the authenticated user session for API route handlers, or null if unauthenticated.
 */
export async function getOptionalSession(): Promise<AuthSession | null> {
  const { session } = await getSessionStatus();
  return session;
}

/**
 * Returns the authenticated user session for Server Components/Pages.
 * Redirects unauthenticated or expired sessions to `/login`.
 */
export async function getCurrentSession(): Promise<AuthSession> {
  const { session, reason } = await getSessionStatus();
  if (!session) {
    if (reason === 'idle_timeout' || reason === 'expired') {
      redirect(`/login?reason=${reason}`);
    }
    redirect('/login');
  }
  return session;
}
