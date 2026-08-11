import { Types } from 'mongoose';
import { ServiceCatalogItemModel } from '../schema/models';

export interface ServiceCatalogueQuery {
  search?: string;
  categoryId?: string;
  page?: number;
  limit?: number;
}

/**
 * Knowledge base stub articles for GET /knowledge/suggestions.
 * In production these would be fetched from a KnowledgeArticle collection.
 */
const KNOWLEDGE_STUBS = [
  {
    id: 'kb-001',
    title: 'How to reset your password',
    excerpt: 'Step-by-step guide to resetting your account password via the portal.',
    tags: ['password', 'access', 'login'],
  },
  {
    id: 'kb-002',
    title: 'Track your support ticket',
    excerpt: 'Learn how to view your open tickets and check resolution progress.',
    tags: ['ticket', 'track', 'status'],
  },
  {
    id: 'kb-003',
    title: 'Update your billing details',
    excerpt: 'Instructions for updating your payment method and billing address.',
    tags: ['billing', 'payment', 'invoice'],
  },
  {
    id: 'kb-004',
    title: 'Request software installation',
    excerpt: 'Submit a software request for approval and automated provisioning.',
    tags: ['software', 'install', 'licence'],
  },
  {
    id: 'kb-005',
    title: 'VPN access setup guide',
    excerpt: 'Configure and connect to the corporate VPN on Windows and macOS.',
    tags: ['vpn', 'access', 'remote'],
  },
  {
    id: 'kb-006',
    title: 'Onboarding checklist for new employees',
    excerpt: 'All the steps to get a new employee set up from day one.',
    tags: ['onboarding', 'employee', 'hr'],
  },
];

export class ServiceCatalogueService {
  // ── GET /service-catalogue ───────────────────────────────────────────────

  async listItems(tenantId: Types.ObjectId, query: ServiceCatalogueQuery) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      tenantId,
      isDeleted: false,
      status: 'ACTIVE',
    };

    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }

    if (query.categoryId) {
      filter.categoryId = new Types.ObjectId(query.categoryId);
    }

    const [items, total] = await Promise.all([
      ServiceCatalogItemModel.find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .skip(skip)
        .limit(limit)
        .populate('categoryId', 'name code')
        .populate('requestFormSchemaId', 'name code version'),
      ServiceCatalogItemModel.countDocuments(filter),
    ]);

    return {
      data: items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── GET /knowledge/suggestions ───────────────────────────────────────────

  async getKnowledgeSuggestions(query?: string) {
    if (!query) {
      return KNOWLEDGE_STUBS.slice(0, 5);
    }

    const lq = query.toLowerCase();
    const scored = KNOWLEDGE_STUBS
      .map((article) => {
        let score = 0;
        if (article.title.toLowerCase().includes(lq)) score += 3;
        if (article.excerpt.toLowerCase().includes(lq)) score += 2;
        if (article.tags.some((t) => t.includes(lq))) score += 1;
        return { ...article, score };
      })
      .filter((a) => a.score > 0)
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, 5);
  }
}
