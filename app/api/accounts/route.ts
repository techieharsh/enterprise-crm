import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { isValidEmail } from '@/lib/validation';

// GET all accounts
export async function GET() {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const accounts = await prisma.organization.findMany({
      include: {
        contacts: true,
        accountManager: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ accounts });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch accounts' }, { status: 500 });
  }
}

// CREATE account
export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { name, domain, industry, tier, annualRevenue, phone, city, country, contactName, contactEmail } = body;

    if (!name || !String(name).trim() || String(name).trim().length < 2) {
      return NextResponse.json({ error: 'Company name is required (minimum 2 characters).' }, { status: 400 });
    }
    const parsedRevenue = annualRevenue !== undefined && annualRevenue !== '' ? Number(annualRevenue) : 0;
    if (Number.isNaN(parsedRevenue) || parsedRevenue < 0) {
      return NextResponse.json({ error: 'Annual revenue cannot be negative.' }, { status: 400 });
    }
    if ((contactName && !contactEmail) || (contactEmail && !contactName)) {
      return NextResponse.json({ error: 'Provide both primary contact name and email, or leave both blank.' }, { status: 400 });
    }
    if (contactEmail && !isValidEmail(String(contactEmail))) {
      return NextResponse.json({ error: 'Please enter a valid primary contact email address.' }, { status: 400 });
    }

    const org = await prisma.organization.create({
      data: {
        name,
        domain: domain || `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
        industry: industry || 'Technology',
        tier: tier || 'TIER_2_MIDMARKET',
        annualRevenue: parseFloat(annualRevenue) || 0,
        phone,
        city: city || 'San Francisco',
        country: country || 'United States',
        accountManagerId: session.id,
        status: 'ACTIVE',
      },
    });

    // Create primary contact if provided and auto-provision Client Portal Access
    if (contactName && contactEmail) {
      const parts = contactName.trim().split(' ');
      const firstName = parts[0] || 'Primary';
      const lastName = parts.slice(1).join(' ') || 'Contact';

      await prisma.contact.create({
        data: {
          organizationId: org.id,
          firstName,
          lastName,
          email: contactEmail,
          isPrimary: true,
          status: 'ACTIVE',
        },
      });

      // Automatically provision Client Portal User credentials for instant login
      const normalizedEmail = contactEmail.toLowerCase().trim();
      let clientUser = await prisma.user.findFirst({
        where: { email: normalizedEmail },
      });

      if (!clientUser) {
        clientUser = await prisma.user.create({
          data: {
            name: contactName.trim(),
            email: normalizedEmail,
            role: 'CLIENT_USER',
            department: 'Client Partner',
            title: 'Client Executive',
            status: 'ACTIVE',
          },
        });
      }

      await prisma.clientPortalAccess.upsert({
        where: { userId: clientUser.id },
        update: { organizationId: org.id },
        create: {
          userId: clientUser.id,
          organizationId: org.id,
          canViewInvoices: true,
          canPayInvoices: true,
          canViewProjects: true,
          canOpenTickets: true,
          canSignDocs: true,
          isPrimaryContact: true,
        },
      });
    }

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'ORGANIZATION',
        entityId: org.id,
        action: 'CREATE',
        details: `Created new client organization "${org.name}" (${org.tier})`,
      },
    });

    return NextResponse.json({ success: true, organization: org });
  } catch (error) {
    console.error('Error creating organization:', error);
    return NextResponse.json({ error: 'Failed to create organization' }, { status: 500 });
  }
}

// UPDATE account
export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const { id, name, industry, tier, annualRevenue, status, city, country } = body;

    if (!id) {
      return NextResponse.json({ error: 'Organization id is required' }, { status: 400 });
    }

    const updateData: any = {};
    if (name !== undefined) {
      if (!String(name).trim() || String(name).trim().length < 2) {
        return NextResponse.json({ error: 'Company name is required (minimum 2 characters).' }, { status: 400 });
      }
      updateData.name = String(name).trim();
    }
    if (industry) updateData.industry = industry;
    if (tier) updateData.tier = tier;
    if (annualRevenue !== undefined) {
      const parsedRev = Number(annualRevenue);
      if (Number.isNaN(parsedRev) || parsedRev < 0) {
        return NextResponse.json({ error: 'Annual revenue cannot be negative.' }, { status: 400 });
      }
      updateData.annualRevenue = parsedRev;
    }
    if (status) updateData.status = status;
    if (city !== undefined) updateData.city = city;
    if (country !== undefined) updateData.country = country;

    const org = await prisma.organization.update({
      where: { id },
      data: updateData,
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'ORGANIZATION',
        entityId: org.id,
        action: 'UPDATE',
        details: `Updated client organization "${org.name}" details`,
      },
    });

    return NextResponse.json({ success: true, organization: org });
  } catch (error) {
    console.error('Error updating organization:', error);
    return NextResponse.json({ error: 'Failed to update organization' }, { status: 500 });
  }
}

// DELETE account
export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Organization id is required' }, { status: 400 });
    }

    const org = await prisma.organization.delete({
      where: { id },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'ORGANIZATION',
        entityId: id,
        action: 'DELETE',
        details: `Deleted client organization "${org.name}"`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error deleting organization:', error);
    return NextResponse.json({ error: 'Failed to delete organization' }, { status: 500 });
  }
}
