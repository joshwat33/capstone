/**
 * Seed script — populates MongoDB with representative data for all 3 models
 * in Team 3's scope: ServiceCatalogItem, RequestFormSchema, Ticket.
 *
 * Run: npm run seed  (from the backend/ directory)
 */
import 'dotenv/config';
import mongoose, { Types } from 'mongoose';
import {
  ServiceCatalogItemModel,
  RequestFormSchemaModel,
  TicketModel,
  TicketReplyModel,
} from '../schema/models';
import { calculatePriority, generateTicketNumber } from './helpers';

// ─── Constants ───────────────────────────────────────────────────────────────

const TENANT_ID = new Types.ObjectId('000000000000000000000001');
const REQUESTER_ID = new Types.ObjectId('000000000000000000000002');

// ─── Helper ──────────────────────────────────────────────────────────────────

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI not set');

  await mongoose.connect(uri);
  console.log('[Seed] Connected to MongoDB');

  // ── 1. Clear existing seed data ──────────────────────────────────────────
  await Promise.all([
    ServiceCatalogItemModel.deleteMany({ tenantId: TENANT_ID }),
    RequestFormSchemaModel.deleteMany({ tenantId: TENANT_ID }),
    TicketModel.deleteMany({ tenantId: TENANT_ID }),
    TicketReplyModel.deleteMany({ tenantId: TENANT_ID }),
  ]);
  console.log('[Seed] Cleared existing data');

  // ── 2. RequestFormSchemas ─────────────────────────────────────────────────

  const technicalIssueForm = await RequestFormSchemaModel.create({
    tenantId: TENANT_ID,
    name: 'Technical Issue Form',
    code: 'technical-issue-v1',
    version: 1,
    status: 'PUBLISHED',
    publishedAt: daysAgo(30),
    fields: [
      {
        key: 'affected_system',
        label: 'Affected System / Application',
        type: 'TEXT',
        required: true,
        displayOrder: 1,
      },
      {
        key: 'error_message',
        label: 'Error Message (if any)',
        type: 'TEXTAREA',
        required: false,
        displayOrder: 2,
      },
      {
        key: 'urgency_reason',
        label: 'Business Impact',
        type: 'SELECT',
        required: true,
        options: ['Work blocked', 'Degraded performance', 'Minor inconvenience'],
        displayOrder: 3,
      },
      {
        key: 'screenshot',
        label: 'Screenshot / Log file',
        type: 'FILE',
        required: false,
        displayOrder: 4,
      },
    ],
  });

  const accessRequestForm = await RequestFormSchemaModel.create({
    tenantId: TENANT_ID,
    name: 'Access Request Form',
    code: 'access-request-v1',
    version: 1,
    status: 'PUBLISHED',
    publishedAt: daysAgo(20),
    fields: [
      {
        key: 'system_name',
        label: 'System / Application name',
        type: 'TEXT',
        required: true,
        displayOrder: 1,
      },
      {
        key: 'access_level',
        label: 'Access Level Required',
        type: 'SELECT',
        required: true,
        options: ['Read-only', 'Editor', 'Admin'],
        displayOrder: 2,
      },
      {
        key: 'business_justification',
        label: 'Business Justification',
        type: 'TEXTAREA',
        required: true,
        displayOrder: 3,
      },
      {
        key: 'manager_approval',
        label: 'Manager Approval Confirmed',
        type: 'CHECKBOX',
        required: true,
        displayOrder: 4,
      },
    ],
  });

  const generalEnquiryForm = await RequestFormSchemaModel.create({
    tenantId: TENANT_ID,
    name: 'General Enquiry Form',
    code: 'general-enquiry-v1',
    version: 1,
    status: 'PUBLISHED',
    publishedAt: daysAgo(10),
    fields: [
      {
        key: 'enquiry_type',
        label: 'Enquiry Type',
        type: 'SELECT',
        required: true,
        options: ['Question', 'Complaint', 'Feedback', 'Other'],
        displayOrder: 1,
      },
      {
        key: 'details',
        label: 'Details',
        type: 'TEXTAREA',
        required: true,
        displayOrder: 2,
      },
    ],
  });

  console.log('[Seed] Created 3 RequestFormSchemas');

  // ── 3. ServiceCatalogItems ────────────────────────────────────────────────

  const catalogItems = await ServiceCatalogItemModel.insertMany([
    {
      tenantId: TENANT_ID,
      name: 'Technical Issue',
      code: 'TECHNICAL_ISSUE',
      description: 'Report application, device or network problems',
      requestFormSchemaId: technicalIssueForm._id,
      displayOrder: 1,
      status: 'ACTIVE',
    },
    {
      tenantId: TENANT_ID,
      name: 'Access Request',
      code: 'ACCESS_REQUEST',
      description: 'Request access, password reset or account unlock',
      requestFormSchemaId: accessRequestForm._id,
      displayOrder: 2,
      status: 'ACTIVE',
    },
    {
      tenantId: TENANT_ID,
      name: 'Billing & Payments',
      code: 'BILLING_PAYMENTS',
      description: 'Raise invoice, payment or subscription queries',
      displayOrder: 3,
      status: 'ACTIVE',
    },
    {
      tenantId: TENANT_ID,
      name: 'Software Request',
      code: 'SOFTWARE_REQUEST',
      description: 'Request installation, licence or configuration',
      displayOrder: 4,
      status: 'ACTIVE',
    },
    {
      tenantId: TENANT_ID,
      name: 'Employee Service',
      code: 'EMPLOYEE_SERVICE',
      description: 'Onboarding, offboarding and workplace support',
      displayOrder: 5,
      status: 'ACTIVE',
    },
    {
      tenantId: TENANT_ID,
      name: 'General Enquiry',
      code: 'GENERAL_ENQUIRY',
      description: 'Ask a question not covered by another service',
      requestFormSchemaId: generalEnquiryForm._id,
      displayOrder: 6,
      status: 'ACTIVE',
    },
  ]);

  console.log(`[Seed] Created ${catalogItems.length} ServiceCatalogItems`);

  // ── 4. Tickets ────────────────────────────────────────────────────────────

  const ticketSeeds: {
    subject: string;
    description: string;
    source: 'PORTAL' | 'EMAIL' | 'AGENT';
    ticketType: 'INCIDENT' | 'SERVICE_REQUEST' | 'QUESTION' | 'COMPLAINT';
    impact: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    status: 'NEW' | 'OPEN' | 'IN_PROGRESS' | 'PENDING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
    daysAgoCreated: number;
    serviceCatalogCode: string;
  }[] = [
    {
      subject: 'Login issue on production',
      description:
        'Users are unable to log in to the production environment since the deployment at 09:00 today. Authentication service appears unresponsive.',
      source: 'PORTAL',
      ticketType: 'INCIDENT',
      impact: 'CRITICAL',
      urgency: 'CRITICAL',
      status: 'OPEN',
      daysAgoCreated: 1,
      serviceCatalogCode: 'TECHNICAL_ISSUE',
    },
    {
      subject: 'Password reset not working for user jdoe@acme.com',
      description:
        'Self-service password reset email is not arriving. User checked spam folder. Issue started after the O365 migration last week.',
      source: 'PORTAL',
      ticketType: 'INCIDENT',
      impact: 'MEDIUM',
      urgency: 'HIGH',
      status: 'IN_PROGRESS',
      daysAgoCreated: 2,
      serviceCatalogCode: 'ACCESS_REQUEST',
    },
    {
      subject: 'Invoice #INV-4021 shows incorrect amount',
      description:
        'Invoice dated 1 Jul shows $2,400 but the agreed contract price is $2,100. Please review and issue a corrected invoice.',
      source: 'EMAIL',
      ticketType: 'COMPLAINT',
      impact: 'MEDIUM',
      urgency: 'MEDIUM',
      status: 'PENDING_CUSTOMER',
      daysAgoCreated: 4,
      serviceCatalogCode: 'BILLING_PAYMENTS',
    },
    {
      subject: 'New employee laptop setup for Jane Smith starting Monday',
      description:
        'New starter Jane Smith requires a laptop with standard developer build. Start date: Mon 14 Jul. Manager: Bob Jones.',
      source: 'PORTAL',
      ticketType: 'SERVICE_REQUEST',
      impact: 'LOW',
      urgency: 'MEDIUM',
      status: 'RESOLVED',
      daysAgoCreated: 10,
      serviceCatalogCode: 'EMPLOYEE_SERVICE',
    },
    {
      subject: 'VPN access required for contractor — CTR-4421',
      description:
        'Contractor John Doe (CTR-4421) starts Monday and requires VPN access. Manager approval attached via separate email.',
      source: 'PORTAL',
      ticketType: 'SERVICE_REQUEST',
      impact: 'LOW',
      urgency: 'HIGH',
      status: 'OPEN',
      daysAgoCreated: 1,
      serviceCatalogCode: 'ACCESS_REQUEST',
    },
    {
      subject: 'Adobe Acrobat Pro licence renewal for Design Team',
      description:
        '5 licences for Adobe Acrobat Pro expire on 31 Jul. Please renew or advise on alternative.',
      source: 'PORTAL',
      ticketType: 'SERVICE_REQUEST',
      impact: 'MEDIUM',
      urgency: 'MEDIUM',
      status: 'IN_PROGRESS',
      daysAgoCreated: 6,
      serviceCatalogCode: 'SOFTWARE_REQUEST',
    },
    {
      subject: 'Email not syncing on mobile (iOS 18)',
      description:
        'After upgrading to iOS 18, the Outlook app no longer syncs emails automatically. Manual refresh works.',
      source: 'PORTAL',
      ticketType: 'INCIDENT',
      impact: 'LOW',
      urgency: 'LOW',
      status: 'RESOLVED',
      daysAgoCreated: 14,
      serviceCatalogCode: 'TECHNICAL_ISSUE',
    },
    {
      subject: 'Database connection timeout on reporting server',
      description:
        'Reports service is throwing "connection timeout" errors every ~15 minutes. Error started after last night\'s database maintenance window.',
      source: 'PORTAL',
      ticketType: 'INCIDENT',
      impact: 'HIGH',
      urgency: 'CRITICAL',
      status: 'OPEN',
      daysAgoCreated: 0,
      serviceCatalogCode: 'TECHNICAL_ISSUE',
    },
  ];

  // Create a lookup map for catalogue item IDs
  const catalogMap: Record<string, Types.ObjectId> = {};
  catalogItems.forEach((item) => {
    catalogMap[item.code] = item._id as Types.ObjectId;
  });

  for (const seed of ticketSeeds) {
    const priority = calculatePriority(seed.impact, seed.urgency);
    const createdAt = daysAgo(seed.daysAgoCreated);

    const ticket = await TicketModel.create({
      tenantId: TENANT_ID,
      ticketNumber: generateTicketNumber(),
      requesterId: REQUESTER_ID,
      source: seed.source,
      subject: seed.subject,
      description: seed.description,
      ticketType: seed.ticketType,
      impact: seed.impact,
      urgency: seed.urgency,
      priority,
      status: seed.status,
      serviceCatalogItemId: catalogMap[seed.serviceCatalogCode],
      resolutionDueAt: new Date(createdAt.getTime() + 48 * 60 * 60 * 1000),
      createdAt,
      updatedAt: createdAt,
      ...(seed.status === 'RESOLVED'
        ? { resolvedAt: new Date(createdAt.getTime() + 24 * 60 * 60 * 1000) }
        : {}),
    });

    // Add a sample reply to first 3 tickets
    if (ticketSeeds.indexOf(seed) < 3) {
      await TicketReplyModel.create({
        tenantId: TENANT_ID,
        ticketId: ticket._id,
        authorId: new Types.ObjectId('000000000000000000000003'),
        authorType: 'AGENT',
        body: 'Thank you for reporting this. We are investigating and will update you shortly.',
        isInternal: false,
        createdAt: new Date(createdAt.getTime() + 30 * 60 * 1000),
        updatedAt: new Date(createdAt.getTime() + 30 * 60 * 1000),
      });
    }
  }

  console.log(`[Seed] Created ${ticketSeeds.length} Tickets with sample replies`);

  await mongoose.disconnect();
  console.log('[Seed] Done ✓');
}

main().catch((err) => {
  console.error('[Seed] Fatal error:', err);
  process.exit(1);
});
