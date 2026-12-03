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
    const { taskId, userId, hours, hourlyRate, description, billable } = body;

    if (!taskId || !hours) {
      return NextResponse.json({ error: 'Task and hours are required' }, { status: 400 });
    }

    const timeEntry = await prisma.timeEntry.create({
      data: {
        taskId,
        userId: userId || session.id,
        hours: parseFloat(hours) || 1,
        hourlyRate: parseFloat(hourlyRate) || 150,
        description: description || 'Delivery consulting & development work',
        billable: billable !== undefined ? billable : true,
        status: 'APPROVED',
      },
      include: {
        user: true,
        task: {
          include: {
            project: { include: { organization: true } },
          },
        },
      },
    });

    return NextResponse.json({ success: true, timeEntry });
  } catch (error) {
    console.error('Error logging time:', error);
    return NextResponse.json({ error: 'Failed to log time' }, { status: 500 });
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
    if (!id) return NextResponse.json({ error: 'Time entry id required' }, { status: 400 });

    await prisma.timeEntry.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete time entry' }, { status: 500 });
  }
}
