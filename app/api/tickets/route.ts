import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';

export async function GET() {
  try {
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
    const session = await getCurrentSession();
    const body = await req.json();
    const { organizationId, subject, description, priority, category } = body;

    if (!organizationId || !subject || !description) {
      return NextResponse.json({ error: 'Organization, subject, and description are required' }, { status: 400 });
    }

    const ticketCount = await prisma.ticket.count();
    const ticketNumber = `TCK-${8100 + ticketCount}`;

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
  } catch (error) {
    console.error('Error creating ticket:', error);
    return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession();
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
