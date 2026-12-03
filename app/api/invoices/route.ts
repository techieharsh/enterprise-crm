import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const invoices = await prisma.invoice.findMany({
      include: {
        organization: true,
        items: true,
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ invoices });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { organizationId, description, amount, recurringFrequency, dueDate } = body;

    if (!organizationId || amount === undefined || amount === null || amount === '') {
      return NextResponse.json({ error: 'Organization and subtotal amount are required.' }, { status: 400 });
    }

    const subtotal = Number(amount);
    if (Number.isNaN(subtotal) || subtotal <= 0) {
      return NextResponse.json({ error: 'Invoice subtotal amount must be greater than 0.' }, { status: 400 });
    }
    if (description !== undefined && String(description).trim().length > 0 && String(description).trim().length < 3) {
      return NextResponse.json({ error: 'Invoice description must be at least 3 characters.' }, { status: 400 });
    }

    const count = await prisma.invoice.count();
    const invoiceNumber = `INV-2026-${1100 + count}`;
    const taxAmount = subtotal * 0.1;
    const totalAmount = subtotal + taxAmount;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        organizationId,
        subtotal,
        taxAmount,
        totalAmount,
        currency: 'INR',
        status: 'SENT',
        recurringFrequency: recurringFrequency || 'MONTHLY',
        dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 86400000),
      },
      include: { organization: true },
    });

    // Create line item
    await prisma.invoiceItem.create({
      data: {
        invoiceId: invoice.id,
        description: description || 'Professional Services & Monthly Retainer',
        quantity: 1,
        unitPrice: subtotal,
        amount: subtotal,
        itemType: 'RETAINER',
      },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'INVOICE',
        entityId: invoice.id,
        action: 'CREATE',
        details: `Issued invoice ${invoice.invoiceNumber} for $${totalAmount} to ${invoice.organization.name}`,
      },
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json({ error: 'Failed to create invoice' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, status, paymentMethod } = body;

    if (!id) {
      return NextResponse.json({ error: 'Invoice id is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (status === 'PAID') updateData.paidAt = new Date();

    const invoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: { organization: true },
    });

    if (status === 'PAID') {
      await prisma.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: invoice.totalAmount,
          paymentMethod: paymentMethod || 'STRIPE',
          status: 'COMPLETED',
          transactionRef: `tx_${Date.now()}`,
        },
      });
    }

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'INVOICE',
        entityId: invoice.id,
        action: 'UPDATE_STATUS',
        details: `Updated invoice ${invoice.invoiceNumber} status to ${status}`,
      },
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error) {
    console.error('Error updating invoice:', error);
    return NextResponse.json({ error: 'Failed to update invoice' }, { status: 500 });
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
      return NextResponse.json({ error: 'Invoice id is required' }, { status: 400 });
    }

    await prisma.invoice.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete invoice' }, { status: 500 });
  }
}
