import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  return handlePasswordUpdate(req);
}

export async function POST(req: NextRequest) {
  return handlePasswordUpdate(req);
}

async function handlePasswordUpdate(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session || !session.id) {
      return NextResponse.json(
        { error: 'Unauthorized: Active user session required to update password.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword || typeof currentPassword !== 'string') {
      return NextResponse.json(
        { error: 'Current password is required.' },
        { status: 400 }
      );
    }

    if (!newPassword || typeof newPassword !== 'string') {
      return NextResponse.json(
        { error: 'New password is required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirmation password do not match.' },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: 'New password must be different from your current password.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, name: true, role: true, password: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User record not found in system.' },
        { status: 404 }
      );
    }

    const currentSavedPassword = user.password || 'demo123';
    if (currentPassword !== currentSavedPassword) {
      return NextResponse.json(
        { error: 'Current password entered is incorrect.' },
        { status: 400 }
      );
    }

    // Update password in database
    await prisma.user.update({
      where: { id: user.id },
      data: { password: newPassword },
    });

    // Record audit trail log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        entityType: user.role === 'CLIENT_USER' ? 'CLIENT_PORTAL' : 'USER',
        entityId: user.id,
        action: 'UPDATE',
        details: `Password changed successfully for account ${user.email} (${user.name})`,
      },
    }).catch((err) => {
      console.warn('Audit log write warning:', err);
    });

    // Automatically log out by clearing the auth_session cookie
    const response = NextResponse.json({
      success: true,
      loggedOut: true,
      message: 'Password updated! Signing you out so you can log in with your new password.',
    });
    response.cookies.delete('auth_session');
    return response;
  } catch (error: any) {
    console.error('Password update error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error updating password.' },
      { status: 500 }
    );
  }
}
