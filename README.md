# Enterprise CRM Platform

> Enterprise-grade CRM software built with **Next.js 14+ (App Router)**, **TypeScript**, **Prisma ORM**, and **Tailwind CSS**. Designed specifically for organizations with **50 internal team members** managing **100+ active client accounts** across hybrid B2B professional services and SaaS subscription models.

---

## 🌟 Key System Capabilities

### 1. Dual-Sided Operational Architecture
- **Internal Staff Command Center**: Full access for 50 team members across Executive, Sales, Delivery, Support, and Finance departments.
- **Dedicated Client Portal (`/portal`)**: Secure self-service portal for 100+ clients to inspect project milestones, pay invoices, submit helpdesk tickets, and sign contracts.

### 2. Complete 12-Module Suite
1. **Executive BI Dashboard (`/`)**: Real-time KPIs, revenue pipeline velocity, project capacity, SLA health, and billing totals.
2. **Visual Sales Pipeline (`/deals`)**: Interactive Kanban board tracking deals from Qualified to Closed Won/Lost with probability weighting.
3. **Client Accounts Directory (`/accounts`)**: 360° profile view for all 105 client organizations with tier categorization (Enterprise, Mid-Market, Startup).
4. **Lead Ingestion & Qualification (`/leads`)**: Automated scoring (1-100), source attribution, and rep routing.
5. **Omnichannel Communication Log (`/activities`)**: 2-way email sync, VoIP call notes, and WhatsApp interaction history.
6. **Delivery & Retainer Projects (`/projects`)**: Client projects, milestone gantt/kanban tracking, and task completion metrics.
7. **Time & Billable Utilization (`/timesheets`)**: Billable vs. non-billable hour tracking across all 50 staff members with billable value calculation.
8. **Helpdesk & SLA Ticketing (`/tickets`)**: Multi-channel tickets with automated SLA breach detection and threaded message updates.
9. **Contracts & Digital Signatures (`/contracts`)**: MSA, SOW, and NDA lifecycle management with e-signatures.
10. **Invoicing & Cash Collection (`/invoices`)**: Recurring retainer billing, milestone invoicing, and Stripe payment reconciliation.
11. **Marketing Campaigns (`/campaigns`)**: Automated email drip nurture sequences with open rate and CTR analytics.
12. **Workflow Automation Rules (`/workflows`)**: Event-driven automation engine (e.g., auto-provisioning delivery projects upon deal closure).
13. **50 Team Members Roster & RBAC (`/team`)**: Departmental hierarchy and granular role-based access control.
14. **Security & Audit Trail (`/audit`)**: Immutable log of record updates, financial transactions, and user logins.

---

## 🚀 Quick Start Guide

### 1. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the staff CRM, or [http://localhost:3000/portal](http://localhost:3000/portal) to view the dedicated Client Portal.

### 2. Database Management
- Seed Database with 50 Staff & 105 Clients:
  ```bash
  npm run db:seed
  ```
- Push Schema Changes:
  ```bash
  npm run db:push
  ```
- Inspect Database via Prisma Studio GUI:
  ```bash
  npx prisma studio
  ```

---

## 🗄️ Database Schemas (Local & Production)
- **Local Development**: `prisma/schema.prisma` uses SQLite (`dev.db`) for instant zero-dependency execution.
- **Production Deployment**: `prisma/schema.postgresql.prisma` provides the identical enterprise schema optimized for PostgreSQL with connection pooling, indexes, and ACID transactions. Set `DATABASE_URL` in `.env` and deploy seamlessly to AWS RDS, Supabase, Neon, or Railway.

---

## 👥 Role-Based Access Control (RBAC)

| Role | Primary Functions | Sample Seeded User |
| :--- | :--- | :--- |
| **SUPER_ADMIN** | Full system control, financial records, audit logs | Alex Vance (CEO) |
| **SALES_MANAGER** | Pipeline forecasting, deal approvals, team quotas | Sarah Jenkins (VP Sales) |
| **SALES_REP** | Opportunity tracking, lead outreach, client accounts | David Kim (Senior AE) |
| **PROJECT_MANAGER** | Delivery milestones, task assignment, time approvals | Dr. Michael Chen (Delivery Lead) |
| **SUPPORT_AGENT** | Ticket intake, SLA compliance, client resolutions | Amanda Cooper (Head of CS) |
| **FINANCE_ADMIN** | Invoicing, subscription retainers, Stripe reconciliation | Robert Thorne (VP Finance) |
| **CLIENT_USER** | Self-serve portal, invoice payment, ticket submission | Apex Technologies Contacts |
