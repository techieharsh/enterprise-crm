import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FEATURES } from '@/lib/features';
import { UserRole } from '@/lib/permissions';
import {
  ABSOLUTE_SESSION_MAX_AGE_MS,
  SESSION_COOKIE_NAME,
  buildSessionPayload,
  signSessionToken,
} from '@/lib/session-token';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, userId, password, isDemoQuickLogin } = body;

    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        include: { clientAccess: { include: { organization: true } } },
      });
    } else if (email && typeof email === 'string') {
      user = await prisma.user.findFirst({
        where: { email: { equals: email.trim().toLowerCase() } },
        include: { clientAccess: { include: { organization: true } } },
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User not found. Please check your email or credentials.' },
        { status: 404 }
      );
    }

    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'This account is currently inactive or suspended. Please contact your administrator.' },
        { status: 403 }
      );
    }

    const validPassword = user.password || 'demo123';

    if (isDemoQuickLogin) {
      if (!FEATURES.demoQuickLogin) {
        return NextResponse.json(
          {
            error: 'Demo quick login is disabled. Please sign in with your email and password.',
            requirePassword: true,
          },
          { status: 403 }
        );
      }
      if (validPassword !== 'demo123') {
        return NextResponse.json(
          {
            error:
              'Password was updated for this account. Please sign in using your email and new password.',
            requirePassword: true,
          },
          { status: 401 }
        );
      }
    } else if (password !== undefined) {
      if (typeof password !== 'string' || password.length === 0) {
        return NextResponse.json(
          { error: 'Please enter your password to sign in.' },
          { status: 400 }
        );
      }

      if (password !== validPassword) {
        return NextResponse.json(
          {
            error:
              'Invalid password. Please enter your current password (your old password can no longer be used after a password change).',
          },
          { status: 401 }
        );
      }
    }

    await prisma.user
      .update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      })
      .catch(() => {});

    const sessionPayload = buildSessionPayload({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      department: user.department,
      organizationId: user.clientAccess?.organizationId || null,
      organizationName: user.clientAccess?.organization?.name || null,
    });

    const signedToken = await signSessionToken(sessionPayload);
    const redirectUrl = user.role === 'CLIENT_USER' ? '/portal' : '/';

    await prisma.auditLog
      .create({
        data: {
          userId: user.id,
          entityType: user.role === 'CLIENT_USER' ? 'CLIENT_PORTAL' : 'USER',
          entityId: user.id,
          action: 'LOGIN',
          details: `Signed in ${user.email} (${user.role})`,
        },
      })
      .catch(() => {});

    const response = NextResponse.json({
      success: true,
      user: {
        id: sessionPayload.id,
        email: sessionPayload.email,
        name: sessionPayload.name,
        role: sessionPayload.role,
        department: sessionPayload.department,
        organizationId: sessionPayload.organizationId,
        organizationName: sessionPayload.organizationName,
      },
      redirectUrl,
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: signedToken,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: Math.floor(ABSOLUTE_SESSION_MAX_AGE_MS / 1000),
    });

    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error during authentication.' }, { status: 500 });
  }
}
