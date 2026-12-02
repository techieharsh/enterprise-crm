import { prisma } from '@/lib/prisma';

interface DealWonContext {
  dealId: string;
  dealTitle: string;
  dealValue: number;
  dealType: string;
  organizationId: string;
  organizationName: string;
  assignedToId: string | null;
  actorUserId: string;
}

/**
 * Executes all active WorkflowRule entries matching DEAL_WON.
 * Returns summary list of executed rule names and created entities.
 */
export async function executeDealWonWorkflows(ctx: DealWonContext): Promise<string[]> {
  const executed: string[] = [];

  try {
    const rules = await prisma.workflowRule.findMany({
      where: {
        triggerEvent: 'DEAL_WON',
        isActive: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    for (const rule of rules) {
      let payload: Record<string, any> = {};
      if (rule.actionPayload) {
        try {
          payload = JSON.parse(rule.actionPayload);
        } catch {
          payload = {};
        }
      }

      if (rule.actionType === 'CREATE_PROJECT') {
        const existingProject = await prisma.project.findFirst({
          where: { dealId: ctx.dealId },
        });

        if (!existingProject) {
          const budgetRatio =
            typeof payload.defaultBudgetPercent === 'number' && payload.defaultBudgetPercent > 0
              ? payload.defaultBudgetPercent
              : 0.7;
          const existingProjects = await prisma.project.findMany({
            select: { code: true },
          });
          let maxNum = 1000;
          for (const p of existingProjects) {
            const match = p.code.match(/PRJ-(\d+)/i);
            if (match) {
              const num = parseInt(match[1], 10);
              if (!isNaN(num) && num > maxNum) {
                maxNum = num;
              }
            }
          }
          const existingCodes = new Set(existingProjects.map((p) => p.code));
          let nextNum = maxNum + 1;
          while (existingCodes.has(`PRJ-${nextNum}`)) {
            nextNum++;
          }
          const code = `PRJ-${nextNum}`;

          const project = await prisma.project.create({
            data: {
              name: `${ctx.dealTitle} Delivery`,
              code,
              organizationId: ctx.organizationId,
              dealId: ctx.dealId,
              managerId: ctx.assignedToId || ctx.actorUserId,
              status: 'IN_PROGRESS',
              priority: 'HIGH',
              budget: Math.round(ctx.dealValue * budgetRatio),
              billableType: ctx.dealType === 'HYBRID_RETAINER' ? 'MONTHLY_RETAINER' : 'FIXED_PRICE',
              startDate: new Date(),
              targetEndDate: new Date(Date.now() + 60 * 86400000),
              milestones: {
                create: [
                  { title: 'Kickoff & Requirements', status: 'IN_PROGRESS', order: 1 },
                  { title: 'Core Delivery & Setup', status: 'PENDING', order: 2 },
                  { title: 'Client UAT & Go-Live', status: 'PENDING', order: 3 },
                ],
              },
            },
          });

          await prisma.auditLog.create({
            data: {
              userId: ctx.actorUserId,
              entityType: 'WORKFLOW',
              entityId: rule.id,
              action: 'AUTO_CREATE_PROJECT',
              details: `Rule "${rule.name}" auto-created project ${project.code} for ${ctx.organizationName} from won deal "${ctx.dealTitle}"`,
            },
          });

          executed.push(`${rule.name} -> ${project.code}`);
        }
      } else {
        await prisma.activity.create({
          data: {
            type: rule.actionType === 'SEND_EMAIL' ? 'EMAIL' : 'NOTE',
            subject: `[Automation] ${rule.name}`,
            description: `Automated ${rule.actionType} triggered on won deal "${ctx.dealTitle}" (${ctx.organizationName}).`,
            outcome: 'Completed Automatically',
            createdById: ctx.actorUserId,
            organizationId: ctx.organizationId,
            dealId: ctx.dealId,
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: ctx.actorUserId,
            entityType: 'WORKFLOW',
            entityId: rule.id,
            action: 'EXECUTE',
            details: `Rule "${rule.name}" executed ${rule.actionType} on won deal "${ctx.dealTitle}"`,
          },
        });

        executed.push(rule.name);
      }
    }
  } catch (err) {
    console.error('Workflow execution error:', err);
  }

  return executed;
}
