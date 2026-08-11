import { Types } from 'mongoose';
import { TicketModel, TicketReplyModel } from '../schema/models';

export interface PortalTicketListQuery {
  status?: string;
  priority?: string;
  page?: number;
  limit?: number;
}

export class PortalService {
  // ── GET /portal/dashboard ────────────────────────────────────────────────

  async getDashboard(tenantId: Types.ObjectId, requesterId: Types.ObjectId) {
    const base = { tenantId, requesterId, isDeleted: false };

    const [
      totalOpen,
      totalResolved,
      atRisk,
      statusBreakdown,
      weeklyTrend,
    ] = await Promise.all([
      // tickets not yet resolved / closed / cancelled
      TicketModel.countDocuments({
        ...base,
        status: { $nin: ['RESOLVED', 'CLOSED', 'CANCELLED', 'MERGED'] },
      }),

      // all resolved / closed tickets
      TicketModel.countDocuments({
        ...base,
        status: { $in: ['RESOLVED', 'CLOSED'] },
      }),

      // tickets where resolutionDueAt has passed or is within 30 min and still open
      TicketModel.countDocuments({
        ...base,
        status: { $nin: ['RESOLVED', 'CLOSED', 'CANCELLED', 'MERGED'] },
        resolutionDueAt: {
          $lt: new Date(Date.now() + 30 * 60 * 1000),
        },
      }),

      // status breakdown counts
      TicketModel.aggregate([
        { $match: { ...base } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // tickets created per day for the last 14 days
      TicketModel.aggregate([
        {
          $match: {
            ...base,
            createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // SLA compliance = resolved tickets / total × 100 (simplified)
    const total = totalOpen + totalResolved;
    const slaCompliance = total > 0 ? Math.round((totalResolved / total) * 100) : 100;

    const statusMap: Record<string, number> = {};
    (statusBreakdown as { _id: string; count: number }[]).forEach((s) => {
      statusMap[s._id] = s.count;
    });

    return {
      totalOpen,
      totalResolved,
      atRisk,
      slaCompliance,
      statusBreakdown: statusMap,
      weeklyTrend: (weeklyTrend as { _id: string; count: number }[]).map((d) => ({
        date: d._id,
        count: d.count,
      })),
    };
  }

  // ── GET /portal/tickets ──────────────────────────────────────────────────

  async listPortalTickets(
    tenantId: Types.ObjectId,
    requesterId: Types.ObjectId,
    query: PortalTicketListQuery,
  ) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      tenantId,
      requesterId,
      isDeleted: false,
    };

    if (query.status) filter.status = query.status;
    if (query.priority) filter.priority = query.priority;

    const [tickets, total] = await Promise.all([
      TicketModel.find(filter)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          'ticketNumber subject status priority impact urgency createdAt updatedAt resolutionDueAt unreadByCustomer',
        ),
      TicketModel.countDocuments(filter),
    ]);

    return {
      data: tickets,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── GET /portal/tickets/:id ──────────────────────────────────────────────

  async getPortalTicketDetail(
    tenantId: Types.ObjectId,
    requesterId: Types.ObjectId,
    ticketId: string,
  ) {
    const ticket = await TicketModel.findOne({
      _id: new Types.ObjectId(ticketId),
      tenantId,
      requesterId,
      isDeleted: false,
    });

    if (!ticket) {
      const err = new Error('Ticket not found') as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }

    // Mark as read by customer
    if (ticket.unreadByCustomer) {
      await TicketModel.updateOne(
        { _id: ticket._id },
        { unreadByCustomer: false },
      );
    }

    // Fetch public replies (not internal notes)
    const replies = await TicketReplyModel.find({
      tenantId,
      ticketId: ticket._id,
      isInternal: false,
      isDeleted: false,
    })
      .sort({ createdAt: 1 })
      .select('authorId authorType body createdAt attachmentIds');

    return { ticket, replies };
  }

  // ── POST /portal/tickets/:id/replies ────────────────────────────────────

  async addCustomerReply(
    tenantId: Types.ObjectId,
    requesterId: Types.ObjectId,
    ticketId: string,
    body: string,
  ) {
    const ticket = await TicketModel.findOne({
      _id: new Types.ObjectId(ticketId),
      tenantId,
      requesterId,
      isDeleted: false,
    });

    if (!ticket) {
      const err = new Error('Ticket not found') as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }

    if (['CLOSED', 'CANCELLED', 'MERGED'].includes(ticket.status)) {
      const err = new Error('Cannot reply to a closed or cancelled ticket') as Error & {
        statusCode: number;
      };
      err.statusCode = 400;
      throw err;
    }

    const reply = await TicketReplyModel.create({
      tenantId,
      ticketId: ticket._id,
      authorId: requesterId,
      authorType: 'CUSTOMER',
      body,
      isInternal: false,
    });

    // Update ticket metadata
    await TicketModel.updateOne(
      { _id: ticket._id },
      {
        lastCustomerReplyAt: new Date(),
        unreadByAgent: true,
        // Re-open if pending customer
        ...(ticket.status === 'PENDING_CUSTOMER' ? { status: 'IN_PROGRESS' } : {}),
      },
    );

    return reply;
  }

  // ── POST /portal/tickets/:id/reopen ─────────────────────────────────────

  async reopenTicket(
    tenantId: Types.ObjectId,
    requesterId: Types.ObjectId,
    ticketId: string,
    reason: string,
  ) {
    const ticket = await TicketModel.findOne({
      _id: new Types.ObjectId(ticketId),
      tenantId,
      requesterId,
      isDeleted: false,
    });

    if (!ticket) {
      const err = new Error('Ticket not found') as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }

    if (!['RESOLVED', 'CLOSED'].includes(ticket.status)) {
      const err = new Error('Only resolved or closed tickets can be reopened') as Error & {
        statusCode: number;
      };
      err.statusCode = 400;
      throw err;
    }

    ticket.status = 'OPEN';
    ticket.resolvedAt = undefined;
    ticket.closedAt = undefined;
    await ticket.save();

    // Add a system reply documenting the reopen
    await TicketReplyModel.create({
      tenantId,
      ticketId: ticket._id,
      authorId: requesterId,
      authorType: 'CUSTOMER',
      body: `Ticket reopened by customer. Reason: ${reason}`,
      isInternal: false,
    });

    return ticket;
  }
}
