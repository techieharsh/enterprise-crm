import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { isValidEmail, isValidPhone } from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const employees = await prisma.user.findMany({
      where: { role: { not: 'CLIENT_USER' } },
      include: {
        team: { select: { name: true } },
        _count: {
          select: {
            assignedDeals: true,
            managedProjects: true,
            assignedTickets: true,
          },
        },
      },
      orderBy: [{ department: 'asc' }, { name: 'asc' }],
    });

    return NextResponse.json({ employees });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch team members' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized: Only Super Administrators can onboard new employees.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, email, role, department, title, phone } = body;

    if (!name || !String(name).trim() || String(name).trim().length < 2 || !email || !String(email).trim()) {
      return NextResponse.json({ error: 'Employee name (min 2 characters) and work email are required.' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid work email address.' }, { status: 400 });
    }
    if (phone && !isValidPhone(String(phone))) {
      return NextResponse.json({ error: 'Please enter a valid phone number (7-15 digits).' }, { status: 400 });
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: `An employee or user with email ${normalizedEmail} already exists.` },
        { status: 409 }
      );
    }

    const employee = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        role: role || 'SALES_REP',
        department: department || 'Sales & Commercial',
        title: title ? title.trim() : null,
        phone: phone ? phone.trim() : null,
        status: 'ACTIVE',
      },
      include: {
        team: { select: { name: true } },
        _count: {
          select: {
            assignedDeals: true,
            managedProjects: true,
            assignedTickets: true,
          },
        },
      },
    });

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'EMPLOYEE',
        entityId: employee.id,
        action: 'CREATE',
        details: `Onboarded new employee ${employee.name} (${employee.email}) as ${employee.role} in ${employee.department || 'General'}`,
      },
    });

    return NextResponse.json({ success: true, employee });
  } catch (error: any) {
    console.error('Error creating employee:', error);
    return NextResponse.json({ error: error?.message || 'Failed to onboard employee' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized: Only Super Administrators can offboard employees.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Employee id is required.' }, { status: 400 });
    }

    if (id === session.id) {
      return NextResponse.json({ error: 'You cannot offboard your own administrator account.' }, { status: 400 });
    }

    const user = await prisma.user.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'EMPLOYEE',
        entityId: id,
        action: 'DELETE',
        details: `Offboarded employee ${user.name} (${user.email})`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    console.error('Error offboarding employee:', error);
    return NextResponse.json({ error: error?.message || 'Failed to offboard employee' }, { status: 500 });
  }
}
