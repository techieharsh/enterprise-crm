import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { type, subject, description, organizationId, outcome, durationMinutes } = body;

    if (!subject || !String(subject).trim() || String(subject).trim().length < 3) {
      return NextResponse.json({ error: 'Subject is required (minimum 3 characters).' }, { status: 400 });
    }
    const mins = durationMinutes !== undefined && durationMinutes !== '' ? Number(durationMinutes) : 15;
    if (Number.isNaN(mins) || mins < 1 || mins > 1440) {
      return NextResponse.json({ error: 'Duration must be between 1 and 1440 minutes.' }, { status: 400 });
    }

    const activity = await prisma.activity.create({
      data: {
        type: type || 'CALL',
        subject,
        description,
        organizationId: organizationId || null,
        outcome: outcome || 'Successful contact',
        durationMinutes: parseInt(durationMinutes) || 15,
        createdById: session.id,
      },
      include: {
        creator: true,
        organization: true,
      },
    });

    return NextResponse.json({ success: true, activity });
  } catch (error) {
    console.error('Error logging activity:', error);
    return NextResponse.json({ error: 'Failed to log activity' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Activity id required' }, { status: 400 });

    await prisma.activity.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete activity' }, { status: 500 });
  }
}
