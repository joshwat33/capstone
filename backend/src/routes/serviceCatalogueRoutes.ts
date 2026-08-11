import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { getTenantId } from '../middleware/requestContext';
import {
  ServiceCatalogueService,
  ServiceCatalogueQuery,
} from '../service/serviceCatalogueService';

const router = Router();
const catalogueService = new ServiceCatalogueService();

// ── GET /service-catalogue ────────────────────────────────────────────────────
//
// Query params:
//   search?     — full-text search on name / description
//   categoryId? — filter by category ObjectId
//   page?       — default 1
//   limit?      — default 20, max 50

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);

    const query: ServiceCatalogueQuery = {
      search: req.query.search as string | undefined,
      categoryId: req.query.categoryId as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 20,
    };

    const result = await catalogueService.listItems(tenantId, query);
    res.json({ success: true, ...result });
  }),
);

// ── GET /knowledge/suggestions ────────────────────────────────────────────────
//
// Query params:
//   q? — search query (returns top 5 matching knowledge articles)

router.get(
  '/knowledge/suggestions',
  asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query as { q?: string };
    const suggestions = await catalogueService.getKnowledgeSuggestions(q);
    res.json({ success: true, data: suggestions });
  }),
);

export default router;
