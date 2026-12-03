import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const [rules, runsCount] = await Promise.all([
      prisma.workflowRule.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.auditLog.count({ where: { entityType: 'WORKFLOW' } }),
    ]);
    return NextResponse.json({ rules, runsCount });
  } catch (error) {
    console.error('Error fetching workflows:', error);
    return NextResponse.json({ error: 'Failed to fetch workflow rules' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();

    if (body.action === 'TEST_RUN') {
      const { ruleId } = body;
      if (!ruleId) {
        return NextResponse.json({ error: 'Rule ID is required' }, { status: 400 });
      }
      const rule = await prisma.workflowRule.findUnique({ where: { id: ruleId } });
      if (!rule) {
        return NextResponse.json({ error: 'Workflow rule not found' }, { status: 404 });
      }

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'WORKFLOW',
          entityId: rule.id,
          action: 'TEST_RUN',
          details: `Simulated test run of rule "${rule.name}" (${rule.triggerEvent} -> ${rule.actionType})`,
        },
      });

      return NextResponse.json({
        success: true,
        message: `Test run completed for "${rule.name}" and logged to Audit Trail.`,
      });
    }

    const { name, triggerEvent, actionType, actionPayload, isActive } = body;
    if (!name?.trim() || !triggerEvent || !actionType) {
      return NextResponse.json(
        { error: 'Rule name, trigger event, and action type are required' },
        { status: 400 }
      );
    }

    const rule = await prisma.workflowRule.create({
      data: {
        name: name.trim(),
        triggerEvent,
        actionType,
        actionPayload: actionPayload ? JSON.stringify(actionPayload) : null,
        isActive: isActive !== false,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'WORKFLOW',
        entityId: rule.id,
        action: 'CREATE',
        details: `Created automation rule "${rule.name}" (${rule.triggerEvent} -> ${rule.actionType})`,
      },
    });

    return NextResponse.json({ success: true, rule });
  } catch (error) {
    console.error('Error in workflows POST:', error);
    return NextResponse.json({ error: 'Failed to save workflow rule' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, isActive, name, triggerEvent, actionType, actionPayload } = body;

    if (!id) {
      return NextResponse.json({ error: 'Rule ID is required' }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (name?.trim()) updateData.name = name.trim();
    if (triggerEvent) updateData.triggerEvent = triggerEvent;
    if (actionType) updateData.actionType = actionType;
    if (actionPayload !== undefined) {
      updateData.actionPayload = actionPayload ? JSON.stringify(actionPayload) : null;
    }

    const rule = await prisma.workflowRule.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'WORKFLOW',
        entityId: rule.id,
        action: 'UPDATE',
        details: `Updated automation rule "${rule.name}" (Active: ${rule.isActive})`,
      },
    });

    return NextResponse.json({ success: true, rule });
  } catch (error) {
    console.error('Error updating workflow:', error);
    return NextResponse.json({ error: 'Failed to update workflow rule' }, { status: 500 });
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
      return NextResponse.json({ error: 'Rule ID is required' }, { status: 400 });
    }

    const deleted = await prisma.workflowRule.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'WORKFLOW',
        entityId: id,
        action: 'DELETE',
        details: `Deleted automation rule "${deleted.name}"`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error deleting workflow:', error);
    return NextResponse.json({ error: 'Failed to delete workflow rule' }, { status: 500 });
  }
}
