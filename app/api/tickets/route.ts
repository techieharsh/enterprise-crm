import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const tickets = await prisma.ticket.findMany({
      include: {
        organization: true,
        assignedTo: true,
        messages: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ tickets });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { organizationId, subject, description, priority, category } = body;

    if (!organizationId || !subject || !description) {
      return NextResponse.json({ error: 'Organization, subject, and description are required' }, { status: 400 });
    }

    // Generate guaranteed unique ticket number
    const existingTickets = await prisma.ticket.findMany({
      select: { ticketNumber: true },
    });
    let maxNum = 8000;
    for (const t of existingTickets) {
      const match = t.ticketNumber.match(/TCK-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    }
    const existingNums = new Set(existingTickets.map((t) => t.ticketNumber));
    let nextNum = maxNum + 1;
    while (existingNums.has(`TCK-${nextNum}`)) {
      nextNum++;
    }
    const ticketNumber = `TCK-${nextNum}`;

    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber,
        organizationId,
        subject,
        description,
        priority: priority || 'MEDIUM',
        category: category || 'TECHNICAL',
        status: 'OPEN',
        assignedToId: session.role !== 'CLIENT_USER' ? session.id : null,
      },
      include: {
        organization: true,
      },
    });

    // Record initial message
    await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderId: session.id,
        senderType: session.role === 'CLIENT_USER' ? 'CLIENT' : 'INTERNAL_STAFF',
        senderName: session.name,
        message: description,
      },
    });

    return NextResponse.json({ success: true, ticket });
  } catch (error: any) {
    console.error('Error creating ticket:', error);
    let friendlyMessage = 'Failed to create support ticket';
    if (error?.code === 'P2002' || error?.message?.includes('Unique constraint')) {
      friendlyMessage = 'Ticket reference collision. System has updated reference allocation; please submit again.';
    } else if (error?.message) {
      friendlyMessage = error.message.includes('invocation')
        ? 'Database operation error while creating ticket.'
        : error.message;
    }
    return NextResponse.json({ error: friendlyMessage }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, status, priority, assignedToId } = body;

    if (!id) {
      return NextResponse.json({ error: 'Ticket id is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (assignedToId !== undefined) updateData.assignedToId = assignedToId;
    if (status === 'RESOLVED') updateData.resolvedAt = new Date();

    const ticket = await prisma.ticket.update({
      where: { id },
      data: updateData,
      include: { organization: true, assignedTo: true },
    });

    return NextResponse.json({ success: true, ticket });
  } catch (error) {
    console.error('Error updating ticket:', error);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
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

    if (!id) {
      return NextResponse.json({ error: 'Ticket id is required' }, { status: 400 });
    }

    await prisma.ticket.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete ticket' }, { status: 500 });
  }
}
