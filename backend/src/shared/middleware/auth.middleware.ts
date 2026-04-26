import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/config';
import { AppError } from '../utils/AppError';
import { UserRole } from '@prisma/client';

export interface JwtPayload {
  sub: string;       // user ID
  tenantId: string;
  role: UserRole;
  email: string;
  iat: number;
  exp: number;
}

// Extend Express Request with tenant context
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      tenantId?: string;
    }
  }
}

/**
 * Verify JWT and attach user + tenantId to request.
 * Every protected route runs through this.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError('No token provided', 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, config.JWT_SECRET) as JwtPayload;
    req.user = payload;
    req.tenantId = payload.tenantId;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError('Token expired', 401);
    }
    throw new AppError('Invalid token', 401);
  }
};

/**
 * Role-based access control middleware.
 * Usage: authorize('COMPANY_ADMIN', 'HR_MANAGER')
 */
export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError('Not authenticated', 401);
    if (!roles.includes(req.user.role)) {
      throw new AppError('Insufficient permissions', 403);
    }
    next();
  };
};

/**
 * Super admin only — bypasses tenant isolation.
 */
export const superAdminOnly = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) throw new AppError('Not authenticated', 401);
  if (req.user.role !== 'SUPER_ADMIN') {
    throw new AppError('Super admin access required', 403);
  }
  next();
};

/**
 * Ensure the requested resource belongs to the authenticated tenant.
 * Pass the tenantId field name from req.params (default: 'tenantId')
 */
export const enforceTenant = (paramName = 'tenantId') => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError('Not authenticated', 401);
    if (req.user.role === 'SUPER_ADMIN') return next(); // bypass for super admin

    const requestedTenant = req.params[paramName];
    if (requestedTenant && requestedTenant !== req.user.tenantId) {
      throw new AppError('Access denied to this tenant', 403);
    }
    next();
  };
};

/**
 * Generate access + refresh token pair.
 */
export function generateTokens(payload: Omit<JwtPayload, 'iat' | 'exp'>) {
  const accessToken = jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(
    { sub: payload.sub },
    config.JWT_REFRESH_SECRET,
    { expiresIn: config.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
  return { accessToken, refreshToken };
}
