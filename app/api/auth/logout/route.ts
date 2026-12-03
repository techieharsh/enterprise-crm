import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

async function recordLogoutAudit(req: NextRequest, reason?: string) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const verified = await verifySessionToken(token);
    if (verified.valid) {
      await prisma.auditLog.create({
        data: {
          userId: verified.payload.id,
          entityType: verified.payload.role === 'CLIENT_USER' ? 'CLIENT_PORTAL' : 'USER',
          entityId: verified.payload.id,
          action: 'LOGOUT',
          details: `Signed out ${verified.payload.email}${reason ? ` (${reason})` : ''}`,
        },
      });
    }
  } catch {
    // non-fatal audit write failure
  }
}

export async function POST(req: NextRequest) {
  let reason: string | undefined;
  try {
    const body = await req.json();
    if (body && typeof body.reason === 'string') {
      reason = body.reason;
    }
  } catch {
    // empty body allowed
  }

  await recordLogoutAudit(req, reason);

  const redirectUrl = reason ? `/login?reason=${encodeURIComponent(reason)}` : '/login';
  const response = NextResponse.json({ success: true, redirectUrl });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  return response;
}

export async function GET(req: NextRequest) {
  // Never log out background Next.js router prefetch requests
  const isPrefetch =
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch';
  if (isPrefetch) {
    return new NextResponse(null, { status: 204 });
  }

  await recordLogoutAudit(req);

  const response = new NextResponse(null, { status: 307 });
  response.headers.set('Location', '/login');
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  return response;
}
