import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { isRouteAllowedDynamic } from '@/lib/permissions-server';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'icloud.com',
  'aol.com',
  'protonmail.com',
]);

/**
 * Converts a lead into a Client Organization, primary Contact, and Deal in the first pipeline stage.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isRouteAllowedDynamic(session.role, '/leads')) {
      return NextResponse.json({ error: 'Permission denied for Leads module' }, { status: 403 });
    }

    const leadId = params.id;
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      include: { assignedTo: { select: { id: true, name: true } } },
    });

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }

    if (lead.status === 'CONVERTED') {
      return NextResponse.json({ error: 'Lead has already been converted to a deal.' }, { status: 409 });
    }

    let body: Record<string, any> = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const orgName = (body.organizationName || lead.company).trim();
    const dealTitle = (body.dealTitle || lead.title).trim();
    if (!orgName || orgName.length < 2 || !dealTitle || dealTitle.length < 2) {
      return NextResponse.json({ error: 'Deal title and client organization name are required (minimum 2 characters).' }, { status: 400 });
    }
    const rawValue = body.value !== undefined ? Number(body.value) : Number(lead.estimatedValue || 0);
    if (Number.isNaN(rawValue) || rawValue < 0) {
      return NextResponse.json({ error: 'Deal value must be 0 or greater.' }, { status: 400 });
    }
    const dealValue = Math.max(0, rawValue);
    const dealType = body.dealType || 'HYBRID_RETAINER';
    const ownerId = body.assignedToId || lead.assignedToId || session.id;

    const firstStage = await prisma.pipelineStage.findFirst({
      orderBy: { order: 'asc' },
    });

    if (!firstStage) {
      return NextResponse.json(
        { error: 'No pipeline stages configured. Please seed pipeline stages first.' },
        { status: 500 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Find existing organization by exact/case-insensitive name or create a new one
      const existingOrgs = await tx.organization.findMany({
        where: { name: { contains: orgName } },
      });
      let organization = existingOrgs.find(
        (o) => o.name.trim().toLowerCase() === orgName.toLowerCase()
      );

      if (!organization) {
        const emailDomain = lead.email.includes('@') ? lead.email.split('@')[1].toLowerCase() : '';
        const derivedDomain =
          emailDomain && !FREE_EMAIL_DOMAINS.has(emailDomain)
            ? emailDomain
            : `${orgName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;

        organization = await tx.organization.create({
          data: {
            name: orgName,
            domain: derivedDomain,
            industry: 'Technology',
            tier: dealValue >= 1_000_000 ? 'TIER_1_ENTERPRISE' : 'TIER_2_MIDMARKET',
            accountManagerId: ownerId,
            status: 'ACTIVE',
          },
        });
      }

      // Ensure primary contact exists for the organization
      const existingContact = await tx.contact.findFirst({
        where: {
          organizationId: organization.id,
          email: lead.email.toLowerCase(),
        },
      });

      if (!existingContact) {
        const parts = lead.contactName.trim().split(/\s+/);
        const firstName = parts[0] || 'Primary';
        const lastName = parts.slice(1).join(' ') || 'Contact';

        await tx.contact.create({
          data: {
            organizationId: organization.id,
            firstName,
            lastName,
            email: lead.email.toLowerCase(),
            phone: lead.phone,
            isPrimary: true,
            status: 'ACTIVE',
          },
        });
      }

      const deal = await tx.deal.create({
        data: {
          title: dealTitle,
          organizationId: organization.id,
          stageId: firstStage.id,
          value: dealValue,
          dealType,
          assignedToId: ownerId,
          status: 'OPEN',
        },
        include: {
          organization: { select: { id: true, name: true } },
          stage: { select: { id: true, name: true } },
          assignedTo: { select: { id: true, name: true } },
        },
      });

      const updatedLead = await tx.lead.update({
        where: { id: lead.id },
        data: { status: 'CONVERTED' },
      });

      await tx.activity.create({
        data: {
          type: 'NOTE',
          subject: `Lead Converted: ${lead.title}`,
          description: `Converted from ${lead.source} lead (Contact: ${lead.contactName} <${lead.email}>).${lead.notes ? ` Notes: ${lead.notes}` : ''}`,
          outcome: 'Converted to Pipeline Deal',
          createdById: session.id,
          organizationId: organization.id,
          dealId: deal.id,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'LEAD',
          entityId: lead.id,
          action: 'CONVERT',
          details: `Converted lead "${lead.title}" (${lead.company}) into deal "${deal.title}" under ${organization.name}`,
        },
      });

      return { updatedLead, organization, deal };
    });

    return NextResponse.json({
      success: true,
      lead: result.updatedLead,
      organization: result.organization,
      deal: result.deal,
    });
  } catch (error) {
    console.error('Error converting lead:', error);
    return NextResponse.json({ error: 'Failed to convert lead to deal' }, { status: 500 });
  }
}
