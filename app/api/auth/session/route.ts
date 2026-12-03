import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  IDLE_TIMEOUT_MS,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from '@/lib/session-token';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const verification = await verifySessionToken(token);

  if (!verification.valid) {
    const res = NextResponse.json(
      { authenticated: false, reason: verification.reason },
      { status: 401 }
    );
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res;
  }

  const user = await prisma.user.findUnique({
    where: { id: verification.payload.id },
    include: { clientAccess: { include: { organization: true } } },
  });

  if (!user || user.status !== 'ACTIVE') {
    const res = NextResponse.json(
      { authenticated: false, reason: !user ? 'user_not_found' : 'user_inactive' },
      { status: 401 }
    );
    res.cookies.delete(SESSION_COOKIE_NAME);
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res;
  }

  const shouldTouch = new URL(req.url).searchParams.get('touch') === '1';
  const now = Date.now();
  const payload = shouldTouch
    ? { ...verification.payload, lastActiveAt: now }
    : verification.payload;

  const res = NextResponse.json({
    authenticated: true,
    idleTimeoutMs: IDLE_TIMEOUT_MS,
    lastActiveAt: payload.lastActiveAt,
    exp: payload.exp,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.clientAccess?.organizationId || null,
      organizationName: user.clientAccess?.organization?.name || null,
    },
  });

  if (shouldTouch) {
    const refreshedToken = await signSessionToken(payload);
    const maxAgeSeconds = Math.max(1, Math.floor((payload.exp - now) / 1000));
    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: refreshedToken,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: maxAgeSeconds,
    });
  }

  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  return res;
}
