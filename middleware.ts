import { NextRequest, NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  SESSION_SLIDE_INTERVAL_MS,
  signSessionToken,
  verifySessionToken,
} from '@/lib/session-token';

const PUBLIC_PAGE_PATHS = new Set(['/login']);
const PUBLIC_API_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/session',
]);

function applyNoCacheHeaders(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public auth endpoints and login page
  if (PUBLIC_PAGE_PATHS.has(pathname) || PUBLIC_API_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const isApiRoute = pathname.startsWith('/api/');
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const verification = await verifySessionToken(rawToken);

  if (!verification.valid) {
    if (isApiRoute) {
      const res = NextResponse.json(
        {
          error:
            verification.reason === 'idle_timeout' || verification.reason === 'expired'
              ? 'Your session has expired. Please sign in again.'
              : 'Authentication required.',
          code: verification.reason,
        },
        { status: 401 }
      );
      if (rawToken) {
        res.cookies.delete(SESSION_COOKIE_NAME);
      }
      return applyNoCacheHeaders(res);
    }

    // For page requests, let Server Components (`getCurrentSession()`) inspect the cookie reason
    // and emit a host-preserving relative `redirect('/login...')`.
    return applyNoCacheHeaders(NextResponse.next());
  }

  const res = NextResponse.next();
  if (!isApiRoute) {
    applyNoCacheHeaders(res);
  }

  const { payload } = verification;

  // Slide session activity timestamp on active requests (throttled to once per minute)
  // Skip sliding on Next.js router prefetch requests so background prefetches don't extend idle time
  const isPrefetch =
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch';

  const now = Date.now();
  if (!isPrefetch && now - payload.lastActiveAt >= SESSION_SLIDE_INTERVAL_MS) {
    const updatedPayload = { ...payload, lastActiveAt: now };
    const refreshedToken = await signSessionToken(updatedPayload);
    const maxAgeSeconds = Math.max(1, Math.floor((updatedPayload.exp - now) / 1000));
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

  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico and common image/asset extensions
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)',
  ],
};
