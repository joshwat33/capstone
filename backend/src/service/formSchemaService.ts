import { Types } from 'mongoose';
import { RequestFormSchemaModel, IFormField } from '../schema/models';

export interface CreateFormSchemaDto {
  name: string;
  code: string;
  fields: IFormField[];
}

export interface UpdateFormSchemaDto {
  name?: string;
  fields?: IFormField[];
}

export class FormSchemaService {
  // ── GET /form-schemas ────────────────────────────────────────────────────

  async listFormSchemas(
    tenantId: Types.ObjectId,
    page = 1,
    limit = 20,
  ) {
    const skip = (Math.max(1, page) - 1) * limit;

    const [schemas, total] = await Promise.all([
      RequestFormSchemaModel.find({ tenantId, isDeleted: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      RequestFormSchemaModel.countDocuments({ tenantId, isDeleted: false }),
    ]);

    return {
      data: schemas,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // ── POST /form-schemas ───────────────────────────────────────────────────

  async createFormSchema(tenantId: Types.ObjectId, dto: CreateFormSchemaDto) {
    // Check for duplicate code at the same tenant
    const existing = await RequestFormSchemaModel.findOne({
      tenantId,
      code: dto.code,
      isDeleted: false,
    });

    if (existing) {
      const err = new Error(
        `A form schema with code "${dto.code}" already exists`,
      ) as Error & { statusCode: number };
      err.statusCode = 409;
      throw err;
    }

    const schema = await RequestFormSchemaModel.create({
      tenantId,
      name: dto.name,
      code: dto.code,
      version: 1,
      fields: dto.fields,
      status: 'DRAFT',
    });

    return schema;
  }

  // ── POST /form-schemas/:id/publish ───────────────────────────────────────

  async publishFormSchema(tenantId: Types.ObjectId, id: string) {
    const schema = await RequestFormSchemaModel.findOne({
      _id: new Types.ObjectId(id),
      tenantId,
      isDeleted: false,
    });

    if (!schema) {
      const err = new Error('Form schema not found') as Error & { statusCode: number };
      err.statusCode = 404;
      throw err;
    }

    if (schema.status === 'PUBLISHED') {
      const err = new Error('Form schema is already published') as Error & { statusCode: number };
      err.statusCode = 400;
      throw err;
    }

    schema.status = 'PUBLISHED';
    schema.publishedAt = new Date();
    await schema.save();

    return schema;
  }
}
