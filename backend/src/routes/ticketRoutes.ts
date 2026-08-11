import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { getTenantId, getUserId } from '../middleware/requestContext';
import {
  TicketService,
  uploadMiddleware,
  CreateTicketDto,
} from '../service/ticketService';

const router = Router();
const ticketService = new TicketService();

// ── POST /tickets ─────────────────────────────────────────────────────────────
//
// Body (JSON):
// {
//   requesterId: string,      // required — customer's MongoDB ObjectId
//   subject: string,          // required
//   description: string,      // required
//   source?: string,          // default "PORTAL"
//   ticketType?: string,      // default "INCIDENT"
//   impact?: string,          // default "MEDIUM"
//   urgency?: string,         // default "MEDIUM"
//   serviceCatalogItemId?: string,
//   organizationId?: string,
//   assetId?: string,
//   categoryId?: string,
//   subcategoryId?: string,
//   tags?: string[],
//   submittedFields?: object,
//   customFields?: object
// }

router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);
    const dto: CreateTicketDto = req.body;

    if (!dto.subject || !dto.description) {
      res.status(400).json({ success: false, error: 'subject and description are required' });
      return;
    }

    const ticket = await ticketService.createTicket(tenantId, requesterId, dto);
    res.status(201).json({ success: true, data: ticket });
  }),
);

// ── POST /attachments ─────────────────────────────────────────────────────────
//
// Multipart form-data:
//   files  — array of files (max 10, max 10 MB each)
//   ticketId — ticket MongoDB ObjectId (form field)

router.post(
  '/attachments',
  (req, res, next) => {
    uploadMiddleware(req, res, (err) => {
      if (err) {
        res.status(400).json({ success: false, error: err.message });
        return;
      }
      next();
    });
  },
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const uploadedBy = getUserId(req);
    const { ticketId } = req.body as { ticketId: string };

    if (!ticketId) {
      res.status(400).json({ success: false, error: 'ticketId is required' });
      return;
    }

    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, error: 'No files uploaded' });
      return;
    }

    const attachments = await Promise.all(
      files.map((file) =>
        ticketService.createAttachment(tenantId, uploadedBy, ticketId, file),
      ),
    );

    res.status(201).json({ success: true, data: attachments });
  }),
);

// ── GET /form-schema ──────────────────────────────────────────────────────────
//
// Query params:
//   serviceCatalogItemId — required

router.get(
  '/form-schema',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const { serviceCatalogItemId } = req.query as { serviceCatalogItemId?: string };

    if (!serviceCatalogItemId) {
      res.status(400).json({ success: false, error: 'serviceCatalogItemId query param is required' });
      return;
    }

    const schema = await ticketService.getFormSchema(tenantId, serviceCatalogItemId);

    if (!schema) {
      res.status(200).json({ success: true, data: null });
      return;
    }

    res.json({ success: true, data: schema });
  }),
);

export default router;
