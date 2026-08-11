import { Request, Response, NextFunction } from 'express';

/**
 * Minimal auth middleware stub.
 *
 * In production this would verify a JWT / session token and populate
 * req.user. For the capstone, it injects a fixed tenant + user so every
 * request is properly scoped without requiring a real auth service.
 *
 * Replace the constants below with real JWT verification when the auth
 * team's endpoints are available.
 */
export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  // Attach a stub identity to every request
  (req as Request & { tenantId: string; userId: string }).tenantId =
    process.env.DEFAULT_TENANT_ID ?? '000000000000000000000001';
  (req as Request & { userId: string }).userId =
    process.env.DEFAULT_USER_ID ?? '000000000000000000000002';
  next();
}
