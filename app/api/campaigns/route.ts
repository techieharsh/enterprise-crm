import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

async function getAudienceCountForSegment(targetSegment: string): Promise<number> {
  if (targetSegment === 'ENTERPRISE_CLIENTS') {
    return prisma.organization.count({ where: { tier: 'TIER_1_ENTERPRISE' } });
  }
  if (targetSegment === 'MIDMARKET_CLIENTS') {
    return prisma.organization.count({ where: { tier: 'TIER_2_MIDMARKET' } });
  }
  if (targetSegment === 'STARTUP_CLIENTS') {
    return prisma.organization.count({ where: { tier: 'TIER_3_STARTUP' } });
  }
  return prisma.organization.count();
}

export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const campaigns = await prisma.campaign.findMany({
      include: {
        creator: { select: { id: true, name: true } },
        dripSteps: { orderBy: { stepNumber: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ campaigns });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();

    // 1. Add a Drip Sequence Step
    if (body.action === 'ADD_STEP') {
      const { campaignId, delayDays, subject, bodyTemplate } = body;
      if (!campaignId || !subject?.trim()) {
        return NextResponse.json({ error: 'Campaign ID and email subject are required' }, { status: 400 });
      }

      const existingCount = await prisma.dripStep.count({ where: { campaignId } });
      const step = await prisma.dripStep.create({
        data: {
          campaignId,
          stepNumber: existingCount + 1,
          delayDays: Math.max(0, parseInt(String(delayDays ?? 0), 10) || 0),
          subject: subject.trim(),
          bodyTemplate:
            bodyTemplate?.trim() ||
            'Hi {{contact.firstName}}, sharing our latest update with your team.',
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'CAMPAIGN',
          entityId: campaignId,
          action: 'ADD_STEP',
          details: `Added drip step #${step.stepNumber} ("${step.subject}") to campaign`,
        },
      });

      return NextResponse.json({ success: true, step });
    }

    // 2. Launch / Send Campaign Batch
    if (body.action === 'LAUNCH_BATCH') {
      const { campaignId } = body;
      if (!campaignId) {
        return NextResponse.json({ error: 'Campaign ID is required' }, { status: 400 });
      }

      const existing = await prisma.campaign.findUnique({
        where: { id: campaignId },
        include: { dripSteps: true },
      });
      if (!existing) {
        return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
      }

      const audienceCount = Math.max(
        existing.audienceCount,
        await getAudienceCountForSegment(existing.targetSegment)
      );

      const campaign = await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          status: 'ACTIVE',
          audienceCount,
          sentCount: audienceCount,
        },
        include: {
          creator: { select: { id: true, name: true } },
          dripSteps: { orderBy: { stepNumber: 'asc' } },
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'CAMPAIGN',
          entityId: campaign.id,
          action: 'LAUNCH',
          details: `Launched campaign "${campaign.name}" to ${audienceCount} accounts (${campaign.targetSegment})`,
        },
      });

      return NextResponse.json({ success: true, campaign });
    }

    // 3. Create New Campaign
    const { name, type, targetSegment, status, firstStepSubject, firstStepBody, firstStepDelay } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: 'Campaign name is required' }, { status: 400 });
    }

    const segment = targetSegment || 'ALL_CLIENTS';
    const audienceCount = await getAudienceCountForSegment(segment);
    const initialStatus = status || 'DRAFT';
    const sentCount = initialStatus === 'ACTIVE' ? audienceCount : 0;

    const campaign = await prisma.campaign.create({
      data: {
        name: name.trim(),
        type: type || 'EMAIL_SEQUENCE',
        status: initialStatus,
        targetSegment: segment,
        audienceCount,
        sentCount,
        openCount: 0,
        clickCount: 0,
        createdById: session.id,
        ...(firstStepSubject?.trim()
          ? {
              dripSteps: {
                create: {
                  stepNumber: 1,
                  delayDays: Math.max(0, parseInt(String(firstStepDelay ?? 0), 10) || 0),
                  subject: firstStepSubject.trim(),
                  bodyTemplate:
                    firstStepBody?.trim() ||
                    'Hi {{contact.firstName}}, welcome to our automated update.',
                },
              },
            }
          : {}),
      },
      include: {
        creator: { select: { id: true, name: true } },
        dripSteps: { orderBy: { stepNumber: 'asc' } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'CAMPAIGN',
        entityId: campaign.id,
        action: 'CREATE',
        details: `Created campaign "${campaign.name}" targeting ${campaign.targetSegment} (${audienceCount} accounts)`,
      },
    });

    return NextResponse.json({ success: true, campaign });
  } catch (error) {
    console.error('Error in campaigns POST:', error);
    return NextResponse.json({ error: 'Failed to process campaign request' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, status, name, targetSegment, type } = body;

    if (!id) {
      return NextResponse.json({ error: 'Campaign ID is required' }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (status) updateData.status = status;
    if (name?.trim()) updateData.name = name.trim();
    if (type) updateData.type = type;
    if (targetSegment) {
      updateData.targetSegment = targetSegment;
      updateData.audienceCount = await getAudienceCountForSegment(targetSegment);
    }

    const campaign = await prisma.campaign.update({
      where: { id },
      data: updateData,
      include: {
        creator: { select: { id: true, name: true } },
        dripSteps: { orderBy: { stepNumber: 'asc' } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'CAMPAIGN',
        entityId: campaign.id,
        action: 'UPDATE',
        details: `Updated campaign "${campaign.name}" (Status: ${campaign.status})`,
      },
    });

    return NextResponse.json({ success: true, campaign });
  } catch (error) {
    console.error('Error updating campaign:', error);
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 });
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
    const stepId = searchParams.get('stepId');

    if (stepId) {
      const deletedStep = await prisma.dripStep.delete({ where: { id: stepId } });
      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'CAMPAIGN',
          entityId: deletedStep.campaignId,
          action: 'DELETE_STEP',
          details: `Removed drip step "${deletedStep.subject}"`,
        },
      });
      return NextResponse.json({ success: true, stepId });
    }

    if (!id) {
      return NextResponse.json({ error: 'Campaign ID is required' }, { status: 400 });
    }

    const deleted = await prisma.campaign.delete({ where: { id } });
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'CAMPAIGN',
        entityId: id,
        action: 'DELETE',
        details: `Deleted campaign "${deleted.name}"`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error deleting campaign:', error);
    return NextResponse.json({ error: 'Failed to delete campaign' }, { status: 500 });
  }
}
