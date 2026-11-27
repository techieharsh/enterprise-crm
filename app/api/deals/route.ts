import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';

// GET all deals
export async function GET(req: NextRequest) {
  try {
    const deals = await prisma.deal.findMany({
      include: {
        organization: true,
        assignedTo: true,
        stage: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ deals });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch deals' }, { status: 500 });
  }
}

// CREATE a new deal
export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await req.json();
    const { title, organizationId, stageId, value, dealType, expectedCloseDate, assignedToId } = body;

    if (!title || !organizationId || !stageId) {
      return NextResponse.json({ error: 'Title, organization, and stage are required' }, { status: 400 });
    }

    const deal = await prisma.deal.create({
      data: {
        title,
        organizationId,
        stageId,
        value: parseFloat(value) || 0,
        dealType: dealType || 'HYBRID_RETAINER',
        expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
        assignedToId: assignedToId || session.id,
        status: 'OPEN',
      },
      include: {
        organization: true,
        assignedTo: true,
        stage: true,
      },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'DEAL',
        entityId: deal.id,
        action: 'CREATE',
        details: `Created new deal "${deal.title}" valued at $${deal.value} for ${deal.organization.name}`,
      },
    });

    return NextResponse.json({ success: true, deal });
  } catch (error) {
    console.error('Error creating deal:', error);
    return NextResponse.json({ error: 'Failed to create deal' }, { status: 500 });
  }
}

// UPDATE an existing deal (e.g. stage change, value, status)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await req.json();
    const { id, stageId, value, status, title } = body;

    if (!id) {
      return NextResponse.json({ error: 'Deal id is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (stageId) updateData.stageId = stageId;
    if (value !== undefined) updateData.value = parseFloat(value);
    if (status) updateData.status = status;
    if (title) updateData.title = title;

    const deal = await prisma.deal.update({
      where: { id },
      data: updateData,
      include: {
        organization: true,
        stage: true,
        assignedTo: true,
      },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'DEAL',
        entityId: deal.id,
        action: 'UPDATE',
        details: `Updated deal "${deal.title}" stage to ${deal.stage.name}`,
      },
    });

    return NextResponse.json({ success: true, deal });
  } catch (error) {
    console.error('Error updating deal:', error);
    return NextResponse.json({ error: 'Failed to update deal' }, { status: 500 });
  }
}

// DELETE a deal
export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Deal id is required' }, { status: 400 });
    }

    const deletedDeal = await prisma.deal.delete({
      where: { id },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'DEAL',
        entityId: id,
        action: 'DELETE',
        details: `Deleted deal "${deletedDeal.title}"`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error deleting deal:', error);
    return NextResponse.json({ error: 'Failed to delete deal' }, { status: 500 });
  }
}
