// Team 3 — Tickets, Service Catalogue and Request Forms
// Core ticket model — original design document (kept for reference).
// The production-ready models with TypeScript interfaces live in models.ts.

import { Schema, model } from 'mongoose';
import { baseFields, baseSchemaOptions } from './base';

const ticketSchema = new Schema(
  {
    ...baseFields,

    ticketNumber: {
      type: String,
      required: true,
    },

    requesterId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      index: true,
    },

    contactId: {
      type: Schema.Types.ObjectId,
      ref: "Contact",
    },

    serviceCatalogItemId: {
      type: Schema.Types.ObjectId,
      ref: "ServiceCatalogItem",
    },

    assetId: {
      type: Schema.Types.ObjectId,
      ref: "Asset",
    },

    source: {
      type: String,
      enum: ["PORTAL", "EMAIL", "PHONE", "CHAT", "API", "AGENT"],
      required: true,
    },

    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    description: {
      type: String,
      required: true,
    },

    ticketType: {
      type: String,
      enum: ["INCIDENT", "SERVICE_REQUEST", "QUESTION", "COMPLAINT"],
      default: "INCIDENT",
    },

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "ReferenceData",
    },

    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: "ReferenceData",
    },

    status: {
      type: String,
      enum: [
        "NEW",
        "OPEN",
        "IN_PROGRESS",
        "PENDING_CUSTOMER",
        "PENDING_VENDOR",
        "ESCALATED",
        "RESOLVED",
        "CLOSED",
        "CANCELLED",
        "MERGED",
      ],
      default: "NEW",
      index: true,
    },

    impact: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
    },

    urgency: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
    },

    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      default: "MEDIUM",
      index: true,
    },

    assignedTeamId: {
      type: Schema.Types.ObjectId,
      ref: "SupportTeam",
      index: true,
    },

    assignedAgentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    workflowDefinitionId: {
      type: Schema.Types.ObjectId,
      ref: "WorkflowDefinition",
    },

    workflowVersion: Number,

    slaPolicyId: {
      type: Schema.Types.ObjectId,
      ref: "SlaPolicy",
    },

    firstResponseDueAt: {
      type: Date,
      index: true,
    },

    resolutionDueAt: {
      type: Date,
      index: true,
    },

    firstRespondedAt: Date,
    resolvedAt: Date,
    closedAt: Date,

    parentTicketId: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
    },

    mergedIntoTicketId: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
    },

    tags: [String],

    submittedFields: {
      type: Map,
      of: Schema.Types.Mixed,
    },

    customFields: {
      type: Map,
      of: Schema.Types.Mixed,
    },

    lastCustomerReplyAt: Date,
    lastAgentReplyAt: Date,

    unreadByAgent: {
      type: Boolean,
      default: false,
    },

    unreadByCustomer: {
      type: Boolean,
      default: false,
    },
  },
  baseSchemaOptions,
);

ticketSchema.index(
  {
    tenantId: 1,
    ticketNumber: 1,
  },
  {
    unique: true,
  },
);

ticketSchema.index({
  tenantId: 1,
  status: 1,
  updatedAt: -1,
});

ticketSchema.index({
  tenantId: 1,
  assignedAgentId: 1,
  status: 1,
});

ticketSchema.index({
  tenantId: 1,
  assignedTeamId: 1,
  status: 1,
});

ticketSchema.index({
  tenantId: 1,
  resolutionDueAt: 1,
  status: 1,
});

ticketSchema.index({
  tenantId: 1,
  subject: "text",
  description: "text",
});

export const TicketModel = model("Ticket", ticketSchema);
// Service catalogue model
const serviceCatalogItemSchema = new Schema(
  {
    ...baseFields,

    name: {
      type: String,
      required: true,
    },

    code: {
      type: String,
      required: true,
    },

    description: String,

    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "ReferenceData",
    },

    requestFormSchemaId: {
      type: Schema.Types.ObjectId,
      ref: "RequestFormSchema",
    },

    defaultWorkflowId: {
      type: Schema.Types.ObjectId,
      ref: "WorkflowDefinition",
    },

    defaultSlaPolicyId: {
      type: Schema.Types.ObjectId,
      ref: "SlaPolicy",
    },

    defaultTeamId: {
      type: Schema.Types.ObjectId,
      ref: "SupportTeam",
    },

    eligibilityRules: {
      type: Schema.Types.Mixed,
    },

    displayOrder: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "INACTIVE"],
      default: "DRAFT",
    },
  },
  baseSchemaOptions,
);

export const ServiceCatalogItemModel = model(
  "ServiceCatalogItem",
  serviceCatalogItemSchema,
);
// Dynamic request-form model
const requestFormSchema = new Schema(
  {
    ...baseFields,

    name: {
      type: String,
      required: true,
    },

    code: {
      type: String,
      required: true,
    },

    version: {
      type: Number,
      required: true,
      default: 1,
    },

    fields: [
      {
        key: String,
        label: String,

        type: {
          type: String,
          enum: [
            "TEXT",
            "TEXTAREA",
            "NUMBER",
            "DATE",
            "DATETIME",
            "SELECT",
            "MULTISELECT",
            "CHECKBOX",
            "FILE",
            "CUSTOMER",
            "ASSET",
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
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },

    publishedAt: Date,
  },
  baseSchemaOptions,
);

export const RequestFormSchemaModel = model(
  "RequestFormSchema",
  requestFormSchema,
);