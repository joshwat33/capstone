import path from 'path';
import fs from 'fs';
import { Types } from 'mongoose';
import multer from 'multer';
import {
  TicketModel,
  AttachmentModel,
  RequestFormSchemaModel,
  ITicket,
} from '../schema/models';
import { calculatePriority, generateTicketNumber } from '../utils/helpers';

// ─── Multer upload config ─────────────────────────────────────────────────────

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'application/pdf',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
}).array('files', 10);

// ─── Service ─────────────────────────────────────────────────────────────────

export interface CreateTicketDto {
  requesterId: string;
  organizationId?: string;
  serviceCatalogItemId?: string;
  assetId?: string;
  source?: ITicket['source'];
  subject: string;
  description: string;
  ticketType?: ITicket['ticketType'];
  categoryId?: string;
  subcategoryId?: string;
  impact?: ITicket['impact'];
  urgency?: ITicket['urgency'];
  tags?: string[];
  submittedFields?: Record<string, unknown>;
  customFields?: Record<string, unknown>;
}

export interface TicketListQuery {
  status?: string;
  priority?: string;
  assignedAgentId?: string;
  assignedTeamId?: string;
  page?: number;
  limit?: number;
}

export class TicketService {
  // ── POST /tickets ────────────────────────────────────────────────────────

  async createTicket(
    tenantId: Types.ObjectId,
    requesterId: Types.ObjectId,
    dto: CreateTicketDto,
  ) {
    const impact = dto.impact ?? 'MEDIUM';
    const urgency = dto.urgency ?? 'MEDIUM';
    const priority = calculatePriority(impact, urgency);
    const ticketNumber = generateTicketNumber();

    const ticket = await TicketModel.create({
      tenantId,
      ticketNumber,
      requesterId,
      organizationId: dto.organizationId ? new Types.ObjectId(dto.organizationId) : undefined,
      serviceCatalogItemId: dto.serviceCatalogItemId
        ? new Types.ObjectId(dto.serviceCatalogItemId)
        : undefined,
      assetId: dto.assetId ? new Types.ObjectId(dto.assetId) : undefined,
      source: dto.source ?? 'PORTAL',
      subject: dto.subject,
      description: dto.description,
      ticketType: dto.ticketType ?? 'INCIDENT',
      categoryId: dto.categoryId ? new Types.ObjectId(dto.categoryId) : undefined,
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      impact,
      urgency,
      priority,
      tags: dto.tags ?? [],
      submittedFields: dto.submittedFields,
      customFields: dto.customFields,
    });

    return ticket;
  }

  // ── POST /attachments ────────────────────────────────────────────────────

  async createAttachment(
    tenantId: Types.ObjectId,
    uploadedBy: Types.ObjectId,
    ticketId: string,
    file: Express.Multer.File,
  ) {
    const attachment = await AttachmentModel.create({
      tenantId,
      ticketId: new Types.ObjectId(ticketId),
      uploadedBy,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storageUrl: `/uploads/${file.filename}`,
    });
    return attachment;
  }

  // ── GET /form-schema ─────────────────────────────────────────────────────
  // Returns the published form schema for a given service catalogue item
  // so the UI can render dynamic fields.

  async getFormSchema(
    tenantId: Types.ObjectId,
    serviceCatalogItemId: string,
  ) {
    // Lazy-import to avoid circular dependency
    const { ServiceCatalogItemModel } = await import('../schema/models');

    const item = await ServiceCatalogItemModel.findOne({
      _id: new Types.ObjectId(serviceCatalogItemId),
      tenantId,
      isDeleted: false,
      status: 'ACTIVE',
    });

    if (!item) {
      const err = new Error('Service catalogue item not found') as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }

    if (!item.requestFormSchemaId) {
      return null;
    }

    const schema = await RequestFormSchemaModel.findOne({
      _id: item.requestFormSchemaId,
      tenantId,
      isDeleted: false,
      status: 'PUBLISHED',
    });

    return schema;
  }
}
