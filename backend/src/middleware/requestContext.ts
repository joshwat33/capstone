import { Request } from 'express';
import { Types } from 'mongoose';

/** Reads the tenantId injected by authMiddleware */
export function getTenantId(req: Request): Types.ObjectId {
  const raw = (req as Request & { tenantId?: string }).tenantId;
  if (!raw) {
    const err = new Error('Tenant ID not found on request') as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }
  return new Types.ObjectId(raw);
}

/** Reads the userId injected by authMiddleware */
export function getUserId(req: Request): Types.ObjectId {
  const raw = (req as Request & { userId?: string }).userId;
  if (!raw) {
    const err = new Error('User ID not found on request') as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }
  return new Types.ObjectId(raw);
}
