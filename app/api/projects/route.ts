import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get('orgId');

    const where: any = {};
    if (orgId) where.organizationId = orgId;

    const projects = await prisma.project.findMany({
      where,
      include: {
        organization: true,
        manager: true,
        milestones: {
          include: { tasks: true },
          orderBy: { order: 'asc' },
        },
        tasks: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await req.json();
    const {
      name,
      organizationId,
      budget,
      billableType,
      managerId,
      targetEndDate,
      initialMilestones,
    } = body;

    if (!name || !organizationId) {
      return NextResponse.json({ error: 'Project name and organization are required' }, { status: 400 });
    }

    const count = await prisma.project.count();
    const code = `PRJ-${1000 + count + 1}`;

    const project = await prisma.project.create({
      data: {
        name,
        code,
        organizationId,
        budget: parseFloat(budget) || 0,
        billableType: billableType || 'FIXED_PRICE',
        managerId: managerId || session.id,
        status: 'IN_PROGRESS',
        startDate: new Date(),
        targetEndDate: targetEndDate ? new Date(targetEndDate) : new Date(Date.now() + 60 * 86400000),
        milestones: {
          create: (initialMilestones && initialMilestones.length > 0)
            ? initialMilestones.map((m: string, idx: number) => ({
                title: m,
                status: idx === 0 ? 'COMPLETED' : 'IN_PROGRESS',
                order: idx,
              }))
            : [
                { title: 'Discovery & Architecture Blueprint', status: 'COMPLETED', order: 0 },
                { title: 'Core Implementation & Custom Integrations', status: 'IN_PROGRESS', order: 1 },
                { title: 'User Acceptance Testing & Go-Live Cutover', status: 'PENDING', order: 2 },
              ],
        },
      },
      include: {
        organization: true,
        manager: true,
        milestones: true,
        tasks: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'PROJECT',
        entityId: project.id,
        action: 'CREATE',
        details: `Created new project ${project.name} (${project.code}) for ${project.organization.name} with budget ₹${project.budget}`,
      },
    });

    return NextResponse.json({ success: true, project });
  } catch (error: any) {
    console.error('Error creating project:', error);
    return NextResponse.json({ error: error?.message || 'Failed to create project' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const body = await req.json();
    const { projectId, status, milestoneId, milestoneStatus, action, title } = body;

    // Add milestone to existing project
    if (action === 'ADD_MILESTONE' && projectId && title) {
      const count = await prisma.milestone.count({ where: { projectId } });
      const milestone = await prisma.milestone.create({
        data: {
          projectId,
          title,
          status: 'PENDING',
          order: count,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'MILESTONE',
          entityId: milestone.id,
          action: 'CREATE',
          details: `Added new milestone "${title}" to project ${projectId}`,
        },
      });

      return NextResponse.json({ success: true, milestone });
    }

    // Milestone update
    if (milestoneId && milestoneStatus) {
      const milestone = await prisma.milestone.update({
        where: { id: milestoneId },
        data: {
          status: milestoneStatus,
          completedAt: milestoneStatus === 'COMPLETED' ? new Date() : null,
        },
        include: { project: true },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'MILESTONE',
          entityId: milestone.id,
          action: 'UPDATE_STATUS',
          details: `Updated milestone "${milestone.title}" to ${milestoneStatus} in project ${milestone.project.code}`,
        },
      });

      return NextResponse.json({ success: true, milestone });
    }

    // Project status update
    if (projectId && status) {
      const project = await prisma.project.update({
        where: { id: projectId },
        data: { status },
        include: {
          organization: true,
          manager: true,
          milestones: true,
          tasks: true,
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.id,
          entityType: 'PROJECT',
          entityId: project.id,
          action: 'UPDATE_STATUS',
          details: `Updated project ${project.code} status to ${status}`,
        },
      });

      return NextResponse.json({ success: true, project });
    }

    return NextResponse.json({ error: 'No update parameters provided' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating project/milestone:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update project' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'Project id required' }, { status: 400 });

    const project = await prisma.project.delete({
      where: { id },
      include: { organization: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'PROJECT',
        entityId: id,
        action: 'DELETE',
        details: `Deleted project ${project.code} (${project.name})`,
      },
    });

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to delete project' }, { status: 500 });
  }
}
