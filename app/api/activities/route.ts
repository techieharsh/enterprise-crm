import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await req.json();
    const { type, subject, description, organizationId, outcome, durationMinutes } = body;

    if (!subject) {
      return NextResponse.json({ error: 'Subject is required' }, { status: 400 });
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
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Activity id required' }, { status: 400 });

    await prisma.activity.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete activity' }, { status: 500 });
  }
}
