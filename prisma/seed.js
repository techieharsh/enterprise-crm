const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- SEEDING ENTERPRISE CRM DATABASE ---');

  // Clear existing data in reverse order of foreign keys
  await prisma.auditLog.deleteMany();
  await prisma.customField.deleteMany();
  await prisma.workflowRule.deleteMany();
  await prisma.dripStep.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.timeEntry.deleteMany();
  await prisma.task.deleteMany();
  await prisma.milestone.deleteMany();
  await prisma.project.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.pipelineStage.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.clientPortalAccess.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.team.deleteMany();
  await prisma.user.deleteMany();

  // 1. Pipeline Stages
  console.log('Seeding Pipeline Stages...');
  const stagesData = [
    { id: 'stage-1', name: 'Lead Qualified', order: 1, probability: 20, color: '#64748b' },
    { id: 'stage-2', name: 'Discovery & Demo', order: 2, probability: 40, color: '#3b82f6' },
    { id: 'stage-3', name: 'Proposal & Scope', order: 3, probability: 60, color: '#8b5cf6' },
    { id: 'stage-4', name: 'Contract & Negotiation', order: 4, probability: 80, color: '#f59e0b' },
    { id: 'stage-5', name: 'Closed Won', order: 5, probability: 100, color: '#10b981' },
    { id: 'stage-6', name: 'Closed Lost', order: 6, probability: 0, color: '#ef4444' },
  ];
  for (const s of stagesData) {
    await prisma.pipelineStage.create({ data: s });
  }

  // 2. Teams
  console.log('Seeding Teams...');
  const executiveTeam = await prisma.team.create({ data: { name: 'Executive Leadership', description: 'C-Suite and Strategic Operations' } });
  const enterpriseSalesTeam = await prisma.team.create({ data: { name: 'Enterprise Sales', description: 'Direct sales, outbound, and strategic deal closing' } });
  const deliveryTeam = await prisma.team.create({ data: { name: 'Client Delivery & Services', description: 'Technical implementation, engineering, and onboarding' } });
  const supportTeam = await prisma.team.create({ data: { name: 'Customer Success & Support', description: '24/7 client helpdesk, SLA management, and retention' } });
  const financeTeam = await prisma.team.create({ data: { name: 'Finance & Invoicing', description: 'Billing, subscription management, and revenue ops' } });

  // 3. 50 Internal Team Members
  console.log('Seeding 50 Team Members across 5 departments...');
  const teamRoster = [
    // Executive (3)
    { name: 'Alex Vance', email: 'alex.vance@company.com', role: 'SUPER_ADMIN', department: 'Executive', title: 'CEO & Co-Founder', teamId: executiveTeam.id },
    { name: 'Elena Rostova', email: 'elena.r@company.com', role: 'SUPER_ADMIN', department: 'Executive', title: 'Chief Operating Officer', teamId: executiveTeam.id },
    { name: 'Marcus Sterling', email: 'marcus.s@company.com', role: 'SUPER_ADMIN', department: 'Executive', title: 'Chief Revenue Officer', teamId: executiveTeam.id },

    // Sales Department (12)
    { name: 'Sarah Jenkins', email: 'sarah.j@company.com', role: 'SALES_MANAGER', department: 'Sales', title: 'VP of Sales', teamId: enterpriseSalesTeam.id },
    { name: 'David Kim', email: 'david.k@company.com', role: 'SALES_REP', department: 'Sales', title: 'Senior Enterprise AE', teamId: enterpriseSalesTeam.id },
    { name: 'Rachel Green', email: 'rachel.g@company.com', role: 'SALES_REP', department: 'Sales', title: 'Enterprise Account Executive', teamId: enterpriseSalesTeam.id },
    { name: 'Carlos Mendez', email: 'carlos.m@company.com', role: 'SALES_REP', department: 'Sales', title: 'Mid-Market AE', teamId: enterpriseSalesTeam.id },
    { name: 'Amara Okafor', email: 'amara.o@company.com', role: 'SALES_REP', department: 'Sales', title: 'Strategic Partnerships Lead', teamId: enterpriseSalesTeam.id },
    { name: 'Tom Higgins', email: 'tom.h@company.com', role: 'SALES_REP', department: 'Sales', title: 'Sales Development Rep', teamId: enterpriseSalesTeam.id },
    { name: 'Priya Sharma', email: 'priya.s@company.com', role: 'SALES_REP', department: 'Sales', title: 'Senior BDR', teamId: enterpriseSalesTeam.id },
    { name: 'Liam O\'Connor', email: 'liam.o@company.com', role: 'SALES_REP', department: 'Sales', title: 'Account Executive', teamId: enterpriseSalesTeam.id },
    { name: 'Zoe Kravitz', email: 'zoe.k@company.com', role: 'SALES_REP', department: 'Sales', title: 'SDR Outbound Specialist', teamId: enterpriseSalesTeam.id },
    { name: 'Nathan Drake', email: 'nathan.d@company.com', role: 'SALES_REP', department: 'Sales', title: 'Enterprise Solution Consultant', teamId: enterpriseSalesTeam.id },
    { name: 'Hannah Abbott', email: 'hannah.a@company.com', role: 'SALES_REP', department: 'Sales', title: 'Renewals & Expansion Lead', teamId: enterpriseSalesTeam.id },
    { name: 'Jordan Bell', email: 'jordan.b@company.com', role: 'SALES_REP', department: 'Sales', title: 'Inbound Ingestion Lead', teamId: enterpriseSalesTeam.id },

    // Client Delivery & Engineering (20)
    { name: 'Dr. Michael Chen', email: 'michael.c@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Director of Professional Services', teamId: deliveryTeam.id },
    { name: 'Jessica Taylor', email: 'jessica.t@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Lead Technical Project Manager', teamId: deliveryTeam.id },
    { name: 'Arjun Patel', email: 'arjun.p@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Senior Technical PM', teamId: deliveryTeam.id },
    { name: 'Chloe Dubois', email: 'chloe.d@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Client Implementation Lead', teamId: deliveryTeam.id },
    { name: 'Brian Miller', email: 'brian.m@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Agile Delivery Lead', teamId: deliveryTeam.id },
    { name: 'Tariq Al-Mansoor', email: 'tariq.m@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Cloud Solutions Architect', teamId: deliveryTeam.id },
    { name: 'Emily Watson', email: 'emily.w@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Integration Engineer Lead', teamId: deliveryTeam.id },
    { name: 'Lucas Scott', email: 'lucas.s@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Principal Full Stack Engineer', teamId: deliveryTeam.id },
    { name: 'Mei Ling Zhou', email: 'meiling.z@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Senior Frontend Architect', teamId: deliveryTeam.id },
    { name: 'Gabriel Santos', email: 'gabriel.s@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'DevOps & Infrastructure Lead', teamId: deliveryTeam.id },
    { name: 'Sophie Martin', email: 'sophie.m@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'UX/UI Product Designer', teamId: deliveryTeam.id },
    { name: 'Daniel Becker', email: 'daniel.b@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Backend Systems Engineer', teamId: deliveryTeam.id },
    { name: 'Aisha Al-Hassan', email: 'aisha.a@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Quality Assurance Lead', teamId: deliveryTeam.id },
    { name: 'Vikram Seth', email: 'vikram.s@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Data Pipeline Specialist', teamId: deliveryTeam.id },
    { name: 'Olivia Hansen', email: 'olivia.h@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Client Onboarding Specialist', teamId: deliveryTeam.id },
    { name: 'Felix Baumgartner', email: 'felix.b@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Security & Compliance Analyst', teamId: deliveryTeam.id },
    { name: 'Nadia Petrova', email: 'nadia.p@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Automation Architect', teamId: deliveryTeam.id },
    { name: 'Samuel Jackson', email: 'samuel.j@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Solutions Engineer', teamId: deliveryTeam.id },
    { name: 'Kavita Roy', email: 'kavita.r@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'SaaS Migration Specialist', teamId: deliveryTeam.id },
    { name: 'Oliver Twist', email: 'oliver.t@company.com', role: 'PROJECT_MANAGER', department: 'Delivery', title: 'Implementation Consultant', teamId: deliveryTeam.id },

    // Customer Success & Helpdesk (10)
    { name: 'Amanda Cooper', email: 'amanda.c@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Head of Customer Success', teamId: supportTeam.id },
    { name: 'Ryan Reynolds', email: 'ryan.r@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Tier 3 Technical Support Lead', teamId: supportTeam.id },
    { name: 'Fatima Zahra', email: 'fatima.z@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Senior CS Specialist', teamId: supportTeam.id },
    { name: 'Leo Messi', email: 'leo.m@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Helpdesk SLA Coordinator', teamId: supportTeam.id },
    { name: 'Grace Hopper', email: 'grace.h@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Customer Onboarding Manager', teamId: supportTeam.id },
    { name: 'Kevin Hart', email: 'kevin.h@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Support Specialist L2', teamId: supportTeam.id },
    { name: 'Maya Lin', email: 'maya.l@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Client Success Manager', teamId: supportTeam.id },
    { name: 'Arthur Dent', email: 'arthur.d@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Technical Helpdesk L1', teamId: supportTeam.id },
    { name: 'Yuki Tanaka', email: 'yuki.t@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'Support Specialist L1', teamId: supportTeam.id },
    { name: 'Zara Larsson', email: 'zara.l@company.com', role: 'SUPPORT_AGENT', department: 'Support', title: 'CSAT & Feedback Analyst', teamId: supportTeam.id },

    // Finance & Operations (5)
    { name: 'Robert Thorne', email: 'robert.t@company.com', role: 'FINANCE_ADMIN', department: 'Finance', title: 'VP of Finance & Operations', teamId: financeTeam.id },
    { name: 'Clara Oswald', email: 'clara.o@company.com', role: 'FINANCE_ADMIN', department: 'Finance', title: 'Billing & AR Manager', teamId: financeTeam.id },
    { name: 'Noah Centineo', email: 'noah.c@company.com', role: 'FINANCE_ADMIN', department: 'Finance', title: 'Subscription Operations Lead', teamId: financeTeam.id },
    { name: 'Bella Swan', email: 'bella.s@company.com', role: 'FINANCE_ADMIN', department: 'Finance', title: 'Financial Analyst', teamId: financeTeam.id },
    { name: 'Christian Bale', email: 'christian.b@company.com', role: 'FINANCE_ADMIN', department: 'Finance', title: 'Contracts & Revenue Accountant', teamId: financeTeam.id },
  ];

  const createdUsers = [];
  for (const u of teamRoster) {
    const user = await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        title: u.title,
        teamId: u.teamId,
        status: 'ACTIVE',
      },
    });
    createdUsers.push(user);
  }
  console.log(`Successfully created ${createdUsers.length} internal team members.`);

  // 4. Seed 105 Client Organizations (100+ clients requirement)
  console.log('Seeding 105 Client Organizations and 100+ Contacts...');
  const industries = ['SaaS / Cloud Software', 'FinTech & Payments', 'HealthTech', 'E-Commerce & Retail', 'Logistics & Supply Chain', 'EdTech & Learning', 'Cybersecurity', 'AI & Data Platforms'];
  const tiers = ['TIER_1_ENTERPRISE', 'TIER_2_MIDMARKET', 'TIER_3_STARTUP'];

  const companyPrefixes = [
    'Apex', 'Vanguard', 'Omni', 'Nova', 'Pulse', 'Hyperion', 'Vertex', 'Starlight', 'Aero', 'Nexus',
    'Zenith', 'Summit', 'Cobalt', 'Beacon', 'Horizon', 'Prism', 'Quantum', 'Catalyst', 'Solaria', 'Echelon',
    'Acuity', 'Strata', 'Kinetic', 'Lumina', 'Synergy', 'Valence', 'Aether', 'Optima', 'Crestline', 'Polaris'
  ];
  const companySuffixes = [
    'Technologies', 'Labs', 'Software', 'Networks', 'Cloud Systems', 'Analytics', 'Digital', 'Solutions',
    'Global', 'Enterprises', 'Ventures', 'Interactive', 'Robotics', 'Dynamics', 'Capital', 'Health'
  ];

  const salesReps = createdUsers.filter(u => u.role === 'SALES_REP' || u.role === 'SALES_MANAGER');
  const projectManagers = createdUsers.filter(u => u.role === 'PROJECT_MANAGER');

  const createdOrgs = [];
  let count = 0;
  for (let i = 0; i < companyPrefixes.length; i++) {
    for (let j = 0; j < 4; j++) {
      count++;
      if (count > 105) break;
      const orgName = `${companyPrefixes[i]} ${companySuffixes[(i + j) % companySuffixes.length]}`;
      const domain = `${companyPrefixes[i].toLowerCase()}${companySuffixes[(i + j) % companySuffixes.length].split(' ')[0].toLowerCase()}.com`;
      const industry = industries[(i + j) % industries.length];
      const tier = tiers[(i + j) % tiers.length];
      const rep = salesReps[(i + j) % salesReps.length];

      const org = await prisma.organization.create({
        data: {
          name: orgName,
          domain: domain,
          industry: industry,
          tier: tier,
          size: tier === 'TIER_1_ENTERPRISE' ? '500-2000' : tier === 'TIER_2_MIDMARKET' ? '50-250' : '10-40',
          annualRevenue: tier === 'TIER_1_ENTERPRISE' ? 45000000 : 8500000,
          website: `https://www.${domain}`,
          phone: `+1 (555) ${100 + i}-${2000 + j}`,
          city: ['San Francisco', 'New York', 'London', 'Austin', 'Berlin', 'Toronto', 'Singapore', 'Chicago'][(i + j) % 8],
          country: ['United States', 'United Kingdom', 'Germany', 'Canada', 'Singapore'][(i + j) % 5],
          accountManagerId: rep.id,
          status: 'ACTIVE',
        },
      });
      createdOrgs.push(org);

      // Primary Contact for this organization
      const contactFirstNames = ['David', 'Sarah', 'Jennifer', 'Marcus', 'Emily', 'Jason', 'Laura', 'James', 'Rachel', 'Daniel'];
      const contactLastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
      const firstName = contactFirstNames[(i + j) % contactFirstNames.length];
      const lastName = contactLastNames[(i * 3 + j) % contactLastNames.length];
      const contactEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`;

      const contact = await prisma.contact.create({
        data: {
          organizationId: org.id,
          firstName: firstName,
          lastName: lastName,
          email: contactEmail,
          phone: `+1 (555) 789-${1000 + count}`,
          jobTitle: ['Chief Technology Officer', 'VP of Engineering', 'Head of Product', 'VP of Operations', 'Director of IT'][(i + j) % 5],
          isPrimary: true,
          status: 'ACTIVE',
        },
      });

      // Provide direct Client Portal Access for the first 15 organizations for instant testing
      if (count <= 15) {
        const clientPortalUser = await prisma.user.create({
          data: {
            name: `${firstName} ${lastName}`,
            email: contactEmail,
            role: 'CLIENT_USER',
            department: 'Client Partner',
            title: 'Client Executive',
            status: 'ACTIVE',
          },
        });

        await prisma.clientPortalAccess.create({
          data: {
            userId: clientPortalUser.id,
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
    }
  }
  console.log(`Successfully created ${createdOrgs.length} client organizations with primary contacts.`);

  // 5. Seed Deals across Pipeline Stages
  console.log('Seeding Deals across Sales Stages...');
  const dealStages = await prisma.pipelineStage.findMany();
  for (let i = 0; i < 40; i++) {
    const org = createdOrgs[i];
    const stage = dealStages[i % dealStages.length];
    const rep = salesReps[i % salesReps.length];
    const dealType = ['HYBRID_RETAINER', 'SAAS_SUBSCRIPTION', 'SERVICE_PROJECT'][i % 3];
    const dealValue = dealType === 'SAAS_SUBSCRIPTION' ? 24000 + (i * 3000) : 75000 + (i * 8000);

    const deal = await prisma.deal.create({
      data: {
        title: `${org.name} - ${dealType.replace('_', ' ')} Agreement`,
        organizationId: org.id,
        stageId: stage.id,
        value: dealValue,
        currency: 'USD',
        status: stage.order === 5 ? 'WON' : stage.order === 6 ? 'LOST' : 'OPEN',
        dealType: dealType,
        assignedToId: rep.id,
        expectedCloseDate: new Date(Date.now() + (i * 86400000 * 2)),
      },
    });

    // 6. Seed Projects for Closed Won Deals or Active Clients
    if (stage.order >= 4 && i < 25) {
      const pm = projectManagers[i % projectManagers.length];
      const project = await prisma.project.create({
        data: {
          name: `${org.name} Core Implementation & Deployment`,
          code: `PRJ-${1000 + i}`,
          organizationId: org.id,
          dealId: deal.id,
          managerId: pm.id,
          status: i % 5 === 0 ? 'COMPLETED' : 'IN_PROGRESS',
          priority: ['MEDIUM', 'HIGH', 'CRITICAL'][i % 3],
          budget: dealValue * 0.7,
          billableType: dealType === 'HYBRID_RETAINER' ? 'MONTHLY_RETAINER' : 'FIXED_PRICE',
          startDate: new Date(Date.now() - 30 * 86400000),
          targetEndDate: new Date(Date.now() + 60 * 86400000),
        },
      });

      // Milestones & Tasks
      const m1 = await prisma.milestone.create({
        data: {
          projectId: project.id,
          title: 'Architecture & System Integration',
          status: 'COMPLETED',
          order: 1,
          amount: project.budget * 0.4,
        },
      });

      const m2 = await prisma.milestone.create({
        data: {
          projectId: project.id,
          title: 'Custom Feature Development & Migration',
          status: 'IN_PROGRESS',
          order: 2,
          amount: project.budget * 0.4,
        },
      });

      const task1 = await prisma.task.create({
        data: {
          projectId: project.id,
          milestoneId: m2.id,
          title: 'SSO & OAuth Provider Synchronization',
          assignedToId: pm.id,
          status: 'IN_PROGRESS',
          priority: 'HIGH',
          estimatedHours: 40,
          actualHours: 24,
          dueDate: new Date(Date.now() + 10 * 86400000),
        },
      });

      // Time Entry
      await prisma.timeEntry.create({
        data: {
          taskId: task1.id,
          userId: pm.id,
          hours: 8,
          billable: true,
          hourlyRate: 150,
          description: 'OAuth callback flow configuration and token refresh verification.',
        },
      });
    }

    // 7. Seed Invoices (Recurring & Milestone Invoices)
    if (i < 30) {
      const invStatus = i % 4 === 0 ? 'OVERDUE' : i % 2 === 0 ? 'PAID' : 'SENT';
      const inv = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-2026-${1000 + i}`,
          organizationId: org.id,
          status: invStatus,
          issueDate: new Date(Date.now() - 15 * 86400000),
          dueDate: new Date(Date.now() + (invStatus === 'OVERDUE' ? -5 : 15) * 86400000),
          subtotal: 12500 + (i * 1200),
          taxAmount: (12500 + (i * 1200)) * 0.1,
          totalAmount: (12500 + (i * 1200)) * 1.1,
          currency: 'USD',
          recurringFrequency: 'MONTHLY',
          notes: 'Standard 30-day payment term. Thank you for your partnership!',
        },
      });

      await prisma.invoiceItem.create({
        data: {
          invoiceId: inv.id,
          description: 'Enterprise Dedicated Support & Retainer (Monthly)',
          quantity: 1,
          unitPrice: inv.subtotal,
          amount: inv.subtotal,
          itemType: 'RETAINER',
        },
      });

      if (invStatus === 'PAID') {
        await prisma.payment.create({
          data: {
            invoiceId: inv.id,
            amount: inv.totalAmount,
            paymentMethod: 'STRIPE',
            status: 'COMPLETED',
            transactionRef: `ch_stripe_${9999 + i}`,
          },
        });
      }
    }

    // 8. Seed Helpdesk Tickets
    if (i < 20) {
      const supportAgent = createdUsers.find(u => u.role === 'SUPPORT_AGENT');
      const ticket = await prisma.ticket.create({
        data: {
          ticketNumber: `TCK-${8000 + i}`,
          organizationId: org.id,
          assignedToId: supportAgent ? supportAgent.id : null,
          subject: ['API Webhook latency inquiry', 'Client portal user invitation issue', 'Billing invoice breakdown clarification', 'Custom report export CSV request'][i % 4],
          description: 'Client requesting technical assistance regarding endpoint response times and portal configuration.',
          priority: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'][i % 4],
          status: ['OPEN', 'IN_PROGRESS', 'RESOLVED'][i % 3],
          category: ['TECHNICAL', 'BILLING', 'FEATURE_REQUEST'][i % 3],
          slaTargetMinutes: 240,
        },
      });

      await prisma.ticketMessage.create({
        data: {
          ticketId: ticket.id,
          senderId: supportAgent ? supportAgent.id : null,
          senderType: 'INTERNAL_STAFF',
          senderName: supportAgent ? supportAgent.name : 'Support Team',
          message: 'Hello, our engineering team has reviewed your query and is applying the required patch.',
          isPrivate: false,
        },
      });
    }

    // 9. Seed Contracts
    if (i < 15) {
      await prisma.contract.create({
        data: {
          title: `Master Services Agreement - ${org.name}`,
          contractNumber: `MSA-2026-${500 + i}`,
          organizationId: org.id,
          dealId: deal.id,
          status: i % 2 === 0 ? 'SIGNED' : 'SENT',
          contractType: 'MSA',
          value: dealValue,
          effectiveDate: new Date(Date.now() - 60 * 86400000),
          expiryDate: new Date(Date.now() + 305 * 86400000),
          content: 'This Master Services Agreement outlines scope of enterprise software and delivery SLA...',
          signedAt: i % 2 === 0 ? new Date() : null,
          signedByName: i % 2 === 0 ? 'Authorized Representative' : null,
        },
      });
    }
  }

  // 9b. Seed Sample Inbound & Qualified Leads
  console.log('Seeding Sample Leads...');
  const sampleLeads = [
    {
      title: 'Enterprise Data Warehouse Modernization',
      company: 'Meridian FinTech Corp',
      contactName: 'Rohan Kapoor',
      email: 'rohan.kapoor@meridianfintech.com',
      phone: '+91 98201 44120',
      source: 'REFERRAL',
      status: 'QUALIFIED',
      score: 92,
      estimatedValue: 1200000,
      assignedToId: salesReps[0]?.id || createdUsers[0].id,
      notes: 'Referred by Apex Global CTO; targeting Q1 kickoff.',
    },
    {
      title: 'Multi-Region Kubernetes Migration',
      company: 'Aether Mobility Pvt Ltd',
      contactName: 'Meera Iyer',
      email: 'meera.iyer@aethermobility.io',
      phone: '+91 98450 77812',
      source: 'INBOUND',
      status: 'CONTACTED',
      score: 82,
      estimatedValue: 650000,
      assignedToId: salesReps[1 % salesReps.length]?.id || createdUsers[0].id,
      notes: 'Discovery call completed; awaiting architecture review.',
    },
    {
      title: 'AI Customer Support Copilot Pilot',
      company: 'Velox Retail Networks',
      contactName: 'Siddharth Rao',
      email: 's.rao@veloxretail.com',
      phone: '+91 98111 30921',
      source: 'WEBSITE',
      status: 'NEW',
      score: 73,
      estimatedValue: 350000,
      assignedToId: salesReps[2 % salesReps.length]?.id || createdUsers[0].id,
      notes: 'Submitted demo request form on pricing page.',
    },
    {
      title: 'SOC2 Compliance & Security Retainer',
      company: 'ClearVault Health',
      contactName: 'Ananya Deshmukh',
      email: 'ananya@clearvaulthealth.org',
      phone: null,
      source: 'CAMPAIGN',
      status: 'NEW',
      score: 68,
      estimatedValue: 250000,
      assignedToId: salesReps[3 % salesReps.length]?.id || createdUsers[0].id,
      notes: 'Responded to Q4 Enterprise Security sequence.',
    },
    {
      title: 'Legacy ERP Integration Inquiry',
      company: 'Bharati Logistics Group',
      contactName: 'Karan Malhotra',
      email: 'karan.m@gmail.com',
      phone: null,
      source: 'OUTBOUND',
      status: 'UNQUALIFIED',
      score: 37,
      estimatedValue: 40000,
      assignedToId: salesReps[4 % salesReps.length]?.id || createdUsers[0].id,
      notes: 'Budget below minimum retainer threshold for current quarter.',
    },
  ];
  for (const lead of sampleLeads) {
    await prisma.lead.create({ data: lead });
  }

  // 10. Seed Marketing Campaigns & Workflows
  console.log('Seeding Marketing Campaigns and Automation Rules...');
  const marketingLead = createdUsers.find(u => u.department === 'Sales');
  const campaign = await prisma.campaign.create({
    data: {
      name: 'Q4 Enterprise AI & Automation Upgrade Series',
      type: 'EMAIL_SEQUENCE',
      status: 'ACTIVE',
      targetSegment: 'ENTERPRISE_CLIENTS',
      audienceCount: 105,
      sentCount: 98,
      openCount: 64,
      clickCount: 38,
      createdById: marketingLead.id,
    },
  });

  await prisma.dripStep.create({
    data: {
      campaignId: campaign.id,
      stepNumber: 1,
      delayDays: 0,
      subject: 'Introducing our New Dedicated Client Portal & Automation Workflows',
      bodyTemplate: 'Hi {{contact.firstName}}, we have upgraded your client workspace with self-serve billing, real-time ticket tracking, and API monitoring...',
    },
  });

  await prisma.workflowRule.create({
    data: {
      name: 'Auto-Provision Delivery Project on Deal Won',
      triggerEvent: 'DEAL_WON',
      actionType: 'CREATE_PROJECT',
      actionPayload: JSON.stringify({ defaultBudgetPercent: 0.7, assignToManager: true }),
      isActive: true,
    },
  });

  await prisma.workflowRule.create({
    data: {
      name: 'Notify Account Manager on High Priority Ticket',
      triggerEvent: 'TICKET_CREATED',
      conditionJson: JSON.stringify({ priority: 'CRITICAL' }),
      actionType: 'NOTIFY_SLACK',
      actionPayload: JSON.stringify({ channel: '#client-escalations' }),
      isActive: true,
    },
  });

  // 11. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      userId: createdUsers[0].id,
      entityType: 'SYSTEM',
      entityId: 'SYSTEM_BOOTSTRAP',
      action: 'INITIALIZE',
      details: 'Enterprise CRM Database successfully seeded with 50 Team Members, 105 Client Organizations, and active operational modules.',
    },
  });

  console.log('--- ENTERPRISE CRM DATABASE SEEDED SUCCESSFULLY ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
