import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { isRouteAllowedDynamic } from '@/lib/permissions-server';
import { normalizeLeadSource, normalizeLeadStatus } from '@/lib/leads';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// GET all leads (with optional status, source, or search query filters)
export async function GET(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRouteAllowedDynamic(session.role, '/leads')) {
      return NextResponse.json({ error: 'Permission denied for Leads module' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status')?.trim().toUpperCase();
    const source = searchParams.get('source')?.trim().toUpperCase();
    const q = searchParams.get('q')?.trim();

    const where: Record<string, any> = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (source && source !== 'ALL') {
      where.source = source;
    }
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { company: { contains: q } },
        { contactName: { contains: q } },
        { email: { contains: q } },
      ];
    }

    const leads = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ leads });
  } catch (error) {
    console.error('Error fetching leads:', error);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

// CREATE a new lead
export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRouteAllowedDynamic(session.role, '/leads')) {
      return NextResponse.json({ error: 'Permission denied for Leads module' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      company,
      contactName,
      email,
      phone,
      source,
      status,
      estimatedValue,
      notes,
    } = body;

    if (!title?.trim() || !company?.trim() || !contactName?.trim() || !email?.trim()) {
      return NextResponse.json(
        { error: 'Title, company, contact name, and email are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid contact email address.' }, { status: 400 });
    }

    const normalizedSource = normalizeLeadSource(source);
    const normalizedStatus = normalizeLeadStatus(status);
    const numericValue = Math.max(0, Number(estimatedValue) || 0);

    const lead = await prisma.lead.create({
      data: {
        title: title.trim(),
        company: company.trim(),
        contactName: contactName.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        source: normalizedSource,
        status: normalizedStatus,
        estimatedValue: numericValue,
        notes: notes?.trim() || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'LEAD',
        entityId: lead.id,
        action: 'CREATE',
        details: `Created lead "${lead.title}" for ${lead.company} (Source: ${lead.source})`,
      },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error) {
    console.error('Error creating lead:', error);
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}

// UPDATE an existing lead (qualification status or details)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRouteAllowedDynamic(session.role, '/leads')) {
      return NextResponse.json({ error: 'Permission denied for Leads module' }, { status: 403 });
    }

    const body = await req.json();
    const {
      id,
      title,
      company,
      contactName,
      email,
      phone,
      source,
      status,
      estimatedValue,
      notes,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'Lead id is required' }, { status: 400 });
    }

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    const updateData: Record<string, any> = {};

    if (title !== undefined) {
      if (!title.trim()) {
        return NextResponse.json({ error: 'Lead title cannot be empty.' }, { status: 400 });
      }
      updateData.title = title.trim();
    }
    if (company !== undefined) {
      if (!company.trim()) {
        return NextResponse.json({ error: 'Company name cannot be empty.' }, { status: 400 });
      }
      updateData.company = company.trim();
    }
    if (contactName !== undefined) {
      if (!contactName.trim()) {
        return NextResponse.json({ error: 'Contact name cannot be empty.' }, { status: 400 });
      }
      updateData.contactName = contactName.trim();
    }
    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return NextResponse.json({ error: 'Please enter a valid contact email address.' }, { status: 400 });
      }
      updateData.email = normalizedEmail;
    }
    if (phone !== undefined) updateData.phone = phone?.trim() || null;
    if (source !== undefined) updateData.source = normalizeLeadSource(source);
    if (status !== undefined) updateData.status = normalizeLeadStatus(status);
    if (estimatedValue !== undefined) updateData.estimatedValue = Math.max(0, Number(estimatedValue) || 0);
    if (notes !== undefined) updateData.notes = notes?.trim() || null;

    const lead = await prisma.lead.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'LEAD',
        entityId: lead.id,
        action: 'UPDATE',
        details: `Updated lead "${lead.title}" (Status: ${lead.status})`,
      },
    });

    return NextResponse.json({ success: true, lead });
  } catch (error) {
    console.error('Error updating lead:', error);
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
  }
}

// DELETE a lead
export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRouteAllowedDynamic(session.role, '/leads')) {
      return NextResponse.json({ error: 'Permission denied for Leads module' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await req.json();
        id = body.id;
      } catch {
        // ignore missing body
      }
    }

    if (!id) {
      return NextResponse.json({ error: 'Lead id is required' }, { status: 400 });
    }

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    await prisma.lead.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'LEAD',
        entityId: id,
        action: 'DELETE',
        details: `Deleted lead "${existing.title}" (${existing.company})`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting lead:', error);
    return NextResponse.json({ error: 'Failed to delete lead' }, { status: 500 });
  }
}
