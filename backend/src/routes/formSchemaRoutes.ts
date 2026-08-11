import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { getTenantId } from '../middleware/requestContext';
import {
  FormSchemaService,
  CreateFormSchemaDto,
} from '../service/formSchemaService';

const router = Router();
const formSchemaService = new FormSchemaService();

// ── GET /form-schemas ─────────────────────────────────────────────────────────
//
// Query params:
//   page?  — default 1
//   limit? — default 20

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await formSchemaService.listFormSchemas(tenantId, page, limit);
    res.json({ success: true, ...result });
  }),
);

// ── POST /form-schemas ────────────────────────────────────────────────────────
//
// Body (JSON):
// {
//   name: string,    // required
//   code: string,    // required — unique slug e.g. "technical-issue-v1"
//   fields: [        // required
//     {
//       key: string,          // unique field key e.g. "affected_system"
//       label: string,        // display label
//       type: FieldType,      // TEXT | TEXTAREA | SELECT | ... (see models.ts)
//       required?: boolean,
//       defaultValue?: any,
//       options?: any[],      // for SELECT / MULTISELECT
//       visibilityCondition?: any,
//       displayOrder?: number
//     }
//   ]
// }

router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const dto: CreateFormSchemaDto = req.body;

    if (!dto.name || !dto.code) {
      res.status(400).json({ success: false, error: 'name and code are required' });
      return;
    }

    if (!Array.isArray(dto.fields)) {
      res.status(400).json({ success: false, error: 'fields must be an array' });
      return;
    }

    const schema = await formSchemaService.createFormSchema(tenantId, dto);
    res.status(201).json({ success: true, data: schema });
  }),
);

// ── POST /form-schemas/:id/publish ────────────────────────────────────────────

router.post(
  '/:id/publish',
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = getTenantId(req);
    const { id } = req.params;

    const schema = await formSchemaService.publishFormSchema(tenantId, String(id));
    res.json({ success: true, data: schema });
  }),
);

export default router;
