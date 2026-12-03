import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { executeDealWonWorkflows } from '@/lib/workflows';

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
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { title, organizationId, stageId, value, dealType, expectedCloseDate, assignedToId } = body;

    if (!title || !String(title).trim() || String(title).trim().length < 3 || !organizationId || !stageId) {
      return NextResponse.json({ error: 'Deal title (min 3 characters), client organization, and pipeline stage are required.' }, { status: 400 });
    }

    const numValue = Number(value);
    if (Number.isNaN(numValue) || numValue <= 0) {
      return NextResponse.json({ error: 'Deal value must be greater than 0.' }, { status: 400 });
    }
    const targetStage = await prisma.pipelineStage.findUnique({ where: { id: stageId } });
    const isWon = targetStage?.id === 'stage-5' || targetStage?.name.toLowerCase().includes('won');
    const isLost = targetStage?.id === 'stage-6' || targetStage?.name.toLowerCase().includes('lost');

    const deal = await prisma.deal.create({
      data: {
        title: title.trim(),
        organizationId,
        stageId,
        value: numValue,
        dealType: dealType || 'HYBRID_RETAINER',
        expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
        assignedToId: assignedToId || session.id,
        status: isWon ? 'WON' : isLost ? 'LOST' : 'OPEN',
        closedAt: isWon || isLost ? new Date() : null,
      },
      include: {
        organization: true,
        assignedTo: true,
        stage: true,
        invoices: true,
      },
    });

    // If created directly as Closed Won, generate invoice immediately
    if (isWon) {
      const invoiceCount = await prisma.invoice.count();
      const invoiceNumber = `INV-2026-${String(1000 + invoiceCount + 1).padStart(4, '0')}`;
      const taxAmount = Math.round(numValue * 0.18);
      const totalAmount = numValue + taxAmount;

      const invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          organizationId: deal.organizationId,
          dealId: deal.id,
          status: 'SENT',
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 15 * 86400000),
          subtotal: numValue,
          taxAmount,
          totalAmount,
          currency: deal.currency || 'INR',
          recurringFrequency: deal.dealType === 'HYBRID_RETAINER' ? 'MONTHLY' : 'NONE',
          notes: `Generated upon Closed Won deal: ${deal.title}`,
          items: {
            create: {
              description: `${deal.title} - Closed Won Retainer/Contract`,
              quantity: 1,
              unitPrice: numValue,
              amount: numValue,
              itemType: 'RETAINER',
            },
          },
        },
      });
      (deal as any).invoices = [invoice];

      if (FEATURES.workflows) {
        await executeDealWonWorkflows({
          dealId: deal.id,
          dealTitle: deal.title,
          dealValue: deal.value,
          dealType: deal.dealType,
          organizationId: deal.organizationId,
          organizationName: deal.organization.name,
          assignedToId: deal.assignedToId,
          actorUserId: session.id,
        });
      }
    }

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'DEAL',
        entityId: deal.id,
        action: 'CREATE',
        details: `Created new deal "${deal.title}" valued at ₹${deal.value} for ${deal.organization.name}`,
      },
    });

    return NextResponse.json({ success: true, deal });
  } catch (error) {
    console.error('Error creating deal:', error);
    return NextResponse.json({ error: 'Failed to create deal' }, { status: 500 });
  }
}

// UPDATE an existing deal (e.g. stage change, value, status, dealType, close date)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, stageId, value, status, title, dealType, expectedCloseDate } = body;

    if (!id) {
      return NextResponse.json({ error: 'Deal id is required' }, { status: 400 });
    }

    const currentDeal = await prisma.deal.findUnique({
      where: { id },
      include: { stage: true, invoices: true },
    });

    if (!currentDeal) {
      return NextResponse.json({ error: 'Deal not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (value !== undefined) {
      const parsedVal = Number(value);
      if (Number.isNaN(parsedVal) || parsedVal < 0) {
        return NextResponse.json({ error: 'Deal value cannot be negative.' }, { status: 400 });
      }
      updateData.value = parsedVal;
    }
    if (title !== undefined) {
      if (!String(title).trim() || String(title).trim().length < 3) {
        return NextResponse.json({ error: 'Deal title must be at least 3 characters.' }, { status: 400 });
      }
      updateData.title = String(title).trim();
    }
    if (dealType) updateData.dealType = dealType;
    if (expectedCloseDate !== undefined) {
      updateData.expectedCloseDate = expectedCloseDate ? new Date(expectedCloseDate) : null;
    }

    let isWon = false;
    if (stageId) {
      updateData.stageId = stageId;
      const targetStage = await prisma.pipelineStage.findUnique({ where: { id: stageId } });
      if (targetStage) {
        if (targetStage.id === 'stage-5' || targetStage.name.toLowerCase().includes('won')) {
          updateData.status = 'WON';
          updateData.closedAt = new Date();
          isWon = true;
        } else if (targetStage.id === 'stage-6' || targetStage.name.toLowerCase().includes('lost')) {
          updateData.status = 'LOST';
          updateData.closedAt = new Date();
        } else {
          updateData.status = 'OPEN';
          updateData.closedAt = null;
        }
      }
    } else if (status) {
      updateData.status = status;
      if (status === 'WON') {
        updateData.closedAt = new Date();
        isWon = true;
      }
    }

    const updatedDeal = await prisma.deal.update({
      where: { id },
      data: updateData,
      include: {
        organization: true,
        stage: true,
        assignedTo: true,
        invoices: true,
      },
    });

    // Ensure payment details and invoices are accurately updated
    if (isWon && updatedDeal.invoices.length === 0) {
      const invoiceCount = await prisma.invoice.count();
      const invoiceNumber = `INV-2026-${String(1000 + invoiceCount + 1).padStart(4, '0')}`;
      const invValue = updatedDeal.value;
      const taxAmount = Math.round(invValue * 0.18);
      const totalAmount = invValue + taxAmount;

      const newInvoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          organizationId: updatedDeal.organizationId,
          dealId: updatedDeal.id,
          status: 'SENT',
          issueDate: new Date(),
          dueDate: new Date(Date.now() + 15 * 86400000),
          subtotal: invValue,
          taxAmount,
          totalAmount,
          currency: updatedDeal.currency || 'INR',
          recurringFrequency: updatedDeal.dealType === 'HYBRID_RETAINER' ? 'MONTHLY' : 'NONE',
          notes: `Generated upon Closed Won deal: ${updatedDeal.title}`,
          items: {
            create: {
              description: `${updatedDeal.title} - Closed Won Retainer/Contract`,
              quantity: 1,
              unitPrice: invValue,
              amount: invValue,
              itemType: 'RETAINER',
            },
          },
        },
      });

      (updatedDeal as any).invoices = [newInvoice];
    }

    if (isWon && FEATURES.workflows) {
      await executeDealWonWorkflows({
        dealId: updatedDeal.id,
        dealTitle: updatedDeal.title,
        dealValue: updatedDeal.value,
        dealType: updatedDeal.dealType,
        organizationId: updatedDeal.organizationId,
        organizationName: updatedDeal.organization.name,
        assignedToId: updatedDeal.assignedToId,
        actorUserId: session.id,
      });
    } else if (value !== undefined && updatedDeal.invoices.length > 0) {
      // If deal value changed, sync active invoice payment totals
      const newSubtotal = updatedDeal.value;
      const newTax = Math.round(newSubtotal * 0.18);
      const newTotal = newSubtotal + newTax;

      for (const inv of updatedDeal.invoices) {
        if (inv.status !== 'PAID') {
          await prisma.invoice.update({
            where: { id: inv.id },
            data: {
              subtotal: newSubtotal,
              taxAmount: newTax,
              totalAmount: newTotal,
            },
          });
          await prisma.invoiceItem.updateMany({
            where: { invoiceId: inv.id },
            data: {
              unitPrice: newSubtotal,
              amount: newSubtotal,
            },
          });
        }
      }
    }

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'DEAL',
        entityId: updatedDeal.id,
        action: 'UPDATE',
        details: `Updated deal "${updatedDeal.title}" (Stage: ${updatedDeal.stage.name}, Value: ₹${updatedDeal.value}, Status: ${updatedDeal.status})`,
      },
    });

    return NextResponse.json({ success: true, deal: updatedDeal });
  } catch (error) {
    console.error('Error updating deal:', error);
    return NextResponse.json({ error: 'Failed to update deal' }, { status: 500 });
  }
}

// DELETE a deal
export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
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
