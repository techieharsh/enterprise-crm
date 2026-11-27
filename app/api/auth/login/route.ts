import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, userId } = body;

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
