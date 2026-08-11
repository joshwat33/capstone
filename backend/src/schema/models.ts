import { Schema, model, Document, Types } from 'mongoose';
import { baseFields, baseSchemaOptions } from './base';

// ─────────────────────────────────────────────────────────────────────────────
// Ticket
// ─────────────────────────────────────────────────────────────────────────────

export interface ITicket extends Document {
  tenantId: Types.ObjectId;
  ticketNumber: string;
  requesterId: Types.ObjectId;
  organizationId?: Types.ObjectId;
  contactId?: Types.ObjectId;
  serviceCatalogItemId?: Types.ObjectId;
  assetId?: Types.ObjectId;
  source: 'PORTAL' | 'EMAIL' | 'PHONE' | 'CHAT' | 'API' | 'AGENT';
  subject: string;
  description: string;
  ticketType: 'INCIDENT' | 'SERVICE_REQUEST' | 'QUESTION' | 'COMPLAINT';
  categoryId?: Types.ObjectId;
  subcategoryId?: Types.ObjectId;
  status:
    | 'NEW'
    | 'OPEN'
    | 'IN_PROGRESS'
    | 'PENDING_CUSTOMER'
    | 'PENDING_VENDOR'
    | 'ESCALATED'
    | 'RESOLVED'
    | 'CLOSED'
    | 'CANCELLED'
    | 'MERGED';
  impact: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  assignedTeamId?: Types.ObjectId;
  assignedAgentId?: Types.ObjectId;
  workflowDefinitionId?: Types.ObjectId;
  workflowVersion?: number;
  slaPolicyId?: Types.ObjectId;
  firstResponseDueAt?: Date;
  resolutionDueAt?: Date;
  firstRespondedAt?: Date;
  resolvedAt?: Date;
  closedAt?: Date;
  parentTicketId?: Types.ObjectId;
  mergedIntoTicketId?: Types.ObjectId;
  tags: string[];
  submittedFields?: Map<string, unknown>;
  customFields?: Map<string, unknown>;
  lastCustomerReplyAt?: Date;
  lastAgentReplyAt?: Date;
  unreadByAgent: boolean;
  unreadByCustomer: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>(
  {
    ...baseFields,

    ticketNumber: { type: String, required: true },

    requesterId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', index: true },
    contactId: { type: Schema.Types.ObjectId, ref: 'Contact' },
    serviceCatalogItemId: { type: Schema.Types.ObjectId, ref: 'ServiceCatalogItem' },
    assetId: { type: Schema.Types.ObjectId, ref: 'Asset' },

    source: {
      type: String,
      enum: ['PORTAL', 'EMAIL', 'PHONE', 'CHAT', 'API', 'AGENT'],
      required: true,
    },

    subject: { type: String, required: true, trim: true, maxlength: 250 },
    description: { type: String, required: true },

    ticketType: {
      type: String,
      enum: ['INCIDENT', 'SERVICE_REQUEST', 'QUESTION', 'COMPLAINT'],
      default: 'INCIDENT',
    },

    categoryId: { type: Schema.Types.ObjectId, ref: 'ReferenceData' },
    subcategoryId: { type: Schema.Types.ObjectId, ref: 'ReferenceData' },

    status: {
      type: String,
      enum: [
        'NEW', 'OPEN', 'IN_PROGRESS', 'PENDING_CUSTOMER', 'PENDING_VENDOR',
        'ESCALATED', 'RESOLVED', 'CLOSED', 'CANCELLED', 'MERGED',
      ],
      default: 'NEW',
      index: true,
    },

    impact: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    urgency: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
      index: true,
    },

    assignedTeamId: { type: Schema.Types.ObjectId, ref: 'SupportTeam', index: true },
    assignedAgentId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    workflowDefinitionId: { type: Schema.Types.ObjectId, ref: 'WorkflowDefinition' },
    workflowVersion: Number,
    slaPolicyId: { type: Schema.Types.ObjectId, ref: 'SlaPolicy' },

    firstResponseDueAt: { type: Date, index: true },
    resolutionDueAt: { type: Date, index: true },
    firstRespondedAt: Date,
    resolvedAt: Date,
    closedAt: Date,

    parentTicketId: { type: Schema.Types.ObjectId, ref: 'Ticket' },
    mergedIntoTicketId: { type: Schema.Types.ObjectId, ref: 'Ticket' },

    tags: [String],
    submittedFields: { type: Map, of: Schema.Types.Mixed },
    customFields: { type: Map, of: Schema.Types.Mixed },

    lastCustomerReplyAt: Date,
    lastAgentReplyAt: Date,
    unreadByAgent: { type: Boolean, default: false },
    unreadByCustomer: { type: Boolean, default: false },
  },
  baseSchemaOptions,
);

ticketSchema.index({ tenantId: 1, ticketNumber: 1 }, { unique: true });
ticketSchema.index({ tenantId: 1, status: 1, updatedAt: -1 });
ticketSchema.index({ tenantId: 1, assignedAgentId: 1, status: 1 });
ticketSchema.index({ tenantId: 1, assignedTeamId: 1, status: 1 });
ticketSchema.index({ tenantId: 1, resolutionDueAt: 1, status: 1 });
ticketSchema.index({ tenantId: 1, subject: 'text', description: 'text' });

export const TicketModel = model<ITicket>('Ticket', ticketSchema);

// ─────────────────────────────────────────────────────────────────────────────
// TicketReply  (public conversation messages on a ticket)
// ─────────────────────────────────────────────────────────────────────────────

export interface ITicketReply extends Document {
  tenantId: Types.ObjectId;
  ticketId: Types.ObjectId;
  authorId: Types.ObjectId;
  authorType: 'CUSTOMER' | 'AGENT' | 'SYSTEM';
  body: string;
  isInternal: boolean;
  attachmentIds: Types.ObjectId[];
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ticketReplySchema = new Schema<ITicketReply>(
  {
    ...baseFields,
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, required: true },
    authorType: {
      type: String,
      enum: ['CUSTOMER', 'AGENT', 'SYSTEM'],
      required: true,
    },
    body: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
    attachmentIds: [{ type: Schema.Types.ObjectId, ref: 'Attachment' }],
  },
  baseSchemaOptions,
);

ticketReplySchema.index({ tenantId: 1, ticketId: 1, createdAt: 1 });

export const TicketReplyModel = model<ITicketReply>('TicketReply', ticketReplySchema);

// ─────────────────────────────────────────────────────────────────────────────
// Attachment
// ─────────────────────────────────────────────────────────────────────────────

export interface IAttachment extends Document {
  tenantId: Types.ObjectId;
  ticketId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageUrl: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    ...baseFields,
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storageUrl: { type: String, required: true },
  },
  baseSchemaOptions,
);

export const AttachmentModel = model<IAttachment>('Attachment', attachmentSchema);

// ─────────────────────────────────────────────────────────────────────────────
// ServiceCatalogItem
// ─────────────────────────────────────────────────────────────────────────────

export interface IServiceCatalogItem extends Document {
  tenantId: Types.ObjectId;
  name: string;
  code: string;
  description?: string;
  categoryId?: Types.ObjectId;
  requestFormSchemaId?: Types.ObjectId;
  defaultWorkflowId?: Types.ObjectId;
  defaultSlaPolicyId?: Types.ObjectId;
  defaultTeamId?: Types.ObjectId;
  eligibilityRules?: unknown;
  displayOrder: number;
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceCatalogItemSchema = new Schema<IServiceCatalogItem>(
  {
    ...baseFields,
    name: { type: String, required: true },
    code: { type: String, required: true },
    description: String,
    categoryId: { type: Schema.Types.ObjectId, ref: 'ReferenceData' },
    requestFormSchemaId: { type: Schema.Types.ObjectId, ref: 'RequestFormSchema' },
    defaultWorkflowId: { type: Schema.Types.ObjectId, ref: 'WorkflowDefinition' },
    defaultSlaPolicyId: { type: Schema.Types.ObjectId, ref: 'SlaPolicy' },
    defaultTeamId: { type: Schema.Types.ObjectId, ref: 'SupportTeam' },
    eligibilityRules: { type: Schema.Types.Mixed },
    displayOrder: { type: Number, default: 0 },
    status: { type: String, enum: ['DRAFT', 'ACTIVE', 'INACTIVE'], default: 'DRAFT' },
  },
  baseSchemaOptions,
);

serviceCatalogItemSchema.index({ tenantId: 1, code: 1 }, { unique: true });

export const ServiceCatalogItemModel = model<IServiceCatalogItem>(
  'ServiceCatalogItem',
  serviceCatalogItemSchema,
);

// ─────────────────────────────────────────────────────────────────────────────
// RequestFormSchema  (dynamic form builder)
// ─────────────────────────────────────────────────────────────────────────────

export type FieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'DATE'
  | 'DATETIME'
  | 'SELECT'
  | 'MULTISELECT'
  | 'CHECKBOX'
  | 'FILE'
  | 'CUSTOMER'
  | 'ASSET';

export interface IFormField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  defaultValue?: unknown;
  options?: unknown[];
  validation?: unknown;
  visibilityCondition?: unknown;
  displayOrder?: number;
}

export interface IRequestFormSchema extends Document {
  tenantId: Types.ObjectId;
  name: string;
  code: string;
  version: number;
  fields: IFormField[];
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt?: Date;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const requestFormSchemaSchema = new Schema<IRequestFormSchema>(
  {
    ...baseFields,
    name: { type: String, required: true },
    code: { type: String, required: true },
    version: { type: Number, required: true, default: 1 },

    fields: [
      {
        key: String,
        label: String,
        type: {
          type: String,
          enum: [
            'TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'DATETIME',
            'SELECT', 'MULTISELECT', 'CHECKBOX', 'FILE', 'CUSTOMER', 'ASSET',
          ],
        },
        required: Boolean,
        defaultValue: Schema.Types.Mixed,
        options: [Schema.Types.Mixed],
        validation: Schema.Types.Mixed,
        visibilityCondition: Schema.Types.Mixed,
        displayOrder: Number,
      },
    ],

    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT',
    },
    publishedAt: Date,
  },
  baseSchemaOptions,
);

requestFormSchemaSchema.index({ tenantId: 1, code: 1, version: 1 }, { unique: true });

export const RequestFormSchemaModel = model<IRequestFormSchema>(
  'RequestFormSchema',
  requestFormSchemaSchema,
);
