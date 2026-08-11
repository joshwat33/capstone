import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { getTenantId, getUserId } from '../middleware/requestContext';
import { PortalService } from '../service/portalService';

const router = Router();
const portalService = new PortalService();

// ── GET /portal/dashboard ─────────────────────────────────────────────────────
//
// Returns KPIs and chart data for the currently-authenticated customer.

router.get(
  '/dashboard',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);

    const dashboard = await portalService.getDashboard(tenantId, requesterId);
    res.json({ success: true, data: dashboard });
  }),
);

// ── GET /portal/tickets ───────────────────────────────────────────────────────
//
// Query params:
//   status?   — filter by ticket status
//   priority? — filter by priority
//   page?     — default 1
//   limit?    — default 20

router.get(
  '/tickets',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);

    const result = await portalService.listPortalTickets(tenantId, requesterId, {
      status: req.query.status as string | undefined,
      priority: req.query.priority as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20,
    });

    res.json({ success: true, ...result });
  }),
);

// ── GET /portal/tickets/:id ───────────────────────────────────────────────────
//
// Returns full ticket detail + public conversation for the requester.

router.get(
  '/tickets/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);

    const detail = await portalService.getPortalTicketDetail(
      tenantId,
      requesterId,
      String(req.params.id),
    );

    res.json({ success: true, data: detail });
  }),
);

// ── POST /portal/tickets/:id/replies ─────────────────────────────────────────
//
// Body: { body: string }

router.post(
  '/tickets/:id/replies',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);
    const { body } = req.body as { body?: string };

    if (!body?.trim()) {
      res.status(400).json({ success: false, error: 'Reply body is required' });
      return;
    }

    const reply = await portalService.addCustomerReply(
      tenantId,
      requesterId,
      String(req.params.id),
      body,
    );

    res.status(201).json({ success: true, data: reply });
  }),
);

// ── POST /portal/tickets/:id/reopen ──────────────────────────────────────────
//
// Body: { reason: string }

router.post(
  '/tickets/:id/reopen',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const requesterId = getUserId(req);
    const { reason } = req.body as { reason?: string };

    if (!reason?.trim()) {
      res.status(400).json({ success: false, error: 'A reason for reopening is required' });
      return;
    }

    const ticket = await portalService.reopenTicket(
      tenantId,
      requesterId,
      String(req.params.id),
      reason,
    );

    res.json({ success: true, data: ticket });
  }),
);

export default router;
