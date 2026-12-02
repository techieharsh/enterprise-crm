import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FEATURES } from '@/lib/features';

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
    } else if (email) {
      user = await prisma.user.findFirst({
        where: { email: { equals: email.trim().toLowerCase() } },
        include: { clientAccess: { include: { organization: true } } },
      });
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User not found. Please check your email or select a quick-login profile.' },
        { status: 404 }
      );
    }

    const validPassword = user.password || 'demo123';

    // Always verify password when credentials are submitted
    if (password !== undefined) {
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
    } else if (isDemoQuickLogin) {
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
        // Prevent 1-click demo login from bypassing a user-updated password
        return NextResponse.json(
          {
            error:
              'Password was updated for this account. Please sign in using your email and new password.',
            requirePassword: true,
          },
          { status: 401 }
        );
      }
    }

    // Record login timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(() => {});

    const sessionData = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      organizationId: user.clientAccess?.organizationId || null,
      organizationName: user.clientAccess?.organization?.name || null,
    };

    const redirectUrl = user.role === 'CLIENT_USER' ? '/portal' : '/';

    const response = NextResponse.json({
      success: true,
      user: sessionData,
      redirectUrl,
    });

    response.cookies.set({
      name: 'auth_session',
      value: encodeURIComponent(JSON.stringify(sessionData)),
      path: '/',
      httpOnly: false, // Accessible for client-side state
      maxAge: 60 * 60 * 24 * 7, // 7 days
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error during authentication.' }, { status: 500 });
  }
}
