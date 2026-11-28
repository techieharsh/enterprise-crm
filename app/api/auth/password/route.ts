import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';

export async function PATCH(req: NextRequest) {
  return handlePasswordUpdate(req);
}

export async function POST(req: NextRequest) {
  return handlePasswordUpdate(req);
}

async function handlePasswordUpdate(req: NextRequest) {
  try {
    const session = await getCurrentSession();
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

    if (confirmPassword && newPassword !== confirmPassword) {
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

    // Lookup user in SQLite database
    const rows = await prisma.$queryRawUnsafe<any[]>(
      'SELECT id, email, name, role, password FROM User WHERE id = ? LIMIT 1',
      session.id
    );
    const user = rows[0];

    if (!user) {
      return NextResponse.json(
        { error: 'User record not found in system.' },
        { status: 404 }
      );
    }

    const currentSavedPassword = user.password || 'demo123';
    if (currentPassword !== currentSavedPassword) {
      return NextResponse.json(
        { error: 'Current password entered is incorrect. (Default temporary password is demo123).' },
        { status: 400 }
      );
    }

    // Update password in database
    await prisma.$executeRawUnsafe(
      'UPDATE User SET password = ? WHERE id = ?',
      newPassword,
      user.id
    );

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

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully! You can now use your new password on future logins.',
    });
  } catch (error: any) {
    console.error('Password update error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error updating password.' },
      { status: 500 }
    );
  }
}
